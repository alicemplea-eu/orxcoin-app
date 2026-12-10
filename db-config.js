const ORX_CONFIG = {
  APP_VERSION: 'v4.2',
  SUPABASE_URL: 'https://ijsempvvoalvngmutjzf.supabase.co',
  SUPABASE_KEY: 'sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ',
  EDGE_NOTIFY_URL: 'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker',
  TREASURY_WALLET: 'UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx',
  MANIFEST_URL: 'https://orxcoin-app.vercel.app/tonconnect-manifest.json',
  ADSGRAM_BLOCK_ID: '64453',
  BOT_USERNAME: 'ORXcoin_mine_bot',
  APP_URL: 'https://t.me/ORXcoin_mine_bot/app',
  TOTAL_SUPPLY: 99000000,
  MINING_POOL_CAP: 69300000,
  SESSION_SECONDS: 28800,
  MAX_DAILY_BOOSTS: 30,
  BOOST_PER_AD: 0.015,
  WATCH_AD_REWARD: 0.01,
  WATCH_AD_COOLDOWN: 21600,
  VERIFY_TON_NANO: '50000000'
};

let supabaseClient = null;
if (window.supabase && typeof window.supabase.createClient === 'function') {
  supabaseClient = window.supabase.createClient(
    ORX_CONFIG.SUPABASE_URL,
    ORX_CONFIG.SUPABASE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          apikey: ORX_CONFIG.SUPABASE_KEY,
          Authorization: 'Bearer ' + ORX_CONFIG.SUPABASE_KEY
        }
      }
    }
  );
}

const ORX_DB = {
  getTgUser() {
    const tg = window.Telegram && window.Telegram.WebApp;
    const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (u && u.id) {
      return {
        tg_id: String(u.id),
        username: u.username ? '@' + u.username : (u.first_name || 'Miner')
      };
    }
    return { tg_id: 'guest_preview', username: '@MinerPreview' };
  },

  async sendPushNotify(targetTgId, eventType, extraData) {
    if (!targetTgId || targetTgId === 'guest_preview') return;
    try {
      await fetch(ORX_CONFIG.EDGE_NOTIFY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: ORX_CONFIG.SUPABASE_KEY,
          Authorization: 'Bearer ' + ORX_CONFIG.SUPABASE_KEY
        },
        body: JSON.stringify(Object.assign({
          tg_id: String(targetTgId),
          event: eventType
        }, extraData || {}))
      });
    } catch (e) {}
  },

  async fetchOrCreateUser(refId) {
    const tgUser = this.getTgUser();
    const validRef = refId && refId !== tgUser.tg_id ? String(refId) : null;
    const fallbackUser = {
      tg_id: tgUser.tg_id,
      username: tgUser.username,
      nickname: tgUser.username.replace('@', ''),
      avatar_url: null,
      balance: 0,
      mining_end: 0,
      notified: false,
      is_verified: false,
      wallet_address: null,
      referred_by: validRef,
      boost_count: 0,
      boost_reset: 0,
      daily_streak: 0,
      last_claim: 0,
      ad_reward_reset: 0
    };
    if (!supabaseClient) return fallbackUser;
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('tg_id', tgUser.tg_id)
      .maybeSingle();

    if (!error && data) return Object.assign({}, fallbackUser, data);

    const inserted = await supabaseClient
      .from('users')
      .upsert([fallbackUser], { onConflict: 'tg_id' })
      .select()
      .maybeSingle();

    if (validRef) {
      this.sendPushNotify(validRef, 'new_referral', {
        referral_id: tgUser.tg_id,
        referral_name: tgUser.username
      });
    }

    return (inserted && inserted.data) ? inserted.data : fallbackUser;
  },

  async updateUser(tgId, fields) {
    const current = window.ORX_STATE && window.ORX_STATE.user ? window.ORX_STATE.user : {};
    const merged = Object.assign({}, current, fields, { tg_id: String(tgId) });
    if (!supabaseClient || !tgId) return { ok: false, data: merged };

    const { data, error } = await supabaseClient
      .from('users')
      .update(fields)
      .eq('tg_id', String(tgId))
      .select()
      .maybeSingle();

    if (error || !data) {
      const retry = await supabaseClient
        .from('users')
        .upsert([merged], { onConflict: 'tg_id' })
        .select()
        .maybeSingle();
      if (retry.error || !retry.data) {
        return { ok: false, data: current };
      }
      return { ok: true, data: retry.data };
    }

    return { ok: true, data: data };
  },

  async logAction(tgId, actionType, amount) {
    if (!supabaseClient || !tgId) return false;
    try {
      const { error } = await supabaseClient.from('user_logs').insert([{
        tg_id: String(tgId),
        action_type: actionType,
        amount: Number(amount || 0)
      }]);
      return !error;
    } catch (e) {
      return false;
    }
  },

  async getNetworkStats() {
    if (!supabaseClient) return { totalMiners: 1, totalMined: 0 };
    const { count } = await supabaseClient
      .from('users')
      .select('tg_id', { count: 'exact', head: true });
    const { data } = await supabaseClient
      .from('users')
      .select('balance');
    const totalMined = Array.isArray(data)
      ? data.reduce((sum, r) => sum + Number(r.balance || 0), 0)
      : 0;
    return { totalMiners: count || 1, totalMined: totalMined };
  },

  getBaseRateByMiners(totalMiners) {
    if (totalMiners >= 1000000) return 0.0005;
    if (totalMiners >= 500000) return 0.0010;
    if (totalMiners >= 100000) return 0.0025;
    return 0.0100;
  }
};

window.ORX_CONFIG = ORX_CONFIG;
window.supabaseClient = supabaseClient;
window.ORX_DB = ORX_DB;
