(function () {
  var BASE_RATE = 0.0125;
  var SESSION_SEC = 8 * 3600;
  var AdController = null;
  try {
    if (window.Adsgram) {
      AdController = window.Adsgram.init({ blockId: "64453" });
    }
  } catch (e) {}

  function recoverOldBalance() {
    var keys = ["orx_balance", "balance", "orx_bal", "total_balance"];
    var maxVal = 0;
    keys.forEach(function (k) {
      var v = parseFloat(localStorage.getItem(k) || "0");
      if (!isNaN(v) && v > maxVal) maxVal = v;
    });
    return maxVal;
  }

  var state = {
    balance: recoverOldBalance(),
    miningEnd: parseInt(localStorage.getItem("orx_mining_end") || "0", 10),
    lastTick: parseInt(localStorage.getItem("orx_last_tick") || "0", 10),
    boostCells: parseInt(localStorage.getItem("orx_boost_cells") || "0", 10),
    streakDay: parseInt(localStorage.getItem("orx_streak_day") || "1", 10),
    lastClaimDate: localStorage.getItem("orx_last_claim") || "",
    lastAdTaskTs: parseInt(localStorage.getItem("orx_last_ad_ts") || "0", 10)
  };

  window.ORX_STATE = state;

  function saveState() {
    localStorage.setItem("orx_balance", state.balance.toFixed(6));
    localStorage.setItem("orx_mining_end", String(state.miningEnd));
    localStorage.setItem("orx_last_tick", String(state.lastTick));
    localStorage.setItem("orx_boost_cells", String(state.boostCells));
    localStorage.setItem("orx_streak_day", String(state.streakDay));
    localStorage.setItem("orx_last_claim", state.lastClaimDate);
    localStorage.setItem("orx_last_ad_ts", String(state.lastAdTaskTs));
    if (window.syncUserToSupabase) {
      window.syncUserToSupabase(state);
    }
  }

  window.saveORXState = saveState;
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
    var rewards = ["+0.01", "+0.02", "+0.03", "+0.04", "+0.05", "+0.07", "🎁+0.15"];
    for (var d = 1; d <= 7; d++) {
      var box = document.createElement("div");
      box.className = "streak-day" + (d <= state.streakDay ? " done" : "");
      box.innerHTML = "<span>D" + d + "</span><strong>" + rewards[d - 1] + "</strong>";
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
    var topBal = document.getElementById("topBalance");
    var wBalEl = document.getElementById("walletBalance");
    var rateEl = document.getElementById("rateDisplay");
    var timerEl = document.getElementById("timerDisplay");
    var barFill = document.getElementById("sessionBarFill");
    var btnMine = document.getElementById("btnMine");
    var core = document.getElementById("gyroCore");
    var stTxt = document.getElementById("statusText");
    var stDot = document.getElementById("statusDot");

    if (balEl) balEl.textContent = state.balance.toFixed(4);
    if (topBal) topBal.textContent = state.balance.toFixed(4);
    if (wBalEl) wBalEl.textContent = state.balance.toFixed(4);
    if (rateEl) rateEl.textContent = getHourlyRate().toFixed(4);

    if (isMining) {
      var rem = Math.max(0, Math.floor((state.miningEnd - now) / 1000));
      var pctDone = Math.min(100, Math.max(0, ((SESSION_SEC - rem) / SESSION_SEC) * 100));
      if (timerEl) timerEl.textContent = formatTime(rem);
      if (barFill) barFill.style.width = pctDone + "%";
      if (btnMine) { btnMine.textContent = "MINING ACTIVE"; btnMine.disabled = true; }
      if (core) { core.classList.add("mining"); core.classList.add("mining-active"); }
      if (stTxt) stTxt.textContent = "ACTIVE";
      if (stDot) { stDot.classList.add("active"); stDot.classList.remove("idle"); }
    } else {
      if (timerEl) timerEl.textContent = "08:00:00";
      if (barFill) barFill.style.width = "0%";
      if (btnMine) { btnMine.textContent = "START MINING"; btnMine.disabled = false; }
      if (core) { core.classList.remove("mining"); core.classList.remove("mining-active"); }
      if (stTxt) stTxt.textContent = "IDLE";
      if (stDot) { stDot.classList.add("idle"); stDot.classList.remove("active"); }
    }
  }
  window.refreshMiningUI = updateMiningUI;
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
          window.showToast("Maximum Overdrive (30/30) reached!");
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
          window.showToast("Today's reward already collected!");
          return;
        }
        var dailyTable = [0.01, 0.02, 0.03, 0.04, 0.05, 0.07, 0.15];
        var reward = dailyTable[state.streakDay - 1] || 0.01;
        state.balance += reward;
        state.lastClaimDate = today;
        state.streakDay = state.streakDay >= 7 ? 1 : state.streakDay + 1;
        renderStreak();
        saveState();
        updateMiningUI();
        window.ORX_AUDIO.playReward();
        window.showToast("Collected +" + reward.toFixed(2) + " $ORX!");
      });
    }

    var btnWatchAdTask = document.getElementById("btnWatchAdTask");
    if (btnWatchAdTask) {
      btnWatchAdTask.addEventListener("click", function () {
        var cooldownMs = 6 * 3600 * 1000;
        var now = Date.now();
        if (now - state.lastAdTaskTs < cooldownMs) {
          var leftMin = Math.ceil((cooldownMs - (now - state.lastAdTaskTs)) / 60000);
          window.showToast("Next ad available in " + leftMin + " mins!");
          return;
        }
        triggerAd(function () {
          state.balance += 0.015;
          state.lastAdTaskTs = Date.now();
          saveState();
          updateMiningUI();
          window.ORX_AUDIO.playReward();
          window.showToast("Ad Reward: +0.015 $ORX!");
        });
      });
    }
  });
})();
