const TREASURY_WALLET = "UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx";
const DAILY_REWARDS = [0.05, 0.08, 0.12, 0.15, 0.20, 0.25, 0.50];
let tonConnectUI = null;

function getCycleData() {
  try {
    const raw = localStorage.getItem("orx_cycle_" + window.ORX_STATE.userId);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { dayIndex: 0, lastClaimDate: "" };
}

function saveCycleData(data) {
  try {
    localStorage.setItem("orx_cycle_" + window.ORX_STATE.userId, JSON.stringify(data));
  } catch (e) {}
}

function renderWeekMatrix() {
  const container = document.getElementById("weekMatrix");
  const badge = document.getElementById("streakBadge");
  if (!container) return;
  const cycle = getCycleData();
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = cycle.lastClaimDate === today;

  container.innerHTML = "";
  for (let i = 0; i < 7; i++) {
    const node = document.createElement("div");
    let cls = "day-node";
    if (i < cycle.dayIndex || (i === cycle.dayIndex && claimedToday)) {
      cls += " claimed-day";
    } else if (i === cycle.dayIndex && !claimedToday) {
      cls += " active-day";
    }
    node.className = cls;
    node.innerHTML = `<div>D${i + 1}</div><div>+${DAILY_REWARDS[i]}</div>`;
    container.appendChild(node);
  }
  if (badge) badge.textContent = `Day ${Math.min(cycle.dayIndex + 1, 7)} / 7`;
}

window.addActivityLog = function(title, value) {
  if (!window.ORX_STATE.logs) window.ORX_STATE.logs = [];
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  window.ORX_STATE.logs.unshift({ title, value, time });
  if (window.ORX_STATE.logs.length > 20) window.ORX_STATE.logs.pop();
  saveLocalState();
  renderActivityLogs();
};

function renderActivityLogs() {
  const list = document.getElementById("logsList");
  if (!list) return;
  const logs = window.ORX_STATE.logs || [];
  if (logs.length === 0) {
    list.innerHTML = `<div class="hint-text">No transactions or protocol logs recorded yet.</div>`;
    return;
  }
  list.innerHTML = logs.map(item => `
    <div class="log-entry">
      <span>${item.title} <small style="color:#8a99bd">(${item.time})</small></span>
      <strong style="color:#00f0ff">${item.value}</strong>
    </div>
  `).join("");
}
function updateVerificationUI() {
  const statusEl = document.getElementById("verifyStatusText");
  const verifyBtn = document.getElementById("verifyAccountBtn");
  if (!statusEl) return;
  if (window.ORX_STATE.isVerified) {
    statusEl.textContent = "Verified ✓";
    statusEl.className = "verified-txt";
    if (verifyBtn) verifyBtn.style.display = "none";
  } else {
    statusEl.textContent = "Unverified";
    statusEl.className = "unverified-txt";
  }
}

function initTonConnect() {
  try {
    if (!window.TON_CONNECT_UI) return;
    tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
      manifestUrl: "https://orxcoin-app.vercel.app/tonconnect-manifest.json",
      buttonRootId: "ton-connect-btn"
    });
    tonConnectUI.onStatusChange(wallet => {
      const addrBox = document.getElementById("walletAddressBox");
      if (!addrBox) return;
      if (wallet && wallet.account) {
        const raw = wallet.account.address;
        addrBox.textContent = raw.slice(0, 8) + "..." + raw.slice(-8);
      } else {
        addrBox.textContent = "Not Connected";
      }
    });
  } catch (e) {}
}

function setupLanguageEngine() {
  const select = document.getElementById("langSelect");
  if (!select) return;
  const allLangs = Object.assign({}, window.I18N || {}, window.I18N_EXTRA || {}, window.I18N_EXTRA2 || {});
  const names = {
    en: "English", ar: "العربية", fr: "Français", es: "Español",
    ru: "Русский", zh: "中文", hi: "हिन्दी", pt: "Português",
    tr: "Türkçe", fa: "فارسی", id: "Bahasa Indonesia", de: "Deutsch"
  };

  function applyLang(code) {
    const dict = allLangs[code] || allLangs.en || {};
    document.documentElement.lang = code;
    document.documentElement.dir = (code === "ar" || code === "fa") ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
    localStorage.setItem("orx_lang", code);
  }

  select.innerHTML = "";
  Object.keys(names).forEach(code => {
    const opt = document.createElement("option");
    opt.value = code;
    opt.textContent = names[code];
    select.appendChild(opt);
  });
  const saved = localStorage.getItem("orx_lang") || "en";
  select.value = saved;
  applyLang(saved);
  select.onchange = () => applyLang(select.value);
}

document.addEventListener("DOMContentLoaded", () => {
  try { setupLanguageEngine(); } catch (e) {}
  try { renderWeekMatrix(); } catch (e) {}
  try { renderActivityLogs(); } catch (e) {}
  try { updateVerificationUI(); } catch (e) {}
  try { initTonConnect(); } catch (e) {}

  document.querySelectorAll(".dock-item").forEach(btn => {
    btn.onclick = () => {
      if (window.ORX_FX) window.ORX_FX.playTone(620, 0.06, "sine");
      document.querySelectorAll(".dock-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById(btn.getAttribute("data-tab"));
      if (target) target.classList.add("active");
    };
  });

  const claimBtn = document.getElementById("claimDailyBtn");
  if (claimBtn) {
    claimBtn.onclick = () => {
      const cycle = getCycleData();
      const today = new Date().toISOString().slice(0, 10);
      if (cycle.lastClaimDate === today) {
        showToast("Today's signal already claimed! Return tomorrow.");
        return;
      }
      const reward = DAILY_REWARDS[cycle.dayIndex] || 0.05;
      window.ORX_STATE.baseBalance += reward;
      cycle.lastClaimDate = today;
      cycle.dayIndex = (cycle.dayIndex + 1) % 7;
      saveCycleData(cycle);
      saveLocalState();
      syncCloudState(true);
      renderWeekMatrix();
      updateMiningVisuals();
      if (window.ORX_FX) window.ORX_FX.playReward();
      window.addActivityLog("Daily Cycle Reward", `+${reward.toFixed(2)} $ORX`);
      showToast(`Claimed +${reward.toFixed(2)} $ORX!`);
    };
  }

  const dailyAdBtn = document.getElementById("dailyAdTaskBtn");
  if (dailyAdBtn) {
    dailyAdBtn.onclick = () => triggerAdBlock(() => {
      window.ORX_STATE.baseBalance += 0.10;
      saveLocalState();
      syncCloudState(true);
      updateMiningVisuals();
      window.addActivityLog("Daily Ad Reward", "+0.10 $ORX");
      showToast("Earned +0.10 $ORX!");
    });
  }

  const verifyBtn = document.getElementById("verifyAccountBtn");
  if (verifyBtn) {
    verifyBtn.onclick = async () => {
      if (!tonConnectUI || !tonConnectUI.connected) {
        showToast("Connect your TON wallet in the Wallet tab first.");
        return;
      }
      try {
        await tonConnectUI.sendTransaction({
          validUntil: Math.floor(Date.now() / 1000) + 300,
          messages: [{ address: TREASURY_WALLET, amount: "50000000" }]
        });
        window.ORX_STATE.isVerified = true;
        saveLocalState();
        await syncCloudState(true);
        updateVerificationUI();
        if (window.ORX_FX) window.ORX_FX.playReward();
        window.addActivityLog("Account Verified", "0.05 TON");
        showToast("Account Verified Successfully!");
      } catch (e) {
        showToast("Verification cancelled.");
      }
    };
  }

  const withdrawBtn = document.getElementById("withdrawBtn");
  if (withdrawBtn) {
    withdrawBtn.onclick = () => {
      if (!window.ORX_STATE.isVerified) {
        showToast("Please verify your account (0.05 TON) first.");
        return;
      }
      if (window.ORX_STATE.baseBalance < 50) {
        showToast("Minimum withdrawal is 50.00 $ORX.");
        return;
      }
      window.addActivityLog("Withdrawal Queued", `${window.ORX_STATE.baseBalance.toFixed(2)} $ORX`);
      showToast("Withdrawal request queued for TGE!");
    };
  }

  const copyRefBtn = document.getElementById("copyRefBtn");
  if (copyRefBtn) {
    copyRefBtn.onclick = () => {
      const link = `https://t.me/ORXcoin_mine_bot/app?startapp=${window.ORX_STATE.userId}`;
      navigator.clipboard.writeText(link).catch(() => {});
      if (window.ORX_FX) window.ORX_FX.playTone(740, 0.08, "sine");
      showToast("Invite link copied!");
    };
  }

  const logsToggle = document.getElementById("toggleLogsBtn");
  if (logsToggle) {
    logsToggle.onclick = () => {
      const body = document.getElementById("logsList");
      const arrow = document.getElementById("logsArrow");
      if (!body) return;
      const open = body.classList.toggle("open");
      if (arrow) arrow.textContent = open ? "▲" : "▼";
    };
  }

  const openSet = document.getElementById("openSettingsBtn");
  const closeSet = document.getElementById("closeSettingsBtn");
  const modal = document.getElementById("settingsModal");
  if (openSet && modal) openSet.onclick = () => modal.classList.remove("hidden");
  if (closeSet && modal) closeSet.onclick = () => modal.classList.add("hidden");
});
