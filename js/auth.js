import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Terjemahan error Firebase ke pesan ramah pengguna
function formatAuthError(code) {
  const map = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/invalid-credential": "Invalid email or password. Please check your credentials.",
    "auth/email-already-in-use": "This email is already registered. Please log in.",
    "auth/weak-password": "Password must be at least 6 characters long."
  };
  return map[code] || "Authentication failed. Please try again.";
}

// 1. Register Form Handler
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const errorBox = document.getElementById("authError");

    errorBox.style.display = "none";

    if (name.length < 2) {
      errorBox.textContent = "Please enter your display name.";
      errorBox.style.display = "block";
      return;
    }

    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCred.user, { displayName: name });

      // Simpan data user ke Firestore
      await setDoc(doc(db, "users", userCred.user.uid), {
        displayName: name,
        email: email,
        createdAt: serverTimestamp()
      });

      window.location.href = "index.html";
    } catch (err) {
      errorBox.textContent = formatAuthError(err.code);
      errorBox.style.display = "block";
    }
  });
}

// 2. Login Form Handler
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorBox = document.getElementById("authError");

    errorBox.style.display = "none";

    try {
      await signInWithEmailAndPassword(auth, email, password);
      window.location.href = "index.html";
    } catch (err) {
      errorBox.textContent = formatAuthError(err.code);
      errorBox.style.display = "block";
    }
  });
}

// 3. Global Auth State & Route Guard
const publicPages = ["login.html", "register.html"];
const currentPage = window.location.pathname.split("/").pop() || "index.html";

onAuthStateChanged(auth, (user) => {
  const authBtn = document.getElementById("authActionBtn");
  const userGreeting = document.getElementById("userGreeting");

  if (user) {
    // Jika sudah login tapi berada di login/register, arahkan ke Home
    if (publicPages.includes(currentPage)) {
      window.location.href = "index.html";
      return;
    }
    if (userGreeting) {
      userGreeting.textContent = `Hi, ${user.displayName || user.email.split("@")[0]}`;
    }
    if (authBtn) {
      authBtn.textContent = "Logout";
      authBtn.onclick = async () => {
        await signOut(auth);
        window.location.href = "login.html";
      };
    }
  } else {
    // Wajib login sebelum mengakses halaman utama & photobooth
    if (!publicPages.includes(currentPage)) {
      window.location.href = "login.html";
    }
  }
});
