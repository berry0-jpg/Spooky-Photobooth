import { auth, db, storage } from "./firebase.js";
import { ref, uploadString, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { capturedPhotos } from "./photobooth.js";

const canvas = document.getElementById("stripCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

// --- KONFIGURASI FRAME & WARNA ---
export const FRAMES_CONFIG = [
  { id: "cream-classic", name: "Classic Cream", bgColor: "#FAF7F2", textColor: "#2C2926" },
  { id: "warm-beige", name: "Warm Beige", bgColor: "#EFE8DC", textColor: "#4A4238" },
  { id: "pure-white", name: "Gallery White", bgColor: "#FFFFFF", textColor: "#1E1E1E" },
  { id: "espresso-noir", name: "Soft Charcoal", bgColor: "#2C2926", textColor: "#FAF7F2" },
  { id: "sunny-yellow", name: "Sunny Yellow", bgColor: "#FFF099", textColor: "#2C2926" },
  { id: "cute-pink", name: "Cute Pink", bgColor: "#FFC8DD", textColor: "#2C2926" },
  { id: "spooky-teal", name: "Spooky Teal", bgColor: "#5EC2B7", textColor: "#162422" },
  { id: "mystic-purple", name: "Mystic Purple", bgColor: "#CDB4DB", textColor: "#24192B" },
  { id: "crimson-pop", name: "Crimson Pop", bgColor: "#FF6B6B", textColor: "#FFF8F8" }
];

// --- KONFIGURASI STICKER ---
// Jika nanti ada file PNG di folder /stickers/, otomatis dipakai; jika belum, pakai simbol fallback
export const STICKERS_CONFIG = [
  // --- Tema Spooky Lucu ---
  { id: "cute-ghost", name: "Spooky Ghost", src: "stickers/ghost.png", fallbackSymbol: "👻" },
  { id: "little-bat", name: "Little Bat", src: "stickers/bat.png", fallbackSymbol: "🦇" },
  { id: "crescent-moon", name: "Moon", src: "stickers/moon.png", fallbackSymbol: "🌙" },
  { id: "candy-skull", name: "Skull", src: "stickers/skull.png", fallbackSymbol: "💀" },
  { id: "spider-web", name: "Spiderweb", src: "stickers/web.png", fallbackSymbol: "🕸️" },
  { id: "black-cat", name: "Black Cat", src: "stickers/blackcat.png", fallbackSymbol: "🐈‍⬛" },

  // --- Tema Coquette & Sweet ---
  { id: "pink-bow", name: "Cute Bow", src: "stickers/bow.png", fallbackSymbol: "🎀" },
  { id: "soft-heart", name: "Cozy Heart", src: "stickers/heart.png", fallbackSymbol: "♡" },
  { id: "daisy-flower", name: "Daisy", src: "stickers/daisy.png", fallbackSymbol: "✿" },
  { id: "cherry-pop", name: "Cherry", src: "stickers/cherry.png", fallbackSymbol: "🍒" },
  { id: "strawberry-cute", name: "Strawberry", src: "stickers/strawberry.png", fallbackSymbol: "🍓" },
  { id: "teddy-bear", name: "Teddy Bear", src: "stickers/bear.png", fallbackSymbol: "🧸" },

  // --- Tema Y2K & Sparkle ---
  { id: "star-doodle", name: "Star Doodle", src: "stickers/star.png", fallbackSymbol: "✦" },
  { id: "magic-sparkle", name: "Sparkles", src: "stickers/sparkle.png", fallbackSymbol: "✨" },
  { id: "crown-star", name: "Crown", src: "stickers/crown.png", fallbackSymbol: "👑" },
  { id: "butterfly-glow", name: "Butterfly", src: "stickers/butterfly.png", fallbackSymbol: "🦋" },
  { id: "clover-luck", name: "Clover", src: "stickers/clover.png", fallbackSymbol: "🍀" },
  { id: "music-note", name: "Music Note", src: "stickers/music.png", fallbackSymbol: "🎵" },

    // --- Stiker Baru ---
  { id: "imup-1", name: "Sticker 1", src: "stickers/imup1.png", fallbackSymbol: "🎀" },
  { id: "imup-2", name: "Sticker 2", src: "stickers/imup2.png", fallbackSymbol: "🦋" },
  { id: "imup-3", name: "Sticker 3", src: "stickers/imup3.png", fallbackSymbol: "🌸" },
  { id: "imup-4", name: "Sticker 4", src: "stickers/imup4.png", fallbackSymbol: "⭐" },
  { id: "imup-5", name: "Sticker 5", src: "stickers/imup5.png", fallbackSymbol: "💖" },
  { id: "imup-6", name: "Sticker 6", src: "stickers/imup6.png", fallbackSymbol: "🎀" },
  { id: "imup-7", name: "Sticker 7", src: "stickers/imup7.png", fallbackSymbol: "🌷" },
  { id: "imup-8", name: "Sticker 8", src: "stickers/imup8.png", fallbackSymbol: "✨" },
  { id: "imup-9", name: "Sticker 9", src: "stickers/imup9.png", fallbackSymbol: "💗" },
  { id: "imup-10", name: "Sticker 10", src: "stickers/imup10.png", fallbackSymbol: "🌼" },
  { id: "imup-11", name: "Sticker 11", src: "stickers/imup11.png", fallbackSymbol: "💕" },
  { id: "imup-12", name: "Sticker 12", src: "stickers/imup12.png", fallbackSymbol: "🎉" },
];
  

let selectedFrame = FRAMES_CONFIG[0];
let activeStickers = [];
let selectedStickerIdx = -1;
let isDragging = false;
let dragOffset = { x: 0, y: 0 };
let renderVersion = 0;

// Muat gambar dengan aman tanpa bikin error kalau file belum ada
const imageCache = new Map();

function loadImageSafe(src) {
  if (!src) return Promise.resolve(null);

  if (imageCache.has(src)) {
    return imageCache.get(src);
  }

  const promise = new Promise((resolve) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);

    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

// Render seluruh Photo Strip (4 Foto + Latar Frame + Stickers)
export async function renderEditorCanvas(photos) {
  if (!canvas || !ctx) return;

  const photoList = Array.isArray(photos)
    ? photos
    : Array.isArray(capturedPhotos)
      ? capturedPhotos
      : [];

  const W = canvas.width;  // 400px
  const H = canvas.height; // 1120px

  // 1. Latar belakang warna frame
  ctx.fillStyle = selectedFrame.bgColor;
  ctx.fillRect(0, 0, W, H);

  // 2. Gambar 4 slot foto vertikal
  const padX = 28;
  const startY = 32;
  const slotW = W - padX * 2; // 344px
  const slotH = 225;
  const gapY = 18;

  const currentRender = ++renderVersion;

for (let i = 0; i < 4; i++) {
  const y = startY + i * (slotH + gapY);

  if (photoList[i]) {
    const photoImg = await loadImageSafe(photoList[i]);

    if (currentRender !== renderVersion) return;

    if (photoImg) {
  const sourceRatio = photoImg.width / photoImg.height;
  const targetRatio = slotW / slotH;

  let sourceX = 0;
  let sourceY = 0;
  let sourceW = photoImg.width;
  let sourceH = photoImg.height;

  if (sourceRatio > targetRatio) {
    sourceW = photoImg.height * targetRatio;
    sourceX = (photoImg.width - sourceW) / 2;
  } else {
    sourceH = photoImg.width / targetRatio;
    sourceY = (photoImg.height - sourceH) / 2;
  }

  ctx.drawImage(
    photoImg,
    sourceX, sourceY, sourceW, sourceH,
    padX, y, slotW, slotH
  );
}
  } else {
      ctx.fillStyle = "#E6E0D6";
      ctx.fillRect(padX, y, slotW, slotH);
      ctx.fillStyle = "#8C7A6B";
      ctx.font = "14px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Photo ${i + 1}`, W / 2, y + slotH / 2);
    }
  }

  // 3. Branding SPOOKY minimalis di bagian bawah strip
  ctx.fillStyle = selectedFrame.textColor;
  ctx.font = "600 24px 'Cormorant Garamond', serif";
  ctx.textAlign = "center";
  ctx.fillText("S P O O K Y", W / 2, H - 52);

  ctx.font = "11px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(
    new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    W / 2,
    H - 30
  );

  // 4. Gambar semua stiker yang dipilih user
  activeStickers.forEach((st, idx) => {
    if (st.img) {
      ctx.drawImage(st.img, st.x - st.size / 2, st.y - st.size / 2, st.size, st.size);
    } else {
      ctx.font = `${st.size}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = selectedFrame.textColor;
      ctx.fillText(st.symbol, st.x, st.y);
    }

    if (idx === selectedStickerIdx) {
      ctx.strokeStyle = "#8C7A6B";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(st.x - st.size / 2 - 4, st.y - st.size / 2 - 4, st.size + 8, st.size + 8);
      ctx.setLineDash([]);
    }
  });
}

// Render Galeri Pilihan Frame & Sticker di UI
function initFrameAndStickerUI() {
  const frameListEl = document.getElementById("frameSelector");
  const stickerListEl = document.getElementById("stickerSelector");
  if (!frameListEl || !stickerListEl) return;

  frameListEl.innerHTML = "";
  stickerListEl.innerHTML = "";

  const urlParams = new URLSearchParams(window.location.search);
const searchQuery = (urlParams.get("search") || "").toLowerCase();
const requestedFrame = (urlParams.get("frame") || "").toLowerCase();
const requestedSticker = (urlParams.get("sticker") || "").toLowerCase();

  // Render Pilihan Warna Frame
  FRAMES_CONFIG.filter((f) => f.name.toLowerCase().includes(searchQuery) || !searchQuery).forEach((frame, index) => {
    const item = document.createElement("div");
    const frameKey = frame.name.toLowerCase().replace(/\s+/g, "-");
const isSelected = requestedFrame
  ? frameKey === requestedFrame
  : index === 0;

item.className = `option-item ${isSelected ? "selected" : ""}`;

if (isSelected) {
  selectedFrame = frame;
}

    item.innerHTML = `<div style="width:100%;height:24px;background:${frame.bgColor};border:1px solid #ccc;border-radius:4px;margin-bottom:4px;"></div>${frame.name}`;
    item.onclick = () => {
      document.querySelectorAll("#frameSelector .option-item").forEach((el) => el.classList.remove("selected"));
      item.classList.add("selected");
      selectedFrame = frame;
      renderEditorCanvas();
    };
    frameListEl.appendChild(item);
  });

  // Render Pilihan Sticker
  STICKERS_CONFIG.filter((s) => s.name.toLowerCase().includes(searchQuery) || !searchQuery).forEach((sticker) => {
    const item = document.createElement("div");
    item.className = "option-item";
    item.dataset.stickerId = sticker.id;
    item.innerHTML = `<div style="font-size:1.3rem;">${sticker.fallbackSymbol}</div>${sticker.name}`;
    item.onclick = async () => {
      const loadedImg = await loadImageSafe(sticker.src);
      activeStickers.push({
        id: sticker.id,
        img: loadedImg,
        symbol: sticker.fallbackSymbol,
        x: 200,
        y: 250 + (activeStickers.length % 5) * 60,
        size: 54
      });
      selectedStickerIdx = activeStickers.length - 1;
      renderEditorCanvas();
    };
    stickerListEl.appendChild(item);
  });
const requestedStickerItem = stickerListEl.querySelector(
  `[data-sticker-id="${requestedSticker}"]`
);

if (requestedStickerItem) {
  requestedStickerItem.click();
}

}

// Interaksi Drag & Drop Sticker pada Canvas
if (canvas) {
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  
  // Interaksi Drag & Drop Sticker pada Canvas
  canvas.style.touchAction = "none";

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();

    if (e.pointerType === "mouse" && e.button !== 0) return;

    const pos = getCanvasCoords(e);
    selectedStickerIdx = -1;

    for (let i = activeStickers.length - 1; i >= 0; i--) {
      const st = activeStickers[i];

      if (
        Math.abs(pos.x - st.x) <= st.size / 2 &&
        Math.abs(pos.y - st.y) <= st.size / 2
      ) {
        selectedStickerIdx = i;
        isDragging = true;

        dragOffset = {
          x: pos.x - st.x,
          y: pos.y - st.y
        };

        canvas.setPointerCapture(e.pointerId);
        break;
      }
    }

    renderEditorCanvas();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging || selectedStickerIdx === -1) return;

    e.preventDefault();

    const pos = getCanvasCoords(e);

    activeStickers[selectedStickerIdx].x = pos.x - dragOffset.x;
    activeStickers[selectedStickerIdx].y = pos.y - dragOffset.y;

    renderEditorCanvas();
  });

  function stopStickerDragging() {
    isDragging = false;
  }

  canvas.addEventListener("pointerup", stopStickerDragging);
  canvas.addEventListener("pointercancel", stopStickerDragging);
  canvas.addEventListener("lostpointercapture", stopStickerDragging);

  // Kontrol Resize & Hapus Sticker
  document.getElementById("stickerGrowBtn")?.addEventListener("click", () => {
    if (selectedStickerIdx > -1) {
      activeStickers[selectedStickerIdx].size = Math.min(140, activeStickers[selectedStickerIdx].size + 10);
      renderEditorCanvas();
    }
  });

  document.getElementById("stickerShrinkBtn")?.addEventListener("click", () => {
    if (selectedStickerIdx > -1) {
      activeStickers[selectedStickerIdx].size = Math.max(24, activeStickers[selectedStickerIdx].size - 10);
      renderEditorCanvas();
    }
  });

  document.getElementById("stickerDeleteBtn")?.addEventListener("click", () => {
    if (selectedStickerIdx > -1) {
      activeStickers.splice(selectedStickerIdx, 1);
      selectedStickerIdx = -1;
      renderEditorCanvas();
    }
  });

  // Download Photo Strip PNG
  document.getElementById("downloadPhotoBtn")?.addEventListener("click", async () => {
    selectedStickerIdx = -1;
    await renderEditorCanvas();

    const link = document.createElement("a");
    link.download = `SPOOKY-photostrip-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png", 1.0);
    link.click();
  });

  // Simpan ke Firebase Cloud Storage & Gallery
  document.getElementById("saveCloudBtn")?.addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("Please log in first.");
    if (!Array.isArray(capturedPhotos) || capturedPhotos.length < 4) {
      return alert("Please take 4 photos first before saving!");
    }

    const btn = document.getElementById("saveCloudBtn");
    btn.disabled = true;
    btn.textContent = "Saving...";

    try {
      selectedStickerIdx = -1;
      await renderEditorCanvas();
      const dataUrl = canvas.toDataURL("image/png");
      const fileRef = ref(storage, `photostrips/${user.uid}/${Date.now()}.png`);
      await uploadString(fileRef, dataUrl, "data_url");
      const downloadUrl = await getDownloadURL(fileRef);

      await addDoc(collection(db, "photos"), {
        userId: user.uid,
        userName: user.displayName || "Spooky Guest",
        imageUrl: downloadUrl,
        frameId: selectedFrame.id,
        isPublic: true,
        createdAt: serverTimestamp()
      });

      alert("Saved to your SPOOKY Gallery!");
    } catch (err) {
      console.error(err);
      alert("Upload failed. Ensure Firebase Storage rules are configured.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Save to Gallery";
    }
  });

  initFrameAndStickerUI();
  renderEditorCanvas([]);
}
