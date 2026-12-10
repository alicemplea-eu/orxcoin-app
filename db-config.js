const SUPABASE_URL = "https://" + "ijsempvvoalvngmutjzf" + ".supabase.co";
const SUPABASE_KEY = "sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ";
const COMMUNITY_MINING_CAP = 69300000;
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
let globalSupplyExhausted = false;

async function dbRequest(endpoint, method = "GET", body = null, extraHeaders = {}) {
  const headers = Object.assign({
    "apikey": SUPABASE_KEY,
    "Authorization": "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json",
    "Prefer": "return=representation"
  }, extraHeaders);
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  try {
    const res = await fetch(SUPABASE_URL + "/rest/v1/" + endpoint, options);
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function logUserAction(tgId, actionType, amount) {
  await dbRequest("user_logs", "POST", {
    tg_id: String(tgId),
    action_type: actionType,
    amount: amount
  });
}

function getTgUser() {
  return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe)
    ? window.Telegram.WebApp.initDataUnsafe.user : null;
}

async function checkGlobalSupplyAndMiners() {
  const allRows = await dbRequest("users?select=balance");
  if (!Array.isArray(allRows)) return;
  const totalUsers = allRows.length;
  let totalDistributed = 0;
  for (let i = 0; i < allRows.length; i++) {
    totalDistributed += Number(allRows[i].balance || 0);
  }
  if (typeof userState !== "undefined") {
    userState.activeMiners = Math.max(1, totalUsers);
  }
  if (totalDistributed >= COMMUNITY_MINING_CAP) {
    globalSupplyExhausted = true;
    const btnEl = document.getElementById("btn-mine-action");
    if (btnEl) {
      btnEl.textContent = "SUPPLY COMPLETED (69.3M)";
      btnEl.disabled = true;
    }
  }
  if (typeof updateMiningUI === "function") updateMiningUI();
}

async function loadServerUserState() {
  await checkGlobalSupplyAndMiners();
  const user = getTgUser();
  if (!user) return;
  const tgId = Number(user.id);
  const rows = await dbRequest("users?telegram_id=eq." + tgId + "&select=*");
  if (rows && rows.length > 0) {
    const u = rows[0];
    if (typeof userState !== "undefined") {
      userState.balance = Number(u.balance || 0);
      userState.miningEnd = globalSupplyExhausted ? 0 : (u.mining_end ? new Date(u.mining_end).getTime() : 0);
      if (typeof updateMiningUI === "function") updateMiningUI();
    }
    if (typeof isAccountVerified !== "undefined") {
      isAccountVerified = Boolean(u.is_verified);
      if (typeof updateVerificationUI === "function") updateVerificationUI();
    }
  } else {
    const startParam = window.Telegram.WebApp.initDataUnsafe.start_param || null;
    await dbRequest("users", "POST", {
      telegram_id: tgId,
      username: user.username ? "@" + user.username : (user.first_name || "Miner"),
      balance: 0,
      is_verified: false,
      notified: false,
      referred_by: startParam ? Number(startParam) : null
    });
  }
}

async function syncUserToSupabase(resetNotify = false) {
  if (globalSupplyExhausted) return;
  const user = getTgUser();
  if (!user || typeof userState === "undefined") return;
  const tgId = Number(user.id);
  const payload = {
    balance: Number(userState.balance.toFixed(6)),
    mining_end: userState.miningEnd > 0 ? new Date(userState.miningEnd).toISOString() : null,
    is_verified: typeof isAccountVerified !== "undefined" ? isAccountVerified : false,
    wallet_address: typeof connectedWallet !== "undefined" && connectedWallet ? connectedWallet : null,
    updated_at: new Date().toISOString()
  };
  if (resetNotify) payload.notified = false;
  await dbRequest("users?telegram_id=eq." + tgId, "PATCH", payload);
}

document.addEventListener("DOMContentLoaded", () => {
  loadServerUserState();
});
