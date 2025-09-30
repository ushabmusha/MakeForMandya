const startStopBtn = document.getElementById('start-stop-btn');
const transcriptDisplay = document.getElementById('transcript');
let isListening = false;
let recognition;

const initializeRecognition = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Speech Recognition not supported in this browser.");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.lang = 'en-US';
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.trim();
    transcriptDisplay.textContent = transcript;
    transcriptDisplay.style.display = 'block';
    speakText(`You said: ${transcript}`);

    // Optional: Navigate based on command
    if (transcript.toLowerCase().includes("plumber")) {
      window.location.href = "plumber-dashboard.html"; // Replace with your actual URL
    }
  };

  recognition.onerror = (e) => console.error("Recognition error:", e);
  recognition.onend = () => { if (isListening) recognition.start(); };
};

const speakText = (text) => {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
};

startStopBtn.addEventListener('click', () => {
  if (!recognition) {
    initializeRecognition();
  }

  if (isListening) {
    recognition.stop();
    isListening = false;
    startStopBtn.textContent = "🎤";
    transcriptDisplay.style.display = "none";
  } else {
    recognition.start();
    isListening = true;
    startStopBtn.textContent = "🛑";
  }
});
