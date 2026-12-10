const TREASURY_WALLET = "UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx";
const BOT_REF_LINK = "https://t.me/ORXcoin_mine_bot/app?startapp=";
let tonConnectUI = null;
let connectedWallet = "";
let isAccountVerified = false;
let pendingRefRewards = 0;

function initTonWallet() {
  const btnContainer = document.getElementById("ton-connect-btn");
  if (!btnContainer || typeof TON_CONNECT_UI === "undefined") return;
  tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
    manifestUrl: "https://orxcoin-app.vercel.app/tonconnect-manifest.json",
    buttonRootId: "ton-connect-btn"
  });
  tonConnectUI.onStatusChange(async (wallet) => {
    if (wallet && wallet.account) {
      const addr = wallet.account.address;
      const allowed = await checkWalletExclusivity(addr);
      if (!allowed) {
        alert("This wallet is already linked to another ORXcoin account (One Wallet = One Account).");
        tonConnectUI.disconnect();
        return;
      }
      connectedWallet = addr;
      const shortEl = document.getElementById("id-wallet-short");
      if (shortEl) shortEl.textContent = addr.slice(0, 6) + "..." + addr.slice(-4);
      if (typeof syncUserToSupabase === "function") syncUserToSupabase();
    } else {
      connectedWallet = "";
      const shortEl = document.getElementById("id-wallet-short");
      if (shortEl) shortEl.textContent = "Not Connected";
    }
  });
}

async function checkWalletExclusivity(walletAddr) {
  if (typeof supabaseClient === "undefined") return true;
  const tgId = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user)
    ? window.Telegram.WebApp.initDataUnsafe.user.id : 0;
  const { data } = await supabaseClient.from("users").select("telegram_id").eq("wallet_address", walletAddr);
  if (data && data.length > 0 && Number(data[0].telegram_id) !== Number(tgId)) {
    return false;
  }
  return true;
}

async function verifyAccountTon() {
  if (!tonConnectUI || !connectedWallet) {
    alert("Please connect your TON wallet first.");
    return;
  }
  if (isAccountVerified) return;
  const tx = {
    validUntil: Math.floor(Date.now() / 1000) + 300,
    messages: [{ address: TREASURY_WALLET, amount: "50000000" }]
  };
  try {
    await tonConnectUI.sendTransaction(tx);
    isAccountVerified = true;
    if (pendingRefRewards > 0 && typeof userState !== "undefined") {
      userState.balance += pendingRefRewards;
      pendingRefRewards = 0;
      if (typeof saveLocalMiningState === "function") saveLocalMiningState();
      if (typeof updateMiningUI === "function") updateMiningUI();
    }
    updateVerificationUI();
    if (typeof playRewardSound === "function") playRewardSound();
    if (typeof syncUserToSupabase === "function") syncUserToSupabase();
  } catch (e) {
    alert("Transaction cancelled or failed.");
  }
}

function updateVerificationUI() {
  const star = document.getElementById("header-verified-badge");
  const statusEl = document.getElementById("id-verified-status");
  const verifyBtn = document.getElementById("btn-verify-ton");
  const pendingEl = document.getElementById("pending-ref-bal");
  if (star) star.classList.toggle("hidden", !isAccountVerified);
  if (statusEl) statusEl.textContent = isAccountVerified ? "VERIFIED ⭐" : "UNVERIFIED";
  if (verifyBtn && isAccountVerified) {
    verifyBtn.textContent = "VERIFIED ✓";
    verifyBtn.disabled = true;
  }
  if (pendingEl) pendingEl.textContent = pendingRefRewards.toFixed(4);
}

function getUserRefLink() {
  const tgId = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user)
    ? window.Telegram.WebApp.initDataUnsafe.user.id : "guest";
  return BOT_REF_LINK + tgId;
}

function copyInviteLink() {
  const link = getUserRefLink();
  navigator.clipboard.writeText(link).then(() => {
    alert("Referral link copied!");
  });
}

function shareInviteLink() {
  const link = getUserRefLink();
  const url = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent("Join ORXcoin ($ORX) Sovereign Mining!");
  if (window.Telegram && window.Telegram.WebApp) {
    window.Telegram.WebApp.openTelegramLink(url);
  } else {
    window.open(url, "_blank");
  }
}

async function loadLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  if (!listEl) return;
  listEl.innerHTML = "<p>Loading...</p>";
  if (typeof supabaseClient === "undefined") {
    listEl.innerHTML = "<p>Database offline.</p>";
    return;
  }
  const { data, error } = await supabaseClient
    .from("users")
    .select("username, balance, is_verified")
    .order("balance", { ascending: false })
    .limit(20);
  if (error || !data) {
    listEl.innerHTML = "<p>Unable to load leaderboard.</p>";
    return;
  }
  listEl.innerHTML = data.map((u, i) => {
    const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : "#" + (i + 1)));
    const badge = u.is_verified ? " ⭐" : "";
    const name = u.username || "Miner";
    const bal = Number(u.balance || 0).toFixed(4);
    return "<div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(212,175,55,0.2);'><span><b>" + medal + "</b> " + name + badge + "</span><b style='color:#ffd700;'>" + bal + " $ORX</b></div>";
  }).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  initTonWallet();
  updateVerificationUI();
});
