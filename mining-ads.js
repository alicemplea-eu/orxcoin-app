const ADSGRAM_BLOCK_ID = "64453";
let userState = {
  balance: 0,
  miningEnd: 0,
  adsWatchedToday: 0,
  adsResetTime: 0,
  dailyStreak: 0,
  lastDailyClaim: 0,
  lastWatchEarn: 0,
  activeMiners: 1200
};

function getSovereignBaseRate(miners) {
  if (miners <= 10000) return 0.0100;
  if (miners <= 100000) return 0.0025;
  if (miners <= 500000) return 0.0010;
  return 0.0005;
}

function getEffectiveRate() {
  const base = getSovereignBaseRate(userState.activeMiners);
  const boost = 1 + (userState.adsWatchedToday * 0.015);
  return base * boost;
}

function pulseCoin() {
  const coin = document.getElementById("coin-3d-overlay");
  if (!coin) return;
  coin.style.transform = "scale(1.18) rotateY(25deg)";
  setTimeout(() => { coin.style.transform = ""; }, 280);
  if (typeof playRewardSound === "function") playRewardSound();
}

function initEnergyCanvas() {
  const canvas = document.getElementById("energy-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = canvas.offsetWidth || 360;
  canvas.height = canvas.offsetHeight || 290;
  const sparks = Array.from({ length: 18 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2 + 1,
    vx: (Math.random() - 0.5) * 0.8,
    vy: -Math.random() * 0.9 - 0.2
  }));
  function animateSparks() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isMining = Date.now() < userState.miningEnd;
    sparks.forEach(s => {
      s.x += s.vx * (isMining ? 2 : 0.5);
      s.y += s.vy * (isMining ? 2 : 0.5);
      if (s.y < 0) { s.y = canvas.height; s.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = isMining ? "rgba(255, 215, 0, 0.85)" : "rgba(0, 168, 255, 0.45)";
      ctx.fill();
    });
    requestAnimationFrame(animateSparks);
  }
  animateSparks();
}

async function handleMiningClick() {
  const now = Date.now();
  if (now < userState.miningEnd) return;
  userState.miningEnd = now + (8 * 3600 * 1000);
  updateMiningUI();
  pulseCoin();
  if (typeof syncUserToSupabase === "function") {
    await syncUserToSupabase(true);
  }
  const u = typeof getTgUser === "function" ? getTgUser() : null;
  if (u && typeof logUserAction === "function") {
    logUserAction(u.id, "START_MINING", 0);
  }
}

function showAdsGram(onReward) {
  if (window.Adsgram) {
    const AdController = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
    AdController.show().then(() => {
      onReward();
    }).catch(() => {
      alert("Ad not ready right now, try again.");
    });
  } else {
    onReward();
  }
}

function watchBoostAd() {
  const now = Date.now();
  if (now > userState.adsResetTime) {
    userState.adsWatchedToday = 0;
    userState.adsResetTime = now + (24 * 3600 * 1000);
  }
  if (userState.adsWatchedToday >= 30) return;
  showAdsGram(() => {
    userState.adsWatchedToday += 1;
    updateMiningUI();
    if (typeof playRewardSound === "function") playRewardSound();
    const u = typeof getTgUser === "function" ? getTgUser() : null;
    if (u && typeof logUserAction === "function") {
      logUserAction(u.id, "AD_BOOST", 1.5);
    }
  });
}

const DAILY_REWARDS = [0.005, 0.010, 0.015, 0.020, 0.030, 0.040, 0.050];

function renderDailyGrid() {
  const grid = document.getElementById("daily-days-grid");
  if (!grid) return;
  grid.innerHTML = "";
  const currentDay = (userState.dailyStreak % 7) + 1;
  DAILY_REWARDS.forEach((amt, idx) => {
    const dayNum = idx + 1;
    const cell = document.createElement("div");
    cell.className = "day-cell" + (dayNum === currentDay ? " active" : (dayNum < currentDay ? " claimed" : ""));
    cell.innerHTML = "<div>D" + dayNum + "</div><b>" + (dayNum === 7 ? "🎁" : amt.toFixed(3)) + "</b>";
    grid.appendChild(cell);
  });
  const streakEl = document.getElementById("streak-days");
  if (streakEl) streakEl.textContent = userState.dailyStreak;
}

async function claimDailyReward() {
  const now = Date.now();
  if (now - userState.lastDailyClaim < 24 * 3600 * 1000) return;
  const idx = userState.dailyStreak % 7;
  const rewardAmt = DAILY_REWARDS[idx];
  userState.balance += rewardAmt;
  userState.dailyStreak += 1;
  userState.lastDailyClaim = now;
  renderDailyGrid();
  updateMiningUI();
  if (typeof playRewardSound === "function") playRewardSound();
  if (typeof syncUserToSupabase === "function") await syncUserToSupabase(false);
  const u = typeof getTgUser === "function" ? getTgUser() : null;
  if (u && typeof logUserAction === "function") {
    logUserAction(u.id, "DAILY_REWARD", rewardAmt);
  }
}

function claimWatchEarn() {
  const now = Date.now();
  if (now - userState.lastWatchEarn < 6 * 3600 * 1000) return;
  showAdsGram(async () => {
    userState.balance += 0.010;
    userState.lastWatchEarn = Date.now();
    updateMiningUI();
    if (typeof playRewardSound === "function") playRewardSound();
    if (typeof syncUserToSupabase === "function") await syncUserToSupabase(false);
    const u = typeof getTgUser === "function" ? getTgUser() : null;
    if (u && typeof logUserAction === "function") {
      logUserAction(u.id, "WATCH_EARN", 0.010);
    }
  });
}

function updateMiningUI() {
  const now = Date.now();
  const isMining = now < userState.miningEnd;
  const rate = getEffectiveRate();
  const rateEl = document.getElementById("mining-rate-val");
  const balEl = document.getElementById("main-balance");
  const timerEl = document.getElementById("mining-timer");
  const btnEl = document.getElementById("btn-mine-action");
  const coinEl = document.getElementById("coin-3d-overlay");
  const adsEl = document.getElementById("ads-count");
  if (rateEl) rateEl.textContent = rate.toFixed(4);
  if (balEl) balEl.textContent = userState.balance.toFixed(6);
  if (adsEl) adsEl.textContent = userState.adsWatchedToday;
  if (coinEl) coinEl.classList.toggle("mining-active", isMining);
  if (btnEl) {
    btnEl.className = "btn-mine-sovereign " + (isMining ? "active" : "stopped");
    const lang = localStorage.getItem("orx_lang") || "ar";
    const dict = (typeof I18N_DATA !== "undefined" && I18N_DATA[lang]) ? I18N_DATA[lang] : {};
    btnEl.textContent = isMining ? (dict.mining_active || "MINING ACTIVE") : (dict.start_mining || "START MINING");
  }
  if (timerEl) {
    if (isMining) {
      const diff = Math.max(0, Math.floor((userState.miningEnd - now) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, "0");
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
      const s = String(diff % 60).padStart(2, "0");
      timerEl.textContent = h + ":" + m + ":" + s;
    } else {
      timerEl.textContent = "08:00:00";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderDailyGrid();
  initEnergyCanvas();
  updateMiningUI();
  let syncCounter = 0;
  setInterval(() => {
    if (Date.now() < userState.miningEnd) {
      userState.balance += getEffectiveRate() / 3600;
      syncCounter += 1;
      if (syncCounter >= 15) {
        syncCounter = 0;
        if (typeof syncUserToSupabase === "function") syncUserToSupabase(false);
      }
    }
    updateMiningUI();
  }, 1000);
});
