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

// 4. Live Chat Integration (Tawk.to Real Live Chat + Fallback Support Drawer)
// Untuk menghubungkan ke agen live chat sungguhan secara gratis:
// Daftar di https://www.tawk.to/ lalu ganti YOUR_TAWK_PROPERTY_ID & YOUR_WIDGET_ID di bawah
const TAWK_PROPERTY_ID = ""; // Isi dengan Property ID Tawk.to Anda jika sudah punya

if (TAWK_PROPERTY_ID) {
  var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
  (function () {
    var s1 = document.createElement("script"), s0 = document.getElementsByTagName("script")[0];
    s1.async = true;
    s1.src = `https://embed.tawk.to/${TAWK_PROPERTY_ID}/default`;
    s1.charset = "UTF-8";
    s1.setAttribute("crossorigin", "*");
    s0.parentNode.insertBefore(s1, s0);
  })();
} else {
  // Jika Tawk.to ID belum diisi, gunakan widget chat terhubung ke Firestore support_tickets
  const chatBtn = document.getElementById("chatWidgetBtn");
  const chatPopup = document.getElementById("chatPopup");
  const closeChat = document.getElementById("closeChat");
  const chatForm = document.getElementById("chatForm");
  const chatBody = document.getElementById("chatBody");

  if (chatBtn && chatPopup) {
    chatBtn.addEventListener("click", () => chatPopup.classList.toggle("open"));
    closeChat?.addEventListener("click", () => chatPopup.classList.remove("open"));

    chatForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("chatInput");
      const text = input.value.trim();
      if (!text) return;

      const userBubble = document.createElement("div");
      userBubble.className = "chat-msg-user";
      userBubble.textContent = text;
      chatBody.appendChild(userBubble);
      input.value = "";
      chatBody.scrollTop = chatBody.scrollHeight;

      // Simpan pesan pengunjung ke Firestore agar admin bisa membalas
      try {
        await addDoc(collection(db, "support_messages"), {
          message: text,
          createdAt: serverTimestamp()
        });
        const reply = document.createElement("div");
        reply.className = "chat-msg-support";
        reply.textContent = "Message received by SPOOKY Concierge! We will reply shortly.";
        chatBody.appendChild(reply);
        chatBody.scrollTop = chatBody.scrollHeight;
      } catch (err) {
        console.error("Chat error:", err);
      }
    });
  }
}
