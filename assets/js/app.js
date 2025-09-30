<script>
// Inject header & footer on every page where you include app.js
(function(){
  const header = `
    <header class="header">
      <div class="container" style="display:flex;align-items:center;justify-content:space-between;gap:16px">
        <a href="index.html" style="font-weight:800;font-size:20px;color:#0b5ed7;text-decoration:none">BlueCollarHub</a>
        <nav class="nav">
          <a href="index.html">Home</a>
          <a href="seeker-dashboard.html">Find Workers</a>
          <a href="worker-dashboard.html">I’m a Worker</a>
          <a href="employer-dashboard.html">Employer</a>
        </nav>
      </div>
    </header>`;
  const footer = `
    <footer class="footer">
      <div class="container" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <small>© ${new Date().getFullYear()} BlueCollarHub</small>
        <small style="color:#64748b">Building a fair, transparent gig economy.</small>
      </div>
    </footer>`;

  // Place header at top and footer at bottom
  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);

  // Mark active nav
  const path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a").forEach(a=>{
    const href = a.getAttribute("href");
    if(href === path) a.classList.add("active");
  });
})();
</script>
