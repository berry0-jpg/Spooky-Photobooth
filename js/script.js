import { db } from "./firebase.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 1. Mobile Navigation Toggle
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("active");
  });
}

// 2. Search Bar untuk Frame & Sticker (mengarahkan ke Photobooth/Gallery dengan query)
const globalSearch = document.getElementById("globalSearch");
if (globalSearch) {
  globalSearch.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && globalSearch.value.trim() !== "") {
      const q = encodeURIComponent(globalSearch.value.trim());
      window.location.href = `photobooth.html?search=${q}`;
    }
  });
}

// 3. Subscriber Opt-in (Tersimpan ke Firebase Firestore)
const newsletterForm = document.getElementById("newsletterForm");
if (newsletterForm) {
  newsletterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById("subEmail");
    const consentCheck = document.getElementById("subConsent");
    const feedback = document.getElementById("subFeedback");
    const email = emailInput.value.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      feedback.style.color = "#9B2C2C";
      feedback.textContent = "Please enter a valid email address.";
      return;
    }

    if (!consentCheck.checked) {
      feedback.style.color = "#9B2C2C";
      feedback.textContent = "Please agree to receive updates before subscribing.";
      return;
    }

    try {
      await addDoc(collection(db, "subscribers"), {
        email: email,
        consent: true,
        subscribedAt: serverTimestamp()
      });
      feedback.style.color = "#2F6F4E";
      feedback.textContent = "Thank you for subscribing to SPOOKY updates!";
      emailInput.value = "";
      consentCheck.checked = false;
    } catch (err) {
      feedback.style.color = "#9B2C2C";
      feedback.textContent = "Could not subscribe right now. Check your Firebase rules.";
    }
  });
}

