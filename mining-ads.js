/* ================================================================
   ORXcoin ($ORX) - 10-Year Dynamic Halving & Wallet-Gated Mining
   ================================================================ */
(function () {
  const SESSION_SECONDS = 8 * 3600;
  const MAX_DAILY_ADS = 30;
  const BOOST_PER_AD = 1.5;
  const ADSGRAM_BLOCK_ID = "64453";

  window.ORX_MINING = {
    baseRate: 0.0100,
    balance: parseFloat(localStorage.getItem("orx_balance") || "0"),
    miningEnd: parseInt(localStorage.getItem("orx_mining_end") || "0", 10),
    adCells: 0,
    timerInterval: null,

    computeDynamicRate: function (totalUsers) {
      if (totalUsers >= 1000000) return 0.0005;
      if (totalUsers >= 100000) return 0.0010;
      if (totalUsers >= 10000) return 0.0025;
      return 0.0100;
    },

    loadDailyAdState: function () {
      const today = new Date().toISOString().slice(0, 10);
      const savedDay = localStorage.getItem("orx_ad_day");
      if (savedDay !== today) {
        localStorage.setItem("orx_ad_day", today);
        localStorage.setItem("orx_ad_cells", "0");
        this.adCells = 0;
      } else {
        this.adCells = parseInt(localStorage.getItem("orx_ad_cells") || "0", 10);
      }
      this.updateBoostUI();
    },

    updateBoostUI: function () {
      const boostPct = (this.adCells * BOOST_PER_AD).toFixed(1).replace(/\.0$/, "");
      const boostEl = document.getElementById("boost-percent");
      const cellsEl = document.getElementById("ad-cells-count");
      if (boostEl) boostEl.textContent = "+" + boostPct + "%";
      if (cellsEl) cellsEl.textContent = String(this.adCells);
    },

    getEffectiveRate: function () {
      const multiplier = 1 + (this.adCells * BOOST_PER_AD) / 100;
      return this.baseRate * multiplier;
    }
  };
  window.handleMiningButton = async function () {
    const now = Date.now();
    if (window.ORX_MINING.miningEnd > now) return;

    if (window.ORX_SECURITY) {
      const check = window.ORX_SECURITY.canStartMining();
      if (!check.ok) {
        alert(check.message);
        if (typeof window.switchTab === "function") window.switchTab("wallet");
        return;
      }
    }

    const newEnd = now + SESSION_SECONDS * 1000;
    window.ORX_MINING.miningEnd = newEnd;
    localStorage.setItem("orx_mining_end", String(newEnd));
    window.ORX_MINING.syncVisualState();

    if (window.supabaseClient && window.currentUserId) {
      await window.supabaseClient
        .from("users")
        .update({
          mining_end: new Date(newEnd).toISOString(),
          notified: false,
          updated_at: new Date().toISOString()
        })
        .eq("telegram_id", window.currentUserId);
    }
  };

  window.ORX_MINING.syncVisualState = function () {
    const btn = document.getElementById("mine-action-btn");
    const badge = document.getElementById("mining-status-badge");
    const timerEl = document.getElementById("session-timer");
    const isActive = this.miningEnd > Date.now();

    if (btn) {
      if (isActive) {
        btn.textContent = "MINING ACTIVE";
        btn.classList.remove("btn-mine-ignited");
        btn.classList.add("btn-mine-dimmed");
      } else {
        btn.textContent = "START MINING";
        btn.classList.remove("btn-mine-dimmed");
        btn.classList.add("btn-mine-ignited");
      }
    }

    if (badge) {
      badge.textContent = isActive ? "● ACTIVE" : "● IDLE";
      badge.style.background = isActive ? "rgba(16,185,129,0.16)" : "rgba(239,68,68,0.16)";
      badge.style.color = isActive ? "#34d399" : "#f87171";
    }

    if (!isActive && timerEl) timerEl.textContent = "08:00:00";
  };

  window.ORX_MINING.startTicker = function () {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const now = Date.now();
      const balEl = document.getElementById("balance-display");
      const wBalEl = document.getElementById("wallet-balance-display");
      const timerEl = document.getElementById("session-timer");

      if (this.miningEnd > now) {
        this.balance += this.getEffectiveRate() / 3600;
        localStorage.setItem("orx_balance", this.balance.toFixed(6));
        const rem = Math.floor((this.miningEnd - now) / 1000);
        const h = String(Math.floor(rem / 3600)).padStart(2, "0");
        const m = String(Math.floor((rem % 3600) / 60)).padStart(2, "0");
        const s = String(rem % 60).padStart(2, "0");
        if (timerEl) timerEl.textContent = h + ":" + m + ":" + s;
      } else if (this.miningEnd !== 0) {
        this.miningEnd = 0;
        localStorage.setItem("orx_mining_end", "0");
        this.syncVisualState();
      }

      if (balEl) balEl.textContent = this.balance.toFixed(4);
      if (wBalEl) wBalEl.textContent = this.balance.toFixed(4);
    }, 1000);
  };
  function showAdsGramReward(onSuccess) {
    if (window.Adsgram) {
      const AdController = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
      AdController.show().then(() => onSuccess()).catch(() => alert("Ad closed before completion."));
    } else {
      onSuccess();
    }
  }

  window.watchBoostAd = function () {
    window.ORX_MINING.loadDailyAdState();
    if (window.ORX_MINING.adCells >= MAX_DAILY_ADS) {
      alert("Daily limit reached (30/30 ads). Resets automatically in 24h.");
      return;
    }
    showAdsGramReward(() => {
      window.ORX_MINING.adCells += 1;
      localStorage.setItem("orx_ad_cells", String(window.ORX_MINING.adCells));
      window.ORX_MINING.updateBoostUI();
    });
  };

  window.watchEarnAd = function () {
    const lastWatch = parseInt(localStorage.getItem("orx_last_earn_ad") || "0", 10);
    const cooldown = 6 * 3600 * 1000;
    if (Date.now() - lastWatch < cooldown) {
      alert("Next Watch & Earn reward unlocks every 6 hours.");
      return;
    }
    showAdsGramReward(() => {
      localStorage.setItem("orx_last_earn_ad", String(Date.now()));
      window.ORX_MINING.balance += 0.0100;
      localStorage.setItem("orx_balance", window.ORX_MINING.balance.toFixed(6));
      alert("+0.0100 $ORX added to your balance!");
    });
  };

  window.claimDailyReward = function () {
    const rewards = [0.005, 0.010, 0.015, 0.020, 0.025, 0.035, 0.050];
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem("orx_daily_claimed_date") === today) {
      alert("Daily streak reward already collected today.");
      return;
    }
    const dayIdx = parseInt(localStorage.getItem("orx_daily_streak_idx") || "0", 10) % 7;
    const reward = rewards[dayIdx];
    window.ORX_MINING.balance += reward;
    localStorage.setItem("orx_balance", window.ORX_MINING.balance.toFixed(6));
    localStorage.setItem("orx_daily_claimed_date", today);
    localStorage.setItem("orx_daily_streak_idx", String((dayIdx + 1) % 7));
    alert("Collected +" + reward.toFixed(3) + " $ORX!");
  };

  document.addEventListener("DOMContentLoaded", function () {
    window.ORX_MINING.loadDailyAdState();
    window.ORX_MINING.syncVisualState();
    window.ORX_MINING.startTicker();
  });
})();
