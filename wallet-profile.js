/* ================================================================
   ORXcoin ($ORX) - TON Vault, Pending Referrals & 3D Citizen Pass
   ================================================================ */
(function () {
  const TREASURY_WALLET = "UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx";
  const VERIFY_NANO_TON = "50000000"; // 0.05 TON
  let tonConnectUI = null;

  window.ORX_VAULT = {
    isVerified: localStorage.getItem("orx_is_verified") === "true",
    walletAddress: localStorage.getItem("orx_wallet_addr") || "",
    pendingRefBalance: parseFloat(localStorage.getItem("orx_pending_ref") || "0"),

    initTonConnect: function () {
      if (!window.TON_CONNECT_UI || !document.getElementById("ton-connect-btn")) return;
      tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
        manifestUrl: "https://orxcoin-app.vercel.app/tonconnect-manifest.json",
        buttonRootId: "ton-connect-btn"
      });

      tonConnectUI.onStatusChange(async (wallet) => {
        if (wallet && wallet.account && wallet.account.address) {
          const addr = wallet.account.address;
          if (window.ORX_SECURITY) {
            const check = await window.ORX_SECURITY.validateUniqueWallet(addr, window.currentUserId);
            if (!check.allowed) {
              alert(check.reason);
              await tonConnectUI.disconnect();
              return;
            }
          }
          this.walletAddress = addr;
          window.connectedWalletAddress = addr;
          localStorage.setItem("orx_wallet_addr", addr);
          this.syncUserRecord({ wallet_address: addr });
        } else {
          this.walletAddress = "";
          window.connectedWalletAddress = "";
          localStorage.removeItem("orx_wallet_addr");
        }
      });
    },

    syncUserRecord: async function (fields) {
      if (!window.supabaseClient || !window.currentUserId) return;
      await window.supabaseClient
        .from("users")
        .update(Object.assign({ updated_at: new Date().toISOString() }, fields))
        .eq("telegram_id", window.currentUserId);
    }
  };
  window.verifyCitizenTon = async function () {
    if (window.ORX_VAULT.isVerified) {
      alert("Your ORX Citizen Pass is already verified!");
      return;
    }
    if (!tonConnectUI || !window.ORX_VAULT.walletAddress) {
      alert("Please connect your TON wallet in the Wallet tab first.");
      if (typeof window.switchTab === "function") window.switchTab("wallet");
      return;
    }
    try {
      const tx = {
        validUntil: Math.floor(Date.now() / 1000) + 300,
        messages: [{ address: TREASURY_WALLET, amount: VERIFY_NANO_TON }]
      };
      await tonConnectUI.sendTransaction(tx);
      window.ORX_VAULT.isVerified = true;
      localStorage.setItem("orx_is_verified", "true");

      if (window.ORX_VAULT.pendingRefBalance > 0 && window.ORX_MINING) {
        window.ORX_MINING.balance += window.ORX_VAULT.pendingRefBalance;
        localStorage.setItem("orx_balance", window.ORX_MINING.balance.toFixed(6));
        window.ORX_VAULT.pendingRefBalance = 0;
        localStorage.setItem("orx_pending_ref", "0");
      }

      await window.ORX_VAULT.syncUserRecord({ is_verified: true });
      window.ORX_VAULT.refreshUI();
      alert("Verification Complete! Your Citizen Pass is active and pending referral rewards have been unlocked.");
    } catch (e) {
      alert("Transaction cancelled or failed.");
    }
  };

  window.requestWithdrawal = function () {
    if (!window.ORX_VAULT.isVerified) {
      alert("Withdrawals & token utility are locked. Complete Citizen Verification (0.05 TON) first.");
      if (typeof window.switchTab === "function") window.switchTab("profile");
      return;
    }
    const bal = window.ORX_MINING ? window.ORX_MINING.balance : 0;
    if (bal < 50) {
      alert("Minimum withdrawal is 50.00 $ORX. Keep mining!");
      return;
    }
    alert("Withdrawal queue opens upon Phase 3 Exchange Listing. Your verified balance is protected.");
  };
  window.shareReferralTelegram = function () {
    const uid = window.currentUserId || "ORX";
    const link = "https://t.me/ORXcoin_mine_bot/app?startapp=" + uid;
    const text = "Join ORXcoin ($ORX) Sovereign Mining on TON! Fixed 99M Cap — Epoch 1 Active:";
    if (window.Telegram && window.Telegram.WebApp) {
      window.Telegram.WebApp.openTelegramLink("https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent(text));
    } else {
      window.copyReferralLink();
    }
  };

  window.copyReferralLink = function () {
    const uid = window.currentUserId || "ORX";
    const link = "https://t.me/ORXcoin_mine_bot/app?startapp=" + uid;
    navigator.clipboard.writeText(link).then(() => alert("Referral link copied!"));
  };

  window.saveProfileNickname = async function () {
    const input = document.getElementById("nickname-input");
    if (!input || !input.value.trim()) return;
    const cleanName = input.value.trim();
    localStorage.setItem("orx_nickname", cleanName);
    const headerName = document.getElementById("header-username");
    const profName = document.getElementById("profile-display-name");
    if (headerName) headerName.textContent = cleanName;
    if (profName) profName.textContent = cleanName;
    await window.ORX_VAULT.syncUserRecord({ username: cleanName });
    alert("Sovereign alias updated!");
  };

  window.handleAvatarUpload = function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      localStorage.setItem("orx_custom_avatar", e.target.result);
      const hImg = document.getElementById("header-avatar");
      const pImg = document.getElementById("profile-avatar-img");
      if (hImg) hImg.src = e.target.result;
      if (pImg) pImg.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.ORX_VAULT.refreshUI = function () {
    const badge = document.getElementById("profile-badge-pill");
    const refStatus = document.getElementById("referral-lock-status");
    const pendEl = document.getElementById("pending-ref-balance");
    const wNotice = document.getElementById("wallet-verify-notice");
    const wBtn = document.getElementById("withdraw-btn");

    if (pendEl) pendEl.textContent = this.pendingRefBalance.toFixed(4);
    if (this.isVerified) {
      if (badge) { badge.textContent = "✓ Verified Citizen"; badge.style.background = "rgba(16,185,129,0.2)"; badge.style.color = "#34d399"; }
      if (refStatus) refStatus.textContent = "✓ Active Tier: Earning 10% T1 + 5% T2";
      if (wNotice) { wNotice.textContent = "✓ Verified Vault: Balance protected from burn."; wNotice.style.color = "#34d399"; }
      if (wBtn) { wBtn.style.background = "linear-gradient(135deg,#f6d365,#d4af37)"; wBtn.style.color = "#0b0f19"; }
    }
  };

  window.switchTab = function (tabName) {
    document.querySelectorAll(".tab-content").forEach(el => el.style.display = "none");
    const target = document.getElementById("tab-" + tabName);
    if (target) target.style.display = "block";
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.style.color = btn.getAttribute("onclick").includes(tabName) ? "#f6d365" : "#94a3b8";
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    window.ORX_VAULT.initTonConnect();
    window.ORX_VAULT.refreshUI();
  });
})();
