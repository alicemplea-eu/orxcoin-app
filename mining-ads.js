(function () {
  var BASE_RATE = 0.05;
  var SESSION_SEC = 8 * 3600;
  var AdController = null;
  try {
    if (window.Adsgram) {
      AdController = window.Adsgram.init({ blockId: "64453" });
    }
  } catch (e) {}

  var state = {
    balance: parseFloat(localStorage.getItem("orx_balance") || "0"),
    miningEnd: parseInt(localStorage.getItem("orx_mining_end") || "0", 10),
    lastTick: parseInt(localStorage.getItem("orx_last_tick") || "0", 10),
    boostCells: parseInt(localStorage.getItem("orx_boost_cells") || "0", 10),
    streakDay: parseInt(localStorage.getItem("orx_streak_day") || "1", 10),
    lastClaimDate: localStorage.getItem("orx_last_claim") || ""
  };

  function saveState() {
    localStorage.setItem("orx_balance", state.balance.toFixed(6));
    localStorage.setItem("orx_mining_end", String(state.miningEnd));
    localStorage.setItem("orx_last_tick", String(state.lastTick));
    localStorage.setItem("orx_boost_cells", String(state.boostCells));
    localStorage.setItem("orx_streak_day", String(state.streakDay));
    localStorage.setItem("orx_last_claim", state.lastClaimDate);
    if (window.syncUserToSupabase) {
      window.syncUserToSupabase(state);
    }
  }

  function getHourlyRate() {
    var bonusMult = 1 + (state.boostCells * 0.05);
    return BASE_RATE * bonusMult;
  }

  function formatTime(sec) {
    if (sec <= 0) return "08:00:00";
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = Math.floor(sec % 60);
    return [h, m, s].map(function (v) { return v < 10 ? "0" + v : String(v); }).join(":");
  }

  function renderCells() {
    var bar = document.getElementById("cellsBar");
    var cnt = document.getElementById("boostCount");
    var pct = document.getElementById("boostPct");
    if (cnt) cnt.textContent = state.boostCells + "/30";
    if (pct) pct.textContent = "+" + (state.boostCells * 5) + "%";
    if (!bar) return;
    bar.innerHTML = "";
    for (var i = 0; i < 30; i++) {
      var u = document.createElement("div");
      u.className = "cell-unit" + (i < state.boostCells ? " charged" : "");
      bar.appendChild(u);
    }
  }
  function renderStreak() {
    var grid = document.getElementById("streakGrid");
    var lbl = document.getElementById("streakLabel");
    if (lbl) lbl.textContent = "Day " + state.streakDay + " / 7";
    if (!grid) return;
    grid.innerHTML = "";
    for (var d = 1; d <= 7; d++) {
      var box = document.createElement("div");
      box.className = "streak-day" + (d <= state.streakDay ? " done" : "");
      box.textContent = "D" + d;
      grid.appendChild(box);
    }
  }

  function updateMiningUI() {
    var now = Date.now();
    var isMining = state.miningEnd > now;
    if (state.lastTick > 0 && state.miningEnd > 0) {
      var effectiveNow = Math.min(now, state.miningEnd);
      if (effectiveNow > state.lastTick) {
        var elapsedSec = (effectiveNow - state.lastTick) / 1000;
        state.balance += (getHourlyRate() / 3600) * elapsedSec;
        state.lastTick = effectiveNow;
        if (now >= state.miningEnd) {
          state.miningEnd = 0;
          state.lastTick = 0;
          window.showToast("Mining Session Completed! Tap Start Mining.");
        }
        saveState();
      }
    }

    var balEl = document.getElementById("balanceDisplay");
    var wBalEl = document.getElementById("walletBalance");
    var rateEl = document.getElementById("rateDisplay");
    var timerEl = document.getElementById("timerDisplay");
    var btnMine = document.getElementById("btnMine");
    var core = document.getElementById("gyroCore");
    var dot = document.getElementById("statusDot");
    var stTxt = document.getElementById("statusText");

    if (balEl) balEl.textContent = state.balance.toFixed(4);
    if (wBalEl) wBalEl.textContent = state.balance.toFixed(4);
    if (rateEl) rateEl.textContent = getHourlyRate().toFixed(4);

    if (isMining) {
      var rem = Math.max(0, Math.floor((state.miningEnd - now) / 1000));
      if (timerEl) timerEl.textContent = formatTime(rem);
      if (btnMine) { btnMine.textContent = "MINING ACTIVE"; btnMine.disabled = true; }
      if (core) core.classList.add("mining");
      if (dot) dot.classList.add("active");
      if (stTxt) stTxt.textContent = "ORX • ACTIVE";
    } else {
      if (timerEl) timerEl.textContent = "08:00:00";
      if (btnMine) { btnMine.textContent = "START MINING"; btnMine.disabled = false; }
      if (core) core.classList.remove("mining");
      if (dot) dot.classList.remove("active");
      if (stTxt) stTxt.textContent = "ORX • IDLE";
    }
  }
  function triggerAd(onReward) {
    if (AdController) {
      AdController.show().then(function () {
        onReward();
      }).catch(function () {
        window.showToast("Ad not ready yet. Try again shortly.");
      });
    } else {
      window.showToast("Sponsor clip completed!");
      onReward();
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderCells();
    renderStreak();
    updateMiningUI();
    setInterval(updateMiningUI, 1000);

    var btnMine = document.getElementById("btnMine");
    if (btnMine) {
      btnMine.addEventListener("click", function () {
        var now = Date.now();
        if (state.miningEnd > now) return;
        state.miningEnd = now + (SESSION_SEC * 1000);
        state.lastTick = now;
        saveState();
        updateMiningUI();
        window.hapticPulse("heavy");
        window.showToast("Quantum Mining Started (8 Hours)!");
      });
    }

    var btnOverdrive = document.getElementById("btnOverdrive");
    if (btnOverdrive) {
      btnOverdrive.addEventListener("click", function () {
        if (state.boostCells >= 30) {
          window.showToast("Maximum Quantum Overdrive (30/30) reached!");
          return;
        }
        triggerAd(function () {
          state.boostCells = Math.min(30, state.boostCells + 1);
          renderCells();
          saveState();
          updateMiningUI();
          window.ORX_AUDIO.playReward();
          window.showToast("Overdrive Charged +5%!");
        });
      });
    }
    var btnClaimDaily = document.getElementById("btnClaimDaily");
    if (btnClaimDaily) {
      btnClaimDaily.addEventListener("click", function () {
        var today = new Date().toISOString().slice(0, 10);
        if (state.lastClaimDate === today) {
          window.showToast("Today's signal already claimed!");
          return;
        }
        var reward = state.streakDay * 0.05;
        state.balance += reward;
        state.lastClaimDate = today;
        state.streakDay = state.streakDay >= 7 ? 1 : state.streakDay + 1;
        renderStreak();
        saveState();
        updateMiningUI();
        window.ORX_AUDIO.playReward();
        window.showToast("Claimed +" + reward.toFixed(2) + " $ORX!");
      });
    }

    var btnWatchAdTask = document.getElementById("btnWatchAdTask");
    if (btnWatchAdTask) {
      btnWatchAdTask.addEventListener("click", function () {
        triggerAd(function () {
          state.balance += 0.10;
          saveState();
          updateMiningUI();
          window.ORX_AUDIO.playReward();
          window.showToast("Daily Ad Reward: +0.10 $ORX!");
        });
      });
    }
  });
})();
