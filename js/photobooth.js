import { renderEditorCanvas } from "./editor.js";

const video = document.getElementById("webcam");
const startCameraBtn = document.getElementById("startCameraBtn");
const takePhotoBtn = document.getElementById("takePhotoBtn");
const retakeBtn = document.getElementById("retakeBtn");
const countdownEl = document.getElementById("countdownOverlay");
const flashEl = document.getElementById("flashEffect");
const statusText = document.getElementById("cameraStatus");

export let capturedPhotos = []; // Menyimpan 4 dataURL foto
let stream = null;

// 1. Meminta izin dan menyalakan kamera
export async function initCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: "user" },
      audio: false
    });
    video.srcObject = stream;
    statusText.textContent = "Camera ready. Strike a pose!";
    takePhotoBtn.disabled = false;
  } catch (err) {
    statusText.textContent = "Camera access denied. Please allow camera permission in your browser.";
    console.error("Camera error:", err);
  }
}

if (startCameraBtn) {
  startCameraBtn.addEventListener("click", initCamera);
  // Otomatis coba menyalakan kamera saat halaman dibuka
  initCamera();
}

// 2. Fungsi Countdown 3 - 2 - 1
function runCountdown(seconds = 3) {
  return new Promise((resolve) => {
    let current = seconds;
    countdownEl.textContent = current;
    countdownEl.classList.add("active");

    const timer = setInterval(() => {
      current--;
      if (current > 0) {
        countdownEl.textContent = current;
      } else {
        clearInterval(timer);
        countdownEl.classList.remove("active");
        resolve();
      }
    }, 1000);
  });
}

// 3. Tangkap 1 frame dari video (dengan mirror horizontal agar sesuai preview)
function snapSingleFrame() {
  flashEl.classList.remove("flash");
  void flashEl.offsetWidth; // trigger reflow
  flashEl.classList.add("flash");

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = video.videoWidth || 640;
  tempCanvas.height = video.videoHeight || 480;
  const ctx = tempCanvas.getContext("2d");

  ctx.translate(tempCanvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

  return tempCanvas.toDataURL("image/png");
}

// 4. Ambil 4 Foto Berurutan
if (takePhotoBtn) {
  takePhotoBtn.addEventListener("click", async () => {
    if (!stream) {
      await initCamera();
      if (!stream) return;
    }

    capturedPhotos = [];
    takePhotoBtn.disabled = true;
    retakeBtn.disabled = true;

    for (let i = 1; i <= 4; i++) {
      statusText.textContent = `Get ready for photo ${i} of 4...`;
      await runCountdown(3);
      const photoData = snapSingleFrame();
      capturedPhotos.push(photoData);

      // Tampilkan di thumbnail slot
      const thumbSlot = document.getElementById(`thumb-${i}`);
      if (thumbSlot) {
        thumbSlot.innerHTML = `<img src="${photoData}" alt="Shot ${i}">`;
      }renderEditorCanvas(capturedPhotos);
    }
    
    statusText.textContent = "All 4 photos captured! Customize your photo strip on the right.";
    takePhotoBtn.disabled = false;
    retakeBtn.disabled = false;

    // Langsung render ke Canvas Editor
    renderEditorCanvas(capturedPhotos);
  });
}

// 5. Tombol Retake (Ulangi Foto)
if (retakeBtn) {
  retakeBtn.addEventListener("click", () => {
    capturedPhotos = [];
    for (let i = 1; i <= 4; i++) {
      const thumbSlot = document.getElementById(`thumb-${i}`);
      if (thumbSlot) thumbSlot.innerHTML = `Shot ${i}`;
    }
    statusText.textContent = "Ready to retake your 4-photo strip.";
    renderEditorCanvas([]);
  });
}
