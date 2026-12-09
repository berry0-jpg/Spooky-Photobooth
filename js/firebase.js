import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2oye3a3SBv1f9izSQ36nWmv0Ypauk9sw",
  authDomain: "spooky-photobooth.firebaseapp.com",
  projectId: "spooky-photobooth",
  storageBucket: "spooky-photobooth.firebasestorage.app",
  messagingSenderId: "249905840308",
  appId: "1:249905840308:web:d33fdb56b5298db89a57e1",
  measurementId: "G-MPPV68F604"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
