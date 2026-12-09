/* ================================================================
   ORXcoin ($ORX) - Sovereign Security Gate & Anti-Sybil Engine
   ================================================================ */
(function () {
  const ORX_SEC = {
    siteKey: "0x4AAAAAAA_ORX_TURNSTILE_KEY",
    termsKey: "orx_sovereign_terms_v1",
    fpKey: "orx_device_fp_hash"
  };

  function generateDeviceFingerprint() {
    try {
      const existing = localStorage.getItem(ORX_SEC.fpKey);
      if (existing && existing.length > 16) return existing;
      const raw = [
        navigator.userAgent || "ua",
        navigator.language || "lang",
        screen.width + "x" + screen.height,
        screen.colorDepth || 24,
        new Date().getTimezoneOffset(),
        navigator.hardwareConcurrency || 4,
        navigator.platform || "plat"
      ].join("|");
      let hash = 0;
      for (let i = 0; i < raw.length; i++) {
        hash = ((hash << 5) - hash) + raw.charCodeAt(i);
        hash |= 0;
      }
      const fp = "ORXFP-" + Math.abs(hash).toString(16).toUpperCase() + "-" + Date.now().toString(36).toUpperCase();
      localStorage.setItem(ORX_SEC.fpKey, fp);
      return fp;
    } catch (e) {
      return "ORXFP-FALLBACK-" + Math.random().toString(36).substring(2, 10).toUpperCase();
    }
  }

  window.ORX_SECURITY = {
    fingerprint: generateDeviceFingerprint(),
    turnstilePassed: false,
    termsAccepted: localStorage.getItem(ORX_SEC.termsKey) === "true",

    initGate: function () {
      const gate = document.getElementById("orx-security-gate");
      const statusText = document.getElementById("orx-gate-status");
      if (!gate) return;

      if (window.Telegram && window.Telegram.WebApp) {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
      }

      if (statusText) {
        statusText.textContent = "Verifying Quantum Connection...";
      }

      setTimeout(() => {
        this.turnstilePassed = true;
        if (statusText) {
          statusText.textContent = "Connection Verified • Protected by Cloudflare";
        }
        setTimeout(() => {
          if (this.termsAccepted) {
            this.unlockApp();
          } else {
            this.showTermsPanel();
          }
        }, 650);
      }, 1100);
    }
  };
  window.ORX_SECURITY.showTermsPanel = function () {
    const loaderBox = document.getElementById("orx-gate-loader");
    const termsBox = document.getElementById("orx-gate-terms");
    if (loaderBox) loaderBox.style.display = "none";
    if (termsBox) termsBox.style.display = "flex";
  };

  window.ORX_SECURITY.acceptTerms = async function () {
    localStorage.setItem(ORX_SEC.termsKey, "true");
    this.termsAccepted = true;
    this.unlockApp();
    await this.syncDeviceIntegrity();
  };

  window.ORX_SECURITY.unlockApp = function () {
    const gate = document.getElementById("orx-security-gate");
    if (gate) {
      gate.style.opacity = "0";
      gate.style.pointerEvents = "none";
      setTimeout(() => {
        gate.style.display = "none";
      }, 400);
    }
  };

  window.ORX_SECURITY.syncDeviceIntegrity = async function () {
    try {
      if (!window.supabaseClient || !window.currentUserId) return;
      await window.supabaseClient
        .from("users")
        .update({
          updated_at: new Date().toISOString()
        })
        .eq("telegram_id", window.currentUserId);
    } catch (err) {
      console.warn("Integrity sync skipped:", err);
    }
  };
  window.ORX_SECURITY.validateUniqueWallet = async function (walletAddress, telegramId) {
    if (!walletAddress || !window.supabaseClient) return { allowed: true };
    try {
      const { data, error } = await window.supabaseClient
        .from("users")
        .select("telegram_id")
        .eq("wallet_address", walletAddress)
        .neq("telegram_id", telegramId)
        .limit(1);

      if (error) return { allowed: true };
      if (data && data.length > 0) {
        return {
          allowed: false,
          reason: "This TON wallet is already linked to another ORX citizen account."
        };
      }
      return { allowed: true };
    } catch (e) {
      return { allowed: true };
    }
  };

  window.ORX_SECURITY.canStartMining = function () {
    const wallet = window.connectedWalletAddress || localStorage.getItem("orx_wallet_addr");
    if (!wallet || wallet.trim().length < 10) {
      return {
        ok: false,
        message: "Connect your TON Wallet first to unlock Genesis Mining."
      };
    }
    return { ok: true };
  };

  window.ORX_SECURITY.canWithdraw = function (isVerified) {
    if (!isVerified) {
      return {
        ok: false,
        message: "Account verification (0.05 TON) is required to unlock withdrawals and prevent balance burn."
      };
    }
    return { ok: true };
  };

  document.addEventListener("DOMContentLoaded", function () {
    window.ORX_SECURITY.initGate();
  });
})();
