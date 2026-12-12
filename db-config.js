// =================================================================
// ORXcoin ($ORX) - Core Configuration & Supabase Bridge (v4.4)
// =================================================================

window.APP_VERSION = 'v4.4';

window.ORX_CONFIG = {
  APP_VERSION: 'v4.4',
  LEADERBOARD_OPEN: false,
  BOT_USERNAME: 'ORXcoin_mine_bot',
  APP_LINK: 'https://t.me/ORXcoin_mine_bot/app',
  WEB_URL: 'https://orxcoin-app.vercel.app',

  SUPABASE_URL: 'https://ijsempvvoalvngmutjzf.supabase.co',
  SUPABASE_KEY: 'sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ',
  HYPER_WORKER_URL: 'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker',

  TREASURY_WALLET: 'UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx',
  SOVEREIGN_FEE_TON: '0.05',
  SOVEREIGN_FEE_NANO: '50000000',

  ADSGRAM_BLOCK_ID: '64453',

  TOTAL_SUPPLY: 99000000,
  MINING_CAP: 69300000,
  SESSION_SECONDS: 28800,
  SESSION_MS: 28800000,
  BASE_RATE_PER_HOUR: 0.01,
  BOOST_PERCENT_PER_AD: 0.015,
  MAX_DAILY_BOOSTS: 30,
  AD_REWARD_AMOUNT: 0.01,
  AD_REWARD_COOLDOWN_MS: 21600000,

  WITHDRAW_MIN: 10.0,
  WITHDRAW_MAX: 200.0,
  WITHDRAW_FEE_RATE: 0.05,

  HODL_TIERS: [
    { level: 1, minBalance: 10, taskReward: 0.005, speedBonus: 0.01 },
    { level: 2, minBalance: 25, taskReward: 0.012, speedBonus: 0.03 },
    { level: 3, minBalance: 50, taskReward: 0.025, speedBonus: 0.05 },
    { level: 4, minBalance: 100, taskReward: 0.050, speedBonus: 0.10 },
    { level: 5, minBalance: 250, taskReward: 0.120, speedBonus: 0.15 }
  ],

  DAILY_REWARDS: [0.005, 0.010, 0.015, 0.020, 0.030, 0.040, 0.050]
};

window.supabaseClient = null;

window.initOrxSupabase = function () {
  if (window.supabaseClient) return window.supabaseClient;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    window.supabaseClient = window.supabase.createClient(
      window.ORX_CONFIG.SUPABASE_URL,
      window.ORX_CONFIG.SUPABASE_KEY
    );
  }
  return window.supabaseClient;
};

window.initOrxSupabase();

window.normalizeTimestampMs = function (val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num < 100000000000 ? num * 1000 : num;
};

window.getHodlSpeedBonus = function (balance) {
  const bal = Number(balance || 0);
  let bonus = 0;
  for (const tier of window.ORX_CONFIG.HODL_TIERS) {
    if (bal >= tier.minBalance) {
      bonus = tier.speedBonus;
    }
  }
  return bonus;
};

window.generateDeviceHash = async function () {
  try {
    const raw = [
      navigator.userAgent || '',
      navigator.platform || '',
      screen.width + 'x' + screen.height,
      screen.colorDepth || '',
      Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      navigator.hardwareConcurrency || '',
      navigator.deviceMemory || ''
    ].join('|');

    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(raw)
      );
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    return 'fb_' + Math.abs(hash).toString(16);
  } catch (e) {
    return 'unknown_device';
  }
};
window.callHyperWorker = async function (payload) {
  try {
    const res = await fetch(window.ORX_CONFIG.HYPER_WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: window.ORX_CONFIG.SUPABASE_KEY,
        Authorization: 'Bearer ' + window.ORX_CONFIG.SUPABASE_KEY
      },
      body: JSON.stringify(payload || {})
    });
    return await res.json();
  } catch (err) {
    return { ok: false, error: String(err) };
  }
};

window.ORX_STATE = {
  user: null,
  tgUser: null,
  tgId: '',
  isGuest: false,
  isVerified: false,
  walletAddress: '',
  balance: 0,
  miningEnd: 0,
  notified: false,
  boostCount: 0,
  boostReset: 0,
  dailyStreak: 0,
  lastClaim: 0,
  adRewardReset: 0,
  hodlClaimReset: 0,
  completedSessions: 0,
  referredBy: '',
  invitedFriends: [],
  withdrawals: [],
  networkTotalMined: 0,
  deviceHash: '',
  ipHash: '',
  antiFarmBlocked: false,
  antiFarmReason: '',
  lang: localStorage.getItem('orx_lang_chosen') || 'en'
};

window.extractStartAppRef = function () {
  try {
    const tg = window.Telegram && window.Telegram.WebApp;
    const initRef = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
    const urlParams = new URLSearchParams(window.location.search);
    const queryRef = urlParams.get('tgWebAppStartParam') || urlParams.get('startapp') || urlParams.get('ref');
    const raw = String(initRef || queryRef || '').trim();
    const cleaned = raw.replace(/^ref_/i, '').replace(/[^0-9]/g, '');
    return cleaned || '';
  } catch (e) {
    return '';
  }
};

window.getDisplayName = function (userObj) {
  if (!userObj) return 'Miner';
  if (userObj.nickname && String(userObj.nickname).trim()) {
    return String(userObj.nickname).trim();
  }
  if (userObj.username && String(userObj.username).trim()) {
    return '@' + String(userObj.username).replace(/^@/, '').trim();
  }
  return 'Miner #' + String(userObj.tg_id || '');
};
