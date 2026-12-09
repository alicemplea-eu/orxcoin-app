(function () {
  var TREASURY_WALLET = "UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx";
  var SB_URL = "https://ijsempvvoalvngmutjzf.supabase.co";
  var SB_KEY = "sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ";
  var WORKER_URL = SB_URL + "/functions/v1/hyper-worker";
  var tonConnectUI = null;
  var connectedAddress = "";
  var tgUser = null;
  var startParam = "";

  try {
    if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe) {
      tgUser = Telegram.WebApp.initDataUnsafe.user || null;
      startParam = String(Telegram.WebApp.initDataUnsafe.start_param || "").trim();
    }
  } catch (e) {}

  var userId = tgUser ? String(tgUser.id) : (localStorage.getItem("orx_guest_id") || ("guest_" + Math.floor(Math.random() * 900000 + 100000)));
  if (!tgUser) localStorage.setItem("orx_guest_id", userId);
  var defaultTgName = tgUser ? (tgUser.username ? "@" + tgUser.username : (tgUser.first_name || "Miner")) : "ORX Miner";
  var userName = localStorage.getItem("orx_custom_name") || defaultTgName;
  var defaultPhoto = (tgUser && tgUser.photo_url) ? tgUser.photo_url : "logo.png.jpg";
  var userPhoto = localStorage.getItem("orx_custom_avatar") || defaultPhoto;

  function getDb() {
    if (window.supabaseClient && window.supabaseClient.from) return window.supabaseClient;
    if (window.supabase && typeof window.supabase.createClient === "function") {
      window.supabaseClient = window.supabase.createClient(SB_URL, SB_KEY);
      return window.supabaseClient;
    }
    return null;
  }

  function notifyBotEvent(eventType, targetId, actorName) {
    if (!targetId || String(targetId).indexOf("guest_") === 0) return;
    fetch(WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SB_KEY,
        "Authorization": "Bearer " + SB_KEY
      },
      body: JSON.stringify({ event: eventType, target_id: String(targetId), actor: actorName || userName })
    }).catch(function () {});
  }
  function addActivityLog(text) {
    var logs = JSON.parse(localStorage.getItem("orx_logs") || "[]");
    logs.unshift({ time: new Date().toLocaleTimeString(), text: text });
    if (logs.length > 20) logs.pop();
    localStorage.setItem("orx_logs", JSON.stringify(logs));
    renderLogs();
  }

  function renderLogs() {
    var box = document.getElementById("logsContainer");
    if (!box) return;
    var logs = JSON.parse(localStorage.getItem("orx_logs") || "[]");
    if (logs.length === 0) {
      box.innerHTML = '<p class="muted-txt">No coin movements recorded yet.</p>';
      return;
    }
    box.innerHTML = "";
    logs.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "lb-row";
      row.innerHTML = "<span>" + item.text + "</span><small class='muted-txt'>" + item.time + "</small>";
      box.appendChild(row);
    });
  }

  window.syncUserToSupabase = function (miningState) {
    var db = getDb();
    if (!db || !db.from) return;
    var refBy = localStorage.getItem("orx_referred_by") || null;
    var isMiningActive = miningState && miningState.miningEnd > Date.now();
    var payload = {
      telegram_id: userId,
      username: userName,
      balance: parseFloat((miningState ? miningState.balance : 0).toFixed(6)),
      mining_end: isMiningActive ? new Date(miningState.miningEnd).toISOString() : null,
      notified: isMiningActive ? false : true,
      is_verified: localStorage.getItem("orx_verified") === "1",
      wallet_address: connectedAddress || null,
      referred_by: refBy,
      updated_at: new Date().toISOString()
    };
    db.from("users").upsert(payload, { onConflict: "telegram_id" }).then(function () {});
  };
  function hydrateCloudData() {
    var db = getDb();
    if (!db || !db.from) return;
    db.from("users").select("*").eq("telegram_id", userId).single().then(function (res) {
      if (res && res.data) {
        var cloudBal = parseFloat(res.data.balance || "0");
        if (window.ORX_STATE && cloudBal > window.ORX_STATE.balance) {
          window.ORX_STATE.balance = cloudBal;
          if (window.saveORXState) window.saveORXState();
          if (window.refreshMiningUI) window.refreshMiningUI();
        }
        if (res.data.is_verified) {
          localStorage.setItem("orx_verified", "1");
          updateVerificationUI();
        }
        if (res.data.referred_by && !localStorage.getItem("orx_referred_by")) {
          localStorage.setItem("orx_referred_by", String(res.data.referred_by));
        }
      } else {
        if (startParam && startParam !== userId && !localStorage.getItem("orx_referred_by")) {
          localStorage.setItem("orx_referred_by", startParam);
          notifyBotEvent("referral_join", startParam, userName);
          addActivityLog("Joined via Referral: " + startParam);
        }
        if (window.ORX_STATE && window.saveORXState) window.saveORXState();
      }
      loadRealNetworkAndLeaderboard();
    });
  }

  function loadRealNetworkAndLeaderboard() {
    var db = getDb();
    var lbList = document.getElementById("leaderboardList");
    var frList = document.getElementById("friendsList");
    var frSum = document.getElementById("friendsSummary");
    var t1El = document.getElementById("tier1Count");
    var t2El = document.getElementById("tier2Count");
    var crewEl = document.getElementById("miniCrewCount");
    if (!db || !db.from) return;

    db.from("users").select("telegram_id, username, is_verified, updated_at").eq("referred_by", userId).then(function (res) {
      var list = (res && res.data) ? res.data : [];
      var verCount = list.filter(function (f) { return f.is_verified; }).length;
      if (t1El) t1El.textContent = String(list.length);
      if (crewEl) crewEl.textContent = String(verCount);
      if (frSum) frSum.textContent = list.length + " Friends • " + verCount + " Verified";
      if (t2El && list.length > 0) {
        var t1Ids = list.map(function (f) { return String(f.telegram_id); });
        db.from("users").select("telegram_id").in("referred_by", t1Ids).then(function (r2) {
          t2El.textContent = String((r2 && r2.data) ? r2.data.length : 0);
        });
      }
      if (frList) {
        if (list.length === 0) {
          frList.innerHTML = '<div class="lb-row"><span>No invited friends yet. Share your link!</span></div>';
        } else {
          frList.innerHTML = "";
          list.forEach(function (f) {
            var r = document.createElement("div");
            r.className = "lb-row";
            var st = f.is_verified ? '<span class="badge-ver">✓ Verified</span>' : '<span class="muted-txt">Unverified</span>';
            r.innerHTML = "<span>" + (f.username || "Miner") + "</span>" + st;
            frList.appendChild(r);
          });
        }
      }
    });

    db.from("users").select("telegram_id, username, balance").order("balance", { ascending: false }).limit(20).then(function (res) {
      var rows = (res && res.data) ? res.data : [];
      if (!lbList) return;
      if (rows.length === 0) {
        lbList.innerHTML = '<div class="lb-row"><span>No miners ranked yet. Start mining!</span></div>';
        return;
      }
      lbList.innerHTML = "";
      rows.forEach(function (u, idx) {
        var medal = idx === 0 ? "🥇 " : (idx === 1 ? "🥈 " : (idx === 2 ? "🥉 " : "#" + (idx + 1) + " "));
        var row = document.createElement("div");
        row.className = "lb-row";
        row.innerHTML = "<span>" + medal + (u.username || "Miner") + "</span><strong class='gold-txt'>" + Number(u.balance || 0).toFixed(4) + " $ORX</strong>";
        lbList.appendChild(row);
      });
    });
  }
  function applyProfileIdentity() {
    var hudName = document.getElementById("hudName");
    var profName = document.getElementById("profileName");
    var idEl = document.getElementById("profileTgId");
    var hudAv = document.getElementById("hudAvatar");
    var profAv = document.getElementById("profileAvatar");
    var nameInput = document.getElementById("customNameInput");
    if (hudName) hudName.textContent = userName;
    if (profName) profName.textContent = userName;
    if (idEl) idEl.textContent = userId;
    if (nameInput && !nameInput.value) nameInput.value = userName;
    if (hudAv) { hudAv.src = userPhoto; hudAv.onerror = function () { hudAv.src = "logo.png.jpg"; }; }
    if (profAv) { profAv.src = userPhoto; profAv.onerror = function () { profAv.src = "logo.png.jpg"; }; }
  }

  function updateVerificationUI() {
    var isVer = localStorage.getItem("orx_verified") === "1";
    var stEl = document.getElementById("profileStatus");
    var btnVer = document.getElementById("btnVerify");
    if (stEl) {
      stEl.textContent = isVer ? "Verified ✓" : "Unverified";
      stEl.className = isVer ? "cyan-txt" : "warn-txt";
    }
    if (btnVer && isVer) {
      btnVer.textContent = "Verified ✓";
      btnVer.disabled = true;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyProfileIdentity();
    updateVerificationUI();
    renderLogs();
    hydrateCloudData();

    var btnSaveName = document.getElementById("btnSaveProfileName");
    var nameInput = document.getElementById("customNameInput");
    if (btnSaveName && nameInput) {
      btnSaveName.addEventListener("click", function () {
        var val = nameInput.value.trim();
        if (!val) {
          window.showToast("Please enter a valid name!");
          return;
        }
        userName = val;
        localStorage.setItem("orx_custom_name", userName);
        applyProfileIdentity();
        addActivityLog("Display Name Updated: " + userName);
        if (window.ORX_STATE && window.saveORXState) window.saveORXState();
        window.hapticPulse("medium");
        window.showToast("Profile name saved!");
      });
    }

    var avatarInput = document.getElementById("avatarFileInput");
    if (avatarInput) {
      avatarInput.addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var canvas = document.createElement("canvas");
            canvas.width = 160;
            canvas.height = 160;
            var ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, 160, 160);
            userPhoto = canvas.toDataURL("image/jpeg", 0.82);
            localStorage.setItem("orx_custom_avatar", userPhoto);
            applyProfileIdentity();
            addActivityLog("Profile Photo Updated");
            window.hapticPulse("medium");
            window.showToast("Profile photo updated!");
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }
    try {
      if (window.TON_CONNECT_UI) {
        tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
          manifestUrl: "https://orxcoin-app.vercel.app/tonconnect-manifest.json",
          buttonRootId: "ton-connect-btn"
        });
        tonConnectUI.onStatusChange(function (wallet) {
          var wStatus = document.getElementById("walletStatus");
          if (wallet && wallet.account) {
            connectedAddress = wallet.account.address;
            if (wStatus) wStatus.textContent = "Connected: " + connectedAddress.slice(0, 6) + "..." + connectedAddress.slice(-4);
            addActivityLog("TON Wallet Connected");
            if (window.ORX_STATE && window.saveORXState) window.saveORXState();
          } else {
            connectedAddress = "";
            if (wStatus) wStatus.textContent = "TON Wallet Not Connected";
          }
        });
      }
    } catch (e) {}

    var btnVerify = document.getElementById("btnVerify");
    if (btnVerify) {
      btnVerify.addEventListener("click", function () {
        if (!tonConnectUI || !connectedAddress) {
          window.showToast("Please connect your TON wallet first!");
          return;
        }
        var tx = {
          validUntil: Math.floor(Date.now() / 1000) + 300,
          messages: [{ address: TREASURY_WALLET, amount: "50000000" }]
        };
        tonConnectUI.sendTransaction(tx).then(function () {
          localStorage.setItem("orx_verified", "1");
          updateVerificationUI();
          window.ORX_AUDIO.playReward();
          addActivityLog("Account Verified (0.05 TON)");
          notifyBotEvent("account_verified", userId, userName);
          var refBy = localStorage.getItem("orx_referred_by");
          if (refBy) notifyBotEvent("referral_verified", refBy, userName);
          if (window.ORX_STATE && window.saveORXState) window.saveORXState();
          window.showToast("Account Verified Successfully!");
        }).catch(function () {
          window.showToast("Verification cancelled.");
        });
      });
    }

    var btnWithdraw = document.getElementById("btnWithdraw");
    if (btnWithdraw) {
      btnWithdraw.addEventListener("click", function () {
        var bal = window.ORX_STATE ? window.ORX_STATE.balance : 0;
        if (localStorage.getItem("orx_verified") !== "1") {
          window.showToast("Verification (0.05 TON) required!");
          return;
        }
        if (bal < 50) {
          window.showToast("Minimum withdrawal is 50.00 $ORX.");
          return;
        }
        addActivityLog("Withdrawal Queued for Listing");
        window.showToast("Eligible! Unlocks at Exchange Listing.");
      });
    }

    var btnToggleLogs = document.getElementById("btnToggleLogs");
    var logsContainer = document.getElementById("logsContainer");
    var logsArrow = document.getElementById("logsArrow");
    if (btnToggleLogs && logsContainer) {
      btnToggleLogs.addEventListener("click", function () {
        var isHidden = logsContainer.classList.toggle("hidden");
        if (logsArrow) logsArrow.textContent = isHidden ? "▼" : "▲";
      });
    }
  });
})();
