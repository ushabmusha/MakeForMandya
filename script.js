document.addEventListener("DOMContentLoaded", function () {
    const cards = document.querySelectorAll(".card");
  
    cards.forEach(card => {
      card.addEventListener("click", () => {
        const role = card.textContent.toLowerCase();
  
        // Redirect based on role
        switch (role) {
          case "seeker":
            window.location.href = "slp.html";
            break;
          case "worker":
            window.location.href = "wlp.html";
            break;
          case "employer":
            window.location.href = "elp.html";
            break;
          default:
            alert("Unknown role selected");
        }
      });
    });
  });
  function toggleIssueForm() {
    const form = document.getElementById("issueForm");
    form.style.display = form.style.display === "block" ? "none" : "block";
  }
  
  function submitIssue() {
    const issueText = document.getElementById("issueText").value;
    const issueImage = document.getElementById("issueImage").files[0];
  
    if (!issueText && !issueImage) {
      alert("Please enter a message or upload a photo.");
      return;
    }
  
    // You can add your logic here (e.g., send to server or save to localStorage)
    alert("Issue submitted successfully!");
  
    document.getElementById("issueText").value = "";
    document.getElementById("issueImage").value = "";
    toggleIssueForm();
  }
  