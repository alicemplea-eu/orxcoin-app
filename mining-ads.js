const SESSION_SECONDS = 8 * 3600;
const BASE_RATE = 0.05;
const MAX_BOOSTS = 30;
const ADSGRAM_BLOCK_ID = "64453";

window.ORX_STATE = {
  userId: "guest_orx_user",
  baseBalance: 0,
  miningEnd: 0,
  lastTick: 0,
  notifiedEnd: false,
  boostCount: 0,
  boostResetDate: "",
  isVerified: false,
  logs: []
};

function showToast(msg) {
  const box = document.getElementById("toastBox");
  if (!box) return;
  box.textContent = msg;
  box.style.display = "block";
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { box.style.display = "none"; }, 3600);
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function initUserIdentity() {
  try {
    const tg = window.Telegram && window.Telegram.WebApp;
    const user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (user && user.id) window.ORX_STATE.userId = String(user.id);
  } catch (e) {}
  const pid = document.getElementById("profileUserId");
  if (pid) pid.textContent = window.ORX_STATE.userId;
}

function loadLocalState() {
  try {
    const raw = localStorage.getItem("orx_v27_" + window.ORX_STATE.userId);
    if (raw) Object.assign(window.ORX_STATE, JSON.parse(raw));
  } catch (e) {}
  if (window.ORX_STATE.boostResetDate !== getTodayKey()) {
    window.ORX_STATE.boostCount = 0;
    window.ORX_STATE.boostResetDate = getTodayKey();
  }
}

function saveLocalState() {
  try {
    localStorage.setItem("orx_v27_" + window.ORX_STATE.userId, JSON.stringify(window.ORX_STATE));
  } catch (e) {}
}

function getEffectiveRate() {
  return BASE_RATE * (1 + window.ORX_STATE.boostCount * 0.05);
}

function triggerSessionCompleteAlert() {
  if (window.ORX_STATE.notifiedEnd) return;
  window.ORX_STATE.notifiedEnd = true;
  if (window.ORX_FX) window.ORX_FX.playReward();
  if (window.addActivityLog) window.addActivityLog("8h Session Completed", "Ready to Restart");
  showToast("⚡ Mining Session Complete! Tap START MINING for next 8h.");
  try {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.showAlert) {
      tg.showAlert("Your 8-hour ORXcoin ($ORX) mining session has finished! Start your next session now.");
    }
  } catch (e) {}
}

function processBackgroundAccrual() {
  const now = Math.floor(Date.now() / 1000);
  const end = window.ORX_STATE.miningEnd;
  const last = window.ORX_STATE.lastTick;
  if (!end || !last) return;

  const effectiveNow = Math.min(now, end);
  if (effectiveNow > last) {
    const deltaSec = effectiveNow - last;
    window.ORX_STATE.baseBalance += (deltaSec / 3600) * getEffectiveRate();
    window.ORX_STATE.lastTick = effectiveNow;
  }
  if (now >= end) {
    window.ORX_STATE.miningEnd = 0;
    window.ORX_STATE.lastTick = 0;
    triggerSessionCompleteAlert();
  }
  saveLocalState();
}
async function syncCloudState(pushOnly = false) {
  if (!window.supabaseClient) return;
  try {
    if (!pushOnly) {
      const { data } = await window.supabaseClient
        .from("users")
        .select("*")
        .eq("telegram_id", window.ORX_STATE.userId)
        .maybeSingle();
      if (data) {
        if (Number(data.balance) > window.ORX_STATE.baseBalance) {
          window.ORX_STATE.baseBalance = Number(data.balance);
        }
        if (Number(data.mining_start) > window.ORX_STATE.miningEnd) {
          window.ORX_STATE.miningEnd = Number(data.mining_start);
          window.ORX_STATE.lastTick = Math.floor(Date.now() / 1000);
        }
        if (data.is_verified) window.ORX_STATE.isVerified = true;
      }
    }
    await window.supabaseClient.from("users").upsert({
      telegram_id: window.ORX_STATE.userId,
      balance: window.ORX_STATE.baseBalance,
      mining_start: window.ORX_STATE.miningEnd,
      is_verified: window.ORX_STATE.isVerified,
      updated_at: new Date().toISOString()
    }, { onConflict: "telegram_id" });
  } catch (e) {}
}

function renderEnergyMatrix() {
  const matrix = document.getElementById("energyMatrix");
  const countEl = document.getElementById("boostCountDisplay");
  const multEl = document.getElementById("boostMultiplier");
  if (!matrix) return;
  matrix.innerHTML = "";
  for (let i = 0; i < MAX_BOOSTS; i++) {
    const cell = document.createElement("div");
    cell.className = "energy-cell" + (i < window.ORX_STATE.boostCount ? " charged" : "");
    matrix.appendChild(cell);
  }
  if (countEl) countEl.textContent = `${window.ORX_STATE.boostCount}/${MAX_BOOSTS}`;
  if (multEl) multEl.textContent = `+${window.ORX_STATE.boostCount * 5}%`;
}

function updateMiningVisuals() {
  processBackgroundAccrual();
  const now = Math.floor(Date.now() / 1000);
  const end = window.ORX_STATE.miningEnd;
  const dot = document.getElementById("statusDot");
  const statusTxt = document.getElementById("statusText");
  const btn = document.getElementById("mineBtn");
  const btnTxt = document.getElementById("mineBtnText");
  const timerEl = document.getElementById("timerDisplay");
  const balEl = document.getElementById("balanceDisplay");
  const wBalEl = document.getElementById("walletBalDisplay");
  const rateEl = document.getElementById("rateDisplay");

  const balStr = window.ORX_STATE.baseBalance.toFixed(4);
  if (balEl) balEl.textContent = balStr;
  if (wBalEl) wBalEl.textContent = balStr;
  if (rateEl) rateEl.textContent = `⚡ ${getEffectiveRate().toFixed(4)} $ORX/h`;

  if (end > now) {
    const rem = end - now;
    const h = String(Math.floor(rem / 3600)).padStart(2, "0");
    const m = String(Math.floor((rem % 3600) / 60)).padStart(2, "0");
    const s = String(rem % 60).padStart(2, "0");
    if (timerEl) timerEl.textContent = `${h}:${m}:${s}`;
    if (dot) dot.className = "status-dot online";
    if (statusTxt) statusTxt.textContent = "ORX • LIVE";
    if (btn) btn.className = "reactor-btn active";
    if (btnTxt) btnTxt.textContent = "REACTOR ACTIVE...";
    if (window.ORX_FX) window.ORX_FX.isMining = true;
  } else {
    if (timerEl) timerEl.textContent = "08:00:00";
    if (dot) dot.className = "status-dot offline";
    if (statusTxt) statusTxt.textContent = "ORX • IDLE";
    if (btn) btn.className = "reactor-btn idle";
    if (btnTxt) btnTxt.textContent = "START MINING";
    if (window.ORX_FX) window.ORX_FX.isMining = false;
  }
}

function triggerAdBlock(onSuccess) {
  if (!window.Adsgram) {
    showToast("Ad network is initializing. Please try shortly.");
    return;
  }
  try {
    const controller = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
    controller.show().then(() => {
      if (window.ORX_FX) window.ORX_FX.playReward();
      onSuccess();
    }).catch(() => {
      showToast("Ads are currently under review by AdsGram.");
    });
  } catch (e) {
    showToast("Sponsor channel calibrating. Try again shortly.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initUserIdentity();
  loadLocalState();
  processBackgroundAccrual();
  renderEnergyMatrix();
  updateMiningVisuals();
  syncCloudState(false);

  const mineBtn = document.getElementById("mineBtn");
  if (mineBtn) {
    mineBtn.onclick = () => {
      const now = Math.floor(Date.now() / 1000);
      if (window.ORX_STATE.miningEnd > now) {
        showToast("Quantum Reactor is already running!");
        return;
      }
      window.ORX_STATE.miningEnd = now + SESSION_SECONDS;
      window.ORX_STATE.lastTick = now;
      window.ORX_STATE.notifiedEnd = false;
      saveLocalState();
      syncCloudState(true);
      updateMiningVisuals();
      if (window.ORX_FX) window.ORX_FX.playIgnition();
      if (window.addActivityLog) window.addActivityLog("Mining Started", "8h Session");
    };
  }

  const boostBtn = document.getElementById("boostBtn");
  if (boostBtn) {
    boostBtn.onclick = () => {
      if (window.ORX_STATE.boostCount >= MAX_BOOSTS) {
        showToast("Daily Overdrive capacity reached (30/30).");
        return;
      }
      triggerAdBlock(() => {
        processBackgroundAccrual();
        window.ORX_STATE.boostCount += 1;
        saveLocalState();
        renderEnergyMatrix();
        updateMiningVisuals();
        if (window.addActivityLog) window.addActivityLog("Overdrive Boost +5%", `Cell ${window.ORX_STATE.boostCount}/30`);
        showToast("Overdrive +5% Hashrate Activated!");
      });
    };
  }

  setInterval(updateMiningVisuals, 1000);
});
