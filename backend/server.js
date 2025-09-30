require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const crypto = require('crypto');

const app = express();
app.use(cors({ origin: true }));
app.use(express.json()); // for normal JSON routes

// ---------- Demo worker data (with Mandya) ----------
const WORKERS = [
  { id: 1, name: 'Amit Kumar',   skill: 'Plumber',     city: 'Bengaluru', lat: 12.9716, lng: 77.5946, rating: 4.7, jobs: 120 },
  { id: 2, name: 'Sunita Devi',  skill: 'Electrician', city: 'Mumbai',    lat: 19.0760, lng: 72.8777, rating: 4.9, jobs: 200 },
  { id: 3, name: 'Rafiq Ansari', skill: 'Carpenter',   city: 'Delhi',     lat: 28.6139, lng: 77.2090, rating: 4.6, jobs: 95  },
  { id: 4, name: 'Karthik N',    skill: 'Plumber',     city: 'Bengaluru', lat: 12.9352, lng: 77.6245, rating: 4.2, jobs: 56  },
  { id: 5, name: 'Meena R',      skill: 'Plumber',     city: 'Mumbai',    lat: 19.0896, lng: 72.8656, rating: 4.5, jobs: 75  },
  // Mandya
  { id: 6, name: 'Shivanna P',   skill: 'Plumber',     city: 'Mandya',    lat: 12.5214, lng: 76.8971, rating: 4.8, jobs: 40  },
  { id: 7, name: 'Lakshmi S',    skill: 'Electrician', city: 'Mandya',    lat: 12.5310, lng: 76.9050, rating: 4.4, jobs: 32  },
];

// ---------- Helpers ----------
function toRad(x){ return (x * Math.PI) / 180; }
function haversineKm(lat1, lon1, lat2, lon2){
  const R = 6371, dLat = toRad(lat2-lat1), dLon = toRad(lon2-lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => res.json({ ok: true, msg: 'Backend up' }));

// ---------- Nearby ----------
app.get('/api/nearby', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const radiusKm = parseFloat(req.query.radiusKm || '10');
  const skill = (req.query.skill || '').toString().trim().toLowerCase();
  const minRating = parseFloat(req.query.minRating || '0');
  if (Number.isNaN(lat) || Number.isNaN(lng)) return res.status(400).json({ ok:false, error:'lat and lng are required numbers' });

  const results = WORKERS
    .map(w => ({ ...w, distance: Math.round(haversineKm(lat, lng, w.lat, w.lng)*10)/10 }))
    .filter(w =>
      w.distance <= radiusKm &&
      (skill ? (w.skill||'').toLowerCase().includes(skill) : true) &&
      (w.rating||0) >= minRating
    )
    .sort((a,b) => a.distance - b.distance)
    .slice(0, 50);

  res.json({ ok:true, count: results.length, workers: results });
});

// ---------- Razorpay setup ----------
const rzp = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// In-memory payment store (demo only; resets on server restart)
const PAYMENTS = [];

// Create Order
app.post('/api/payments/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, notes } = req.body || {};
    if (!amount || isNaN(amount)) return res.status(400).json({ ok:false, error:'amount (in paise) is required' });

    const order = await rzp.orders.create({
      amount: Math.round(amount), // paise
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
      notes: notes || {}
    });

    res.json({
      ok: true,
      key: process.env.RAZORPAY_KEY_ID,
      order
    });
  } catch (e) {
    console.error('create-order error', e);
    res.status(500).json({ ok:false, error:'Failed to create order' });
  }
});

// Verify payment signature (client sends details after success)
app.post('/api/payments/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, meta } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ ok:false, error:'Missing fields' });
  }
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
                         .update(body).digest('hex');

  if (expected !== razorpay_signature) {
    return res.status(400).json({ ok:false, error:'Invalid signature' });
  }

  // Save a record (demo)
  const record = {
    id: razorpay_payment_id,
    order_id: razorpay_order_id,
    status: 'paid',
    amount: meta?.amount || 0,
    currency: meta?.currency || 'INR',
    role: meta?.role || 'seeker',     // seeker / employer / worker
    payer: meta?.payer || '-',        // e.g., seeker phone
    payee: meta?.payee || '-',        // e.g., worker id/name
    booking_id: meta?.booking_id || null,
    created_at: new Date().toISOString()
  };
  PAYMENTS.push(record);

  res.json({ ok:true, payment: record });
});

// Simple payment history
app.get('/api/payments/history', (req, res) => {
  const role = (req.query.role || '').toString().toLowerCase(); // seeker/worker/employer
  const who = (req.query.who || '').toString(); // an id/phone/name you pass
  let list = PAYMENTS;
  if (role) list = list.filter(p => p.role === role);
  if (who)  list = list.filter(p => (p.payer===who || p.payee===who));
  // newest first
  list = list.slice().sort((a,b)=> new Date(b.created_at) - new Date(a.created_at));
  res.json({ ok:true, count:list.length, payments:list });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});

// ====== SIMPLE JOBS API (in-memory) ======
const jobs = [];            // [{ id, title, skill, city, wage, phone, notes, status, applicants:[], createdAt }]
const jobHistory = [];      // [{ id, jobId, action, at }]

// helper to record history
function logJob(jobId, action){ jobHistory.unshift({ id:'H'+Date.now(), jobId, action, at: new Date().toISOString() }); }

// Create job
app.post('/api/jobs', (req,res)=>{
  const { title, skill, city, wage, phone, notes } = req.body || {};
  if(!title || !skill || !city) return res.status(400).json({ ok:false, error:'title/skill/city required' });
  const job = {
    id: 'JOB' + Date.now(),
    title, skill, city, wage: wage||'', phone: phone||'', notes: notes||'',
    status: 'Open',
    applicants: [],
    createdAt: new Date().toISOString()
  };
  jobs.unshift(job);
  logJob(job.id, 'Job created');
  res.json({ ok:true, job });
});

// List jobs
app.get('/api/jobs', (req,res)=> res.json({ ok:true, jobs }));

// Get one job
app.get('/api/jobs/:id', (req,res)=>{
  const job = jobs.find(j=>j.id===req.params.id);
  if(!job) return res.status(404).json({ ok:false, error:'Not found' });
  res.json({ ok:true, job });
});

// Add applicant
app.post('/api/jobs/:id/applicants', (req,res)=>{
  const job = jobs.find(j=>j.id===req.params.id);
  if(!job) return res.status(404).json({ ok:false, error:'Not found' });
  const { name, phone } = req.body || {};
  if(!name) return res.status(400).json({ ok:false, error:'name required' });
  job.applicants.push({ id:'A'+Date.now(), name, phone: phone||'' });
  logJob(job.id, `Applicant added: ${name}`);
  res.json({ ok:true, job });
});

// Change status (Open / Interview Scheduled / Hired / Closed)
app.post('/api/jobs/:id/status', (req,res)=>{
  const job = jobs.find(j=>j.id===req.params.id);
  if(!job) return res.status(404).json({ ok:false, error:'Not found' });
  const { status } = req.body || {};
  if(!status) return res.status(400).json({ ok:false, error:'status required' });
  job.status = status;
  logJob(job.id, `Status → ${status}`);
  res.json({ ok:true, job });
});

// History (all jobs)
app.get('/api/jobs/history', (req,res)=> res.json({ ok:true, history: jobHistory }));
