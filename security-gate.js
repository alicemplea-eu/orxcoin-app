const tgApp = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
let audioEnabled = true;

function initTelegramSecurity() {
  if (!tgApp) return;
  tgApp.ready();
  tgApp.expand();
  if (typeof tgApp.enableClosingConfirmation === "function") {
    tgApp.enableClosingConfirmation();
  }
  const user = tgApp.initDataUnsafe && tgApp.initDataUnsafe.user;
  if (user) {
    const uName = user.username ? "@" + user.username : (user.first_name || "Miner");
    const hName = document.getElementById("header-username");
    const iName = document.getElementById("id-username");
    const iNum = document.getElementById("id-tg-num");
    if (hName) hName.textContent = uName;
    if (iName) iName.textContent = uName;
    if (iNum) iNum.textContent = user.id;
    if (user.photo_url) {
      const hAv = document.getElementById("header-avatar");
      const iAv = document.getElementById("id-avatar");
      if (hAv) hAv.src = user.photo_url;
      if (iAv) iAv.src = user.photo_url;
    }
  }
}

function getDeviceFingerprint() {
  let fp = localStorage.getItem("orx_device_fp");
  if (!fp) {
    const raw = [navigator.userAgent, screen.width, screen.height, Intl.DateTimeFormat().resolvedOptions().timeZone].join("|");
    fp = btoa(unescape(encodeURIComponent(raw))).slice(0, 32);
    localStorage.setItem("orx_device_fp", fp);
  }
  return fp;
}

function openRoyalGate() {
  const gate = document.getElementById("royal-gate-overlay");
  if (!gate) return;
  gate.classList.add("opened");
  if (audioEnabled) {
    const wAudio = document.getElementById("audio-welcome");
    const bgmAudio = document.getElementById("audio-bgm");
    if (wAudio) wAudio.play().catch(() => {});
    setTimeout(() => {
      if (bgmAudio && audioEnabled) {
        bgmAudio.volume = 0.25;
        bgmAudio.play().catch(() => {});
      }
    }, 1800);
  }
  setTimeout(() => gate.classList.add("hidden"), 1300);
}

function toggleAudio() {
  audioEnabled = !audioEnabled;
  const btn = document.getElementById("btn-sound");
  const bgmAudio = document.getElementById("audio-bgm");
  if (btn) btn.textContent = audioEnabled ? "🔊" : "🔇";
  if (bgmAudio) {
    if (audioEnabled) {
      bgmAudio.volume = 0.25;
      bgmAudio.play().catch(() => {});
    } else {
      bgmAudio.pause();
    }
  }
}

function playRewardSound() {
  if (!audioEnabled) return;
  const rAudio = document.getElementById("audio-reward");
  if (rAudio) {
    rAudio.currentTime = 0;
    rAudio.play().catch(() => {});
  }
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-pill").forEach(b => b.classList.remove("active"));
  const target = document.getElementById("tab-" + tabName);
  const pill = document.querySelector('.nav-pill[data-tab="' + tabName + '"]');
  if (target) target.classList.add("active");
  if (pill) pill.classList.add("active");
}

function openModal(modalId) {
  const m = document.getElementById(modalId);
  if (m) m.classList.remove("hidden");
  if (modalId === "modal-leaderboard" && typeof loadLeaderboard === "function") {
    loadLeaderboard();
  }
}

function closeModal(modalId) {
  const m = document.getElementById(modalId);
  if (m) m.classList.add("hidden");
}

document.addEventListener("DOMContentLoaded", () => {
  initTelegramSecurity();
  getDeviceFingerprint();
  const enterBtn = document.getElementById("enter-gate-btn");
  if (enterBtn) enterBtn.addEventListener("click", openRoyalGate);
});
