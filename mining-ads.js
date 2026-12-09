const SESSION_SECONDS = 8 * 3600;
const BASE_RATE = 0.05;
const MAX_BOOSTS = 30;
const ADSGRAM_BLOCK_ID = "64453";

window.ORX_STATE = {
  userId: null,
  balance: 0,
  miningStart: 0,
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
  window._toastTimer = setTimeout(() => { box.style.display = "none"; }, 3200);
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function initUserIdentity() {
  const tg = window.Telegram && window.Telegram.WebApp;
  const user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  window.ORX_STATE.userId = user ? String(user.id) : "guest_orx_user";
}

function loadLocalState() {
  const raw = localStorage.getItem("orx_state_" + window.ORX_STATE.userId);
  if (raw) {
    try {
      Object.assign(window.ORX_STATE, JSON.parse(raw));
    } catch (e) {}
  }
  if (window.ORX_STATE.boostResetDate !== getTodayKey()) {
    window.ORX_STATE.boostCount = 0;
    window.ORX_STATE.boostResetDate = getTodayKey();
  }
}

function saveLocalState() {
  localStorage.setItem("orx_state_" + window.ORX_STATE.userId, JSON.stringify(window.ORX_STATE));
}
async function syncCloudState(pushOnly = false) {
  if (!window.supabaseClient || !window.ORX_STATE.userId) return;
  try {
    if (!pushOnly) {
      const { data } = await window.supabaseClient
        .from("users")
        .select("*")
        .eq("telegram_id", window.ORX_STATE.userId)
        .maybeSingle();
      if (data) {
        if (Number(data.balance) > window.ORX_STATE.balance) {
          window.ORX_STATE.balance = Number(data.balance);
        }
        if (Number(data.mining_start) > window.ORX_STATE.miningStart) {
          window.ORX_STATE.miningStart = Number(data.mining_start);
        }
        if (data.is_verified) window.ORX_STATE.isVerified = true;
      }
    }
    await window.supabaseClient.from("users").upsert({
      telegram_id: window.ORX_STATE.userId,
      balance: window.ORX_STATE.balance,
      mining_start: window.ORX_STATE.miningStart,
      is_verified: window.ORX_STATE.isVerified,
      updated_at: new Date().toISOString()
    }, { onConflict: "telegram_id" });
  } catch (e) {}
}

function getEffectiveRate() {
  const boostFactor = 1 + window.ORX_STATE.boostCount * 0.05;
  return BASE_RATE * boostFactor;
}

function settleOfflineMining() {
  const start = window.ORX_STATE.miningStart;
  if (!start) return;
  const now = Math.floor(Date.now() / 1000);
  const elapsed = Math.max(0, now - start);
  const effectiveElapsed = Math.min(elapsed, SESSION_SECONDS);
  const earned = (effectiveElapsed / 3600) * getEffectiveRate();
  if (earned > 0) {
    window.ORX_STATE.balance += earned;
    if (elapsed >= SESSION_SECONDS) {
      window.ORX_STATE.miningStart = 0;
    } else {
      window.ORX_STATE.miningStart = now;
    }
    saveLocalState();
    syncCloudState(true);
  }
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
  const start = window.ORX_STATE.miningStart;
  const now = Math.floor(Date.now() / 1000);
  const dot = document.getElementById("statusDot");
  const statusTxt = document.getElementById("statusText");
  const btn = document.getElementById("mineBtn");
  const btnTxt = document.getElementById("mineBtnText");
  const timerEl = document.getElementById("timerDisplay");
  const balEl = document.getElementById("balanceDisplay");
  const rateEl = document.getElementById("rateDisplay");

  const rate = getEffectiveRate();
  if (rateEl) rateEl.textContent = `⚡ ${rate.toFixed(4)} $ORX/h`;

  if (start > 0 && now - start < SESSION_SECONDS) {
    const elapsed = now - start;
    const rem = SESSION_SECONDS - elapsed;
    const liveBalance = window.ORX_STATE.balance + (elapsed / 3600) * rate;
    if (balEl) balEl.textContent = liveBalance.toFixed(4);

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
    if (start > 0) settleOfflineMining();
    if (balEl) balEl.textContent = window.ORX_STATE.balance.toFixed(4);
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
      showToast("No sponsor signal available right now. Try again soon.");
    });
  } catch (e) {
    showToast("Sponsor channel calibrating. Try again shortly.");
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  initUserIdentity();
  loadLocalState();
  settleOfflineMining();
  await syncCloudState(false);
  renderEnergyMatrix();
  updateMiningVisuals();

  const mineBtn = document.getElementById("mineBtn");
  if (mineBtn) {
    mineBtn.onclick = () => {
      const now = Math.floor(Date.now() / 1000);
      if (window.ORX_STATE.miningStart > 0 && now - window.ORX_STATE.miningStart < SESSION_SECONDS) {
        showToast("Quantum Reactor is already running!");
        return;
      }
      window.ORX_STATE.miningStart = now;
      if (window.ORX_FX) window.ORX_FX.playIgnition();
      if (window.addActivityLog) window.addActivityLog("Mining Session Started", "+8h Cycle");
      saveLocalState();
      syncCloudState(true);
      updateMiningVisuals();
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
        settleOfflineMining();
        window.ORX_STATE.boostCount += 1;
        if (window.addActivityLog) window.addActivityLog("Overdrive Boost +5%", `Cell ${window.ORX_STATE.boostCount}/30`);
        saveLocalState();
        renderEnergyMatrix();
        updateMiningVisuals();
        showToast("Overdrive +5% Hashrate Activated!");
      });
    };
  }

  setInterval(updateMiningVisuals, 1000);
});
