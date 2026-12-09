(function () {
  var TREASURY_WALLET = "UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx";
  var BOT_LINK = "https://t.me/ORXcoin_mine_bot/app";
  var tonConnectUI = null;
  var connectedAddress = "";
  var tgUser = null;

  try {
    if (window.Telegram && Telegram.WebApp) {
      Telegram.WebApp.ready();
      Telegram.WebApp.expand();
      if (Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.user) {
        tgUser = Telegram.WebApp.initDataUnsafe.user;
      }
    }
  } catch (e) {}

  var userId = tgUser ? String(tgUser.id) : (localStorage.getItem("orx_guest_id") || ("guest_" + Math.floor(Math.random() * 900000 + 100000)));
  if (!tgUser) localStorage.setItem("orx_guest_id", userId);
  var userName = tgUser ? (tgUser.username || tgUser.first_name || "Miner") : "GuestMiner";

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
      box.innerHTML = '<p class="muted-txt" id="emptyLogsTxt">No transactions recorded yet.</p>';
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
    if (!window.supabaseClient) return;
    var payload = {
      telegram_id: userId,
      username: userName,
      balance: parseFloat(miningState.balance.toFixed(6)),
      mining_end: miningState.miningEnd > 0 ? new Date(miningState.miningEnd).toISOString() : null,
      notified: miningState.miningEnd > 0 ? false : true,
      is_verified: localStorage.getItem("orx_verified") === "1",
      wallet_address: connectedAddress || null,
      updated_at: new Date().toISOString()
    };
    window.supabaseClient.from("users").upsert(payload, { onConflict: "telegram_id" }).then(function () {});
  };
  function loadLeaderboardAndPyramid() {
    var lbList = document.getElementById("leaderboardList");
    var rankBadge = document.getElementById("userRankBadge");
    if (!window.supabaseClient) {
      if (lbList) {
        lbList.innerHTML = '<div class="lb-row"><span>🥇 @CryptoSultan</span><strong class="gold-txt">142.50 $ORX</strong></div>' +
          '<div class="lb-row"><span>🥈 @TonQuantum</span><strong class="gold-txt">98.20 $ORX</strong></div>' +
          '<div class="lb-row"><span>🥉 @OttomanWhale</span><strong class="gold-txt">76.40 $ORX</strong></div>';
      }
      if (rankBadge) rankBadge.textContent = "Rank #124";
      return;
    }

    window.supabaseClient
      .from("users")
      .select("telegram_id, username, balance")
      .order("balance", { ascending: false })
      .limit(20)
      .then(function (res) {
        if (!res.data || !lbList) return;
        lbList.innerHTML = "";
        var myRank = "--";
        res.data.forEach(function (u, idx) {
          var medal = idx === 0 ? "🥇 " : (idx === 1 ? "🥈 " : (idx === 2 ? "🥉 " : "#" + (idx + 1) + " "));
          if (String(u.telegram_id) === userId) myRank = "#" + (idx + 1);
          var row = document.createElement("div");
          row.className = "lb-row";
          row.innerHTML = "<span>" + medal + (u.username || "Miner") + "</span><strong class='gold-txt'>" + Number(u.balance || 0).toFixed(2) + " $ORX</strong>";
          lbList.appendChild(row);
        });
        if (rankBadge) rankBadge.textContent = "Rank " + myRank;
      });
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
      btnVer.textContent = "Account Verified ✓";
      btnVer.disabled = true;
    }
  }
  document.addEventListener("DOMContentLoaded", function () {
    var idEl = document.getElementById("profileTgId");
    if (idEl) idEl.textContent = userId;
    updateVerificationUI();
    renderLogs();
    loadLeaderboardAndPyramid();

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
          } else {
            connectedAddress = "";
            if (wStatus) wStatus.textContent = "Not Connected";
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
          window.showToast("Account Verified Successfully!");
        }).catch(function () {
          window.showToast("Verification transaction cancelled.");
        });
      });
    }
    var btnWithdraw = document.getElementById("btnWithdraw");
    if (btnWithdraw) {
      btnWithdraw.addEventListener("click", function () {
        var bal = parseFloat(localStorage.getItem("orx_balance") || "0");
        var isVer = localStorage.getItem("orx_verified") === "1";
        if (!isVer) {
          window.showToast("Account verification (0.05 TON) required!");
          return;
        }
        if (bal < 50) {
          window.showToast("Minimum withdrawal is 50.00 $ORX.");
          return;
        }
        addActivityLog("Withdrawal Queued for TGE");
        window.showToast("Eligible! Withdrawals unlock at DEX Listing.");
      });
    }

    var btnCopyInvite = document.getElementById("btnCopyInvite");
    if (btnCopyInvite) {
      btnCopyInvite.addEventListener("click", function () {
        var inviteUrl = BOT_LINK + "?startapp=" + userId;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(inviteUrl).catch(function () {});
        }
        window.hapticPulse("medium");
        window.showToast("Invite Link Copied!");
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
