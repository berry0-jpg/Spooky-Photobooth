import { auth, db } from "./firebase.js";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const reviewForm = document.getElementById("reviewForm");
const reviewsContainer = document.getElementById("reviewsList");

// 1. Kirim Review ke Firestore
if (reviewForm) {
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) {
      alert("You must be logged in to submit a review.");
      return;
    }

    const rating = parseInt(document.getElementById("reviewRating").value, 10);
    const comment = document.getElementById("reviewComment").value.trim();

    if (!comment) return;

    try {
      await addDoc(collection(db, "reviews"), {
        userId: user.uid,
        userName: user.displayName || user.email.split("@")[0],
        rating: rating,
        comment: comment,
        createdAt: serverTimestamp()
      });
      reviewForm.reset();
    } catch (err) {
      alert("Failed to post review: " + err.message);
    }
  });
}

// 2. Tampilkan Daftar Review Real-time dari Firestore
if (reviewsContainer) {
  const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"));
  onSnapshot(q, (snapshot) => {
    reviewsContainer.innerHTML = "";

    if (snapshot.empty) {
      reviewsContainer.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align: center;">
          <p style="color: var(--text-brown);">No verified user reviews yet. Be the first to share your SPOOKY experience!</p>
        </div>
      `;
      return;
    }

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const stars = "★".repeat(data.rating) + "☆".repeat(5 - data.rating);
      const dateStr = data.createdAt
        ? data.createdAt.toDate().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
        : "Just now";

      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
          <strong style="font-size:0.95rem;">${escapeHTML(data.userName)}</strong>
          <span style="color:#B8860B; letter-spacing:2px;">${stars}</span>
        </div>
        <p style="color:var(--text-brown); font-size:0.9rem; margin-bottom:0.8rem;">"${escapeHTML(data.comment)}"</p>
        <small style="color:var(--accent-taupe); font-size:0.78rem;">${dateStr}</small>
      `;
      reviewsContainer.appendChild(card);
    });
  });
}

function escapeHTML(str) {
  const p = document.createElement("p");
  p.textContent = str;
  return p.innerHTML;
}
