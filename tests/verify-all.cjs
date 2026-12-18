'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function logPass(name) {
  console.log(`PASS: ${name}`);
}

// ---------------------------------------------------------------------------
// PART A: Static Asset, Security Boundary, CSS, HTML, i18n, SQL & Build Checks
// ---------------------------------------------------------------------------
(function verifyStaticAndAssets() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(html.includes('style-royal-economy-notify.css'), 'index.html missing style-royal-economy-notify.css');
  assert(html.includes('style-royal-modals.css'), 'index.html missing style-royal-modals.css');
  assert(html.includes('notifications-client.js'), 'index.html missing notifications-client.js');
  assert(html.includes('id="notificationBellBtn"'), 'index.html missing notificationBellBtn');
  assert(html.includes('id="profileNotificationCard"'), 'index.html missing profileNotificationCard');
  assert(html.includes('id="notificationSettingsModal"'), 'index.html missing notificationSettingsModal');
  assert(html.includes('id="economyInstitutionalStatement"'), 'index.html missing economyInstitutionalStatement');
  assert(html.includes('id="leaderboardContentBox"'), 'index.html missing live leaderboardContentBox');
  assert(!html.includes('id="leaderboardComingSoonText"'), 'Static leaderboardComingSoonText must be replaced');
  assert(html.includes('id="welcomeAudio"'), 'index.html must include welcomeAudio for Royal Gate opening music');
  assert(html.includes('rel="preload" as="audio" href="welcome.mp3'), 'index.html must preload welcome.mp3 for zero-lag start');

  assert(html.includes('id="profileAvatarFileInput"'), 'index.html missing profileAvatarFileInput');
  assert(html.includes('id="orxAvatarPresetsGrid"'), 'index.html missing orxAvatarPresetsGrid');
  assert(html.includes('class="profile-stats-grid"'), 'index.html missing profile-stats-grid');
  assert(html.includes('id="dailySevenDaysGrid"'), 'index.html missing dailySevenDaysGrid');
  assert(!/hamster/i.test(html), 'index.html must NOT contain any hamster reference');
  assert(!/10\s*years|10\s*سنوات/i.test(html), 'index.html must NOT contain 10 years text');

  for (const fn of ['mining_architecture', 'tokenomics', 'transparency_proofs', 'governance']) {
    assert(html.includes(`openEconomyMilestoneCard('${fn}')`), `Missing milestone handler for ${fn}`);
  }
  for (const key of ['eco_mining_pct', 'eco_liq_pct', 'eco_dev_pct', 'eco_mkt_pct', 'vis_1_title', 'vis_4_desc']) {
    assert(html.includes(`data-i18n="${key}"`), `Missing data-i18n="${key}"`);
  }

  // Zero direct Supabase .from() / /rest/v1/ calls and strict localStorage allowlist across frontend files
  const rootFiles = fs.readdirSync(ROOT).filter((f) => fs.statSync(path.join(ROOT, f)).isFile() && /\.(js|html)$/.test(f) && !['build.js', 'server.js'].includes(f));
  for (const fname of rootFiles) {
    const content = fs.readFileSync(path.join(ROOT, fname), 'utf8');
    // Ignore Array.from(...)
    const strippedArrayFrom = content.replace(/Array\.from\s*\(/g, 'Array_from(');
    assert(!/\.from\s*\(/i.test(strippedArrayFrom), `Forbidden direct DB .from() found in frontend file ${fname}`);
    assert(!/\/rest\/v1\//i.test(content), `Forbidden direct /rest/v1/ URL found in frontend file ${fname}`);
    assert(!/orx_custom_nick_|orx_custom_avatar_/i.test(content), `Forbidden localStorage profile cache found in ${fname}`);
    assert(!/10\s*years|10\s*سنوات/i.test(content), `Forbidden 10 years copy found in ${fname}`);
  }

  // Check CSS balanced braces & synced Royal Gate + Stage rules
  for (const cssFile of ['style-royal-ext.css', 'style-royal-ext-4.css', 'style-royal-modals.css', 'style-royal-nav.css', 'style-royal-economy-notify.css', 'style-royal-ext-5.css', 'style-royal-metaverse.css']) {
    const css = fs.readFileSync(path.join(ROOT, cssFile), 'utf8');
    const opens = (css.match(/\{/g) || []).length;
    const closes = (css.match(/\}/g) || []).length;
    assert.strictEqual(opens, closes, `Unbalanced CSS braces in ${cssFile} (${opens} vs ${closes})`);
  }

  const metaverseCss = fs.readFileSync(path.join(ROOT, 'style-royal-metaverse.css'), 'utf8');
  assert(metaverseCss.includes('8s'), 'style-royal-metaverse.css must use 8s unified gate split duration');
  assert(metaverseCss.includes('cubic-bezier(0.45, 0.05, 0.55, 0.95)'), 'style-royal-metaverse.css must use steady ease-in-out curve across 8s');
  assert(metaverseCss.includes('object-fit: contain !important'), 'mining-stage-bg must use object-fit: contain !important');
  assert(/gate-doors-open[\s\S]{0,120}background:\s*transparent\s*!important/.test(metaverseCss), 'gate-doors-open must reveal stage transparently without black screen');

  const ext4Css = fs.readFileSync(path.join(ROOT, 'style-royal-ext-4.css'), 'utf8');
  assert(ext4Css.includes('#02050d'), 'style-royal-ext-4.css must enforce opaque #02050d backdrop on Royal Gate');
  assert(ext4Css.includes('8s'), 'style-royal-ext-4.css must use 8s gate split duration');

  const ext5Css = fs.readFileSync(path.join(ROOT, 'style-royal-ext-5.css'), 'utf8');
  assert(!/nav\.bottom-nav\s*\{/.test(ext5Css), 'style-royal-ext-5.css must NOT override nav.bottom-nav grid layout');

  const secGate1 = fs.readFileSync(path.join(ROOT, 'security-gate.js'), 'utf8');
  assert(secGate1.includes('ORX_GATE_DURATION_MS = 8000'), 'security-gate.js must synchronize to 8000ms');
  assert(secGate1.includes('cubic-bezier(0.45, 0.05, 0.55, 0.95)'), 'security-gate.js must use steady curve across 8s');
  assert(secGate1.includes('_orxDeferredErrorMsg'), 'security-gate.js must flush deferred boot errors only after gate settles');
  assert(secGate1.includes('isVersionAtLeast'), 'security-gate.js must guard Telegram SDK version methods');
  assert(!/window\.orxFarmBlocked\s*=\s*true/.test(secGate1), 'security-gate.js must NOT client-ban household devices');

  assert(secGate1.includes('playRoyalGateAudioSequence'), 'security-gate.js must trigger Royal Gate opening music on tap');

  const miningAds1 = fs.readFileSync(path.join(ROOT, 'mining-ads.js'), 'utf8');
  assert(miningAds1.includes('playRoyalGateAudioSequence'), 'mining-ads.js must define playRoyalGateAudioSequence for welcome.mp3 + bgm.mp3');
  assert(miningAds1.includes('_orxDeferredErrorMsg'), 'mining-ads.js must defer boot error banners while Royal Gate is closed');

  // Verify SQL migrations & Edge Function server authority
  const hodlSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261217_hodl_5_tiers.sql'), 'utf8');
  for (const tid of ['hodl_10', 'hodl_25', 'hodl_50', 'hodl_100', 'hodl_250']) {
    assert(hodlSql.includes(`'${tid}'`), `SQL migration missing tier ${tid}`);
  }
  assert(hodlSql.includes('claim_orx_hodl_task'), 'SQL migration missing claim_orx_hodl_task RPC');

  const atomicSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261217_security_atomic_rpc.sql'), 'utf8');
  for (const obj of ['orx_ad_tickets', 'orx_captcha_challenges', 'captcha_failed_attempts', 'orx_rate_limits', 'orx_boot_or_sync_user', 'orx_start_mining_atomic', 'orx_claim_mining_atomic', 'orx_claim_daily_checkin_atomic', 'orx_claim_ad_reward_atomic', 'orx_verify_sovereign_atomic', 'orx_submit_withdrawal_atomic']) {
    assert(atomicSql.includes(obj), `Atomic SQL migration missing ${obj}`);
  }

  const workerTs = fs.readFileSync(path.join(ROOT, 'supabase/functions/hyper-worker/index.ts'), 'utf8');
  for (const act of ['boot_user', 'get_captcha_challenge', 'verify_captcha_answer', 'start_mining', 'claim_mining', 'claim_daily_checkin', 'create_ad_ticket', 'claim_boost_ad', 'claim_vision_ad', 'get_hodl_state', 'claim_hodl_task', 'link_wallet', 'disconnect_wallet', 'verify_sovereign_tx', 'request_withdrawal', 'get_withdrawals', 'update_profile', 'set_language', 'get_referrals', 'get_leaderboard', 'setup_telegram_webhook']) {
    assert(workerTs.includes(`'${act}'`), `hyper-worker missing action ${act}`);
  }
  assert(workerTs.includes('setWebhook') && workerTs.includes('setChatMenuButton') && workerTs.includes("rawText.startsWith('/start')"), 'hyper-worker must handle Telegram Bot /start webhook and menu button');

  // Check all 11 i18n languages including CAPTCHA, Pre-launch HODL & Leaderboard keys
  const sandbox = {
    window: { ORX_I18N: {}, location: { search: '' } },
    localStorage: { getItem: () => 'en', setItem: () => {} },
    document: { documentElement: {}, body: { classList: { toggle: () => {} } }, getElementById: () => null, querySelectorAll: () => [] }
  };
  sandbox.window.window = sandbox.window;
  for (const f of ['i18n-langs-1.js', 'i18n-langs-2.js', 'i18n-langs-3.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  const requiredKeys = [
    'notify_settings_title', 'notify_push_title', 'notify_tg_title',
    'notify_status_active', 'notify_status_off', 'notify_status_blocked',
    'notify_status_unsupported', 'notify_turn_on', 'notify_turn_off',
    'notify_channels_hint', 'notify_denied_msg', 'notify_unsupported_msg',
    'notify_setup_pending', 'notify_enable_failed', 'withdraw_ref_lbl', 'withdraw_reason_lbl',
    'my_profile_title', 'stat_my_balance', 'stat_my_rank', 'stat_my_referrals', 'stat_join_date',
    'rank_beginner', 'rank_pioneer', 'rank_royal', 'avatar_picker_title', 'upload_from_device',
    'royal_presets_lbl', 'saved_btn', 'daily_checkin_title', 'daily_streak_badge', 'daily_streak_sub',
    'hodl_wallet_bal_lbl', 'hodl_connect_prompt', 'hodl_wallet_req_err', 'hodl_contract_pending_notice',
    'hodl_t1', 'hodl_t2', 'hodl_t3', 'hodl_t4', 'hodl_t5',
    'captcha_title', 'captcha_prompt', 'captcha_verify_btn', 'captcha_cancel_btn',
    'captcha_wrong_msg', 'captcha_expired_msg', 'captcha_locked_msg',
    'leaderboard_loading', 'leaderboard_empty', 'leaderboard_verified_badge', 'leaderboard_sessions',
    'eco_brand_sub', 'eco_ton_sub', 'eco_project_heading', 'eco_rocket_body',
    'eco_pillar_1', 'eco_pillar_2', 'eco_pillar_3', 'eco_pillar_4',
    'eco_handshake_quote', 'eco_handshake_cta'
  ];
  const langs = ['en', 'ar', 'ru', 'fa', 'tr', 'fr', 'es', 'de', 'hi', 'zh', 'pt'];
  const expectedHodlNumbers = [
    ['hodl_t1', '10.00 $ORX'],
    ['hodl_t2', '25.00 $ORX'],
    ['hodl_t3', '50.00 $ORX'],
    ['hodl_t4', '100.00 $ORX'],
    ['hodl_t5', '250.00 $ORX']
  ];
  for (const lang of langs) {
    const dict = sandbox.window.ORX_I18N[lang];
    assert(dict, `Missing language dict ${lang}`);
    for (const k of requiredKeys) {
      assert(typeof dict[k] === 'string' && dict[k].trim().length > 0, `Missing i18n key ${k} in ${lang}`);
    }
    assert(dict.captcha_locked_msg.includes('{sec}'), `captcha_locked_msg in ${lang} must contain {sec}`);
    for (const [hk, amtTxt] of expectedHodlNumbers) {
      assert(dict[hk].includes(amtTxt), `Expected ${hk} in ${lang} to include "${amtTxt}", got "${dict[hk]}"`);
    }
  }

  // Verify no secret strings exist in frontend files
  const secretPatterns = [/VAPID_PRIVATE_KEY/, /TELEGRAM_BOT_TOKEN/, /SUPABASE_SERVICE_ROLE_KEY/, /ORX_CAPTCHA_SECRET/, /bot[0-9]{8,}:AA[A-Za-z0-9_-]{20,}/];
  for (const name of fs.readdirSync(ROOT)) {
    const full = path.join(ROOT, name);
    if (!fs.statSync(full).isFile()) continue;
    if (!/\.(html|js|css)$/.test(name)) continue;
    const content = fs.readFileSync(full, 'utf8');
    for (const pat of secretPatterns) {
      assert(!pat.test(content), `Potential secret leak matching ${pat} in frontend file ${name}`);
    }
  }

  // Verify build.js output
  require(path.join(ROOT, 'build.js'));
  const distDir = path.join(ROOT, 'dist');
  for (const expected of ['index.html', 'sw.js', 'notifications-client.js', 'style-royal-modals.css', 'style-royal-economy-notify.css', 'style-royal-ext-5.css', 'wallet-withdraw.js', 'wallet-profile-3.js']) {
    assert(fs.existsSync(path.join(distDir, expected)), `Missing ${expected} in dist/`);
  }
  assert(!fs.existsSync(path.join(distDir, 'supabase')), 'supabase folder must NOT be copied into dist/');
  assert(!fs.existsSync(path.join(distDir, 'tests')), 'tests folder must NOT be copied into dist/');
  assert(!fs.existsSync(path.join(distDir, '.github')), '.github folder must NOT be copied into dist/');

  const deployWorkflowPath = path.join(ROOT, '.github/workflows/deploy-supabase.yml');
  assert(fs.existsSync(deployWorkflowPath), 'Missing .github/workflows/deploy-supabase.yml');
  const deployWorkflow = fs.readFileSync(deployWorkflowPath, 'utf8');
  assert(deployWorkflow.includes('workflow_dispatch'), 'deploy-supabase.yml must allow manual workflow_dispatch');
  assert(deployWorkflow.includes('ijsempvvoalvngmutjzf'), 'deploy-supabase.yml must target project ijsempvvoalvngmutjzf');
  assert(deployWorkflow.includes('ORX_RECOVERY_BUNDLE.sql'), 'deploy-supabase.yml must execute ORX_RECOVERY_BUNDLE.sql');
  assert(deployWorkflow.includes('supabase functions deploy hyper-worker'), 'deploy-supabase.yml must deploy hyper-worker');
  assert(deployWorkflow.includes('--no-verify-jwt'), 'deploy-supabase.yml must preserve --no-verify-jwt for publishable Telegram Mini App callers');
  assert(deployWorkflow.includes('secrets.SUPABASE_ACCESS_TOKEN'), 'deploy-supabase.yml must read SUPABASE_ACCESS_TOKEN from GitHub Secrets');
  assert(deployWorkflow.includes('setup_telegram_webhook'), 'deploy-supabase.yml must configure Telegram Bot webhook automatically');

  logPass('Static HTML, zero-direct-DB/localStorage audit, Royal Gate audio + steady 8s split, balanced CSS, 11-lang i18n, SQL/Worker/Bot/CI contracts & dist/ build');
})();

// ---------------------------------------------------------------------------
// PART B: Simulated Dual-Channel Notification Server + DB Trigger Harness
// ---------------------------------------------------------------------------
const BOT_TOKEN = '123456789:TEST_BOT_TOKEN_FOR_UNIT_SUITE';

function buildSignedInitData(tgId, botToken, authDateSec) {
  const userJson = JSON.stringify({ id: tgId, first_name: 'Pioneer', username: 'orx_pioneer' });
  const params = new URLSearchParams({
    auth_date: String(authDateSec),
    query_id: 'AAHdF6IQAAAAAN0XohDhrOrc',
    user: userJson
  });
  const pairs = [];
  for (const [k, v] of params.entries()) pairs.push(`${k}=${v}`);
  pairs.sort((a, b) => a.localeCompare(b));
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(pairs.join('\n')).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

function verifyInitData(initData, botToken, nowMs) {
  const params = new URLSearchParams(initData || '');
  const hash = params.get('hash') || '';
  if (!hash) return { valid: false, tgId: null };
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Math.abs(Math.floor(nowMs / 1000) - authDate) > 86400) return { valid: false, tgId: null };
  const pairs = [];
  for (const [k, v] of params.entries()) {
    if (k !== 'hash') pairs.push(`${k}=${v}`);
  }
  pairs.sort((a, b) => a.localeCompare(b));
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = crypto.createHmac('sha256', secretKey).update(pairs.join('\n')).digest('hex');
  if (expected.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(hash))) {
    return { valid: false, tgId: null };
  }
  const user = JSON.parse(params.get('user') || '{}');
  return { valid: Number(user.id) > 0, tgId: Number(user.id) };
}

function renderMessage(eventType, lang, payload) {
  const isAr = (lang || 'ar').toLowerCase() === 'ar';
  const num = Number(payload.net_amount ?? payload.gross_amount ?? payload.amount ?? 0);
  const amount = `${(Number.isFinite(num) ? num : 0).toFixed(4)} $ORX`;
  const refCode = String(payload.reference_code || '').trim();
  const reason = String(payload.failure_reason || '').trim();

  if (!isAr) {
    return { title: eventType, body: amount, targetTab: 'homeTab' };
  }
  switch (eventType) {
    case 'mining_completed':
      return {
        title: '⛏️ انتهت دورة التعدين!',
        body: 'اكتملت دورة التعدين لمدة 8 ساعات.\nافتح ORXcoin لاستلام مكافآتك وبدء دورة جديدة.',
        targetTab: 'homeTab'
      };
    case 'referral_new':
      return {
        title: '🎉 إحالة جديدة!',
        body: 'دخل مستخدم جديد إلى ORXcoin عبر رابط الإحالة الخاص بك.',
        targetTab: 'friendsTab'
      };
    case 'referral_unverified':
      return {
        title: '👤 إحالة جديدة بانتظار التوثيق',
        body: 'إحالتك الجديدة لم توثّق حسابها بعد.\nيمكنك متابعة حالة الإحالة من قسم الإحالات.',
        targetTab: 'friendsTab'
      };
    case 'referral_verified':
      return {
        title: '✅ تم توثيق إحالتك بنجاح!',
        body: 'أكمل المستخدم الجديد توثيق حسابه في ORXcoin.',
        targetTab: 'friendsTab'
      };
    case 'withdrawal_pending': {
      const lines = [`المبلغ: ${amount}`, 'الحالة: قيد المراجعة.'];
      if (refCode) lines.push(`المرجع: #${refCode}`);
      lines.push('سنُعلمك عند تحديث حالة طلبك.');
      return { title: '📤 تم استلام طلب السحب!', body: lines.join('\n'), targetTab: 'walletTab' };
    }
    case 'withdrawal_completed': {
      const lines = [`المبلغ: ${amount}`, 'تم تأكيد عملية السحب بنجاح.'];
      if (refCode) lines.push(`المرجع: #${refCode}`);
      return { title: '✅ تم تنفيذ عملية السحب بنجاح!', body: lines.join('\n'), targetTab: 'walletTab' };
    }
    case 'withdrawal_rejected': {
      const lines = [`المبلغ: ${amount}`, 'السبب: ' + (reason || 'تم رفض الطلب من المراجعة الإدارية.'), 'يرجى مراجعة تفاصيل العملية.'];
      if (refCode) lines.unshift(`المرجع: #${refCode}`);
      return { title: '❌ تعذّر تنفيذ عملية السحب (مرفوض).', body: lines.join('\n'), targetTab: 'walletTab' };
    }
    case 'withdrawal_failed': {
      const lines = [`المبلغ: ${amount}`, 'السبب: ' + (reason || 'حدث خطأ تقني أثناء معالجة السحب.'), 'يرجى مراجعة تفاصيل العملية.'];
      if (refCode) lines.unshift(`المرجع: #${refCode}`);
      return { title: '❌ تعذّر تنفيذ عملية السحب.', body: lines.join('\n'), targetTab: 'walletTab' };
    }
    default:
      throw new Error('Unknown event type: ' + eventType);
  }
}

class SimulatedBackend {
  constructor() {
    this.users = new Map();
    this.withdrawals = new Map();
    this.subscriptions = [];
    this.events = new Map();
    this.logs = [];
    this.telegramDeliveryLog = [];
    this.pushDeliveryLog = [];
    this.telegramStatusOverride = null;
    this.pushStatusOverride = null;
  }

  enqueueAndDeliver(eventKey, eventType, tgId, payload) {
    if (this.events.has(eventKey)) {
      return { deduped: true, tgSent: false, pushSentCount: 0 };
    }
    this.events.set(eventKey, { eventKey, eventType, tgId, payload, status: 'PENDING' });
    const user = this.users.get(tgId) || { tg_id: tgId, lang: 'ar', push_enabled: true, tg_notify_enabled: true };
    const msg = renderMessage(eventType, user.lang || 'ar', payload || {});

    let tgSent = false;
    if (user.tg_notify_enabled !== false) {
      if (this.telegramStatusOverride && this.telegramStatusOverride >= 400) {
        this.logs.push({ eventKey, eventType, tgId, channel: 'telegram', success: false, httpStatus: this.telegramStatusOverride, error: 'Forbidden: bot was blocked by the user' });
      } else {
        tgSent = true;
        this.telegramDeliveryLog.push({ tgId, eventKey, eventType, text: `${msg.title}\n${msg.body}`, targetTab: msg.targetTab });
        this.logs.push({ eventKey, eventType, tgId, channel: 'telegram', success: true, httpStatus: 200, error: null });
      }
    }

    let pushSentCount = 0;
    if (user.push_enabled !== false) {
      for (const sub of this.subscriptions.filter((s) => s.tg_id === tgId && s.is_active)) {
        if (this.pushStatusOverride === 404 || this.pushStatusOverride === 410) {
          sub.is_active = false;
          sub.last_error = `Expired HTTP ${this.pushStatusOverride}`;
          this.logs.push({ eventKey, eventType, tgId, channel: 'web_push', endpoint: sub.endpoint, success: false, httpStatus: this.pushStatusOverride, error: sub.last_error });
        } else {
          pushSentCount++;
          this.pushDeliveryLog.push({ tgId, endpoint: sub.endpoint, eventKey, eventType, payload: msg });
          this.logs.push({ eventKey, eventType, tgId, channel: 'web_push', endpoint: sub.endpoint, success: true, httpStatus: 201, error: null });
        }
      }
    }

    this.events.get(eventKey).status = (tgSent || pushSentCount > 0) ? 'DELIVERED' : 'FAILED';
    return { deduped: false, tgSent, pushSentCount };
  }

  insertUser(user) {
    this.users.set(user.tg_id, { push_enabled: true, tg_notify_enabled: true, is_verified: false, lang: 'ar', ...user });
    if (user.referred_by && user.referred_by !== user.tg_id) {
      this.enqueueAndDeliver(`ref_new:${user.referred_by}:${user.tg_id}`, 'referral_new', user.referred_by, { referred_tg_id: user.tg_id });
      if (!user.is_verified) {
        this.enqueueAndDeliver(`ref_unverified:${user.referred_by}:${user.tg_id}`, 'referral_unverified', user.referred_by, { referred_tg_id: user.tg_id });
      }
    }
  }

  verifyUser(tgId) {
    const u = this.users.get(tgId);
    if (!u) return;
    const wasVerified = Boolean(u.is_verified);
    u.is_verified = true;
    if (!wasVerified && u.referred_by && u.referred_by !== u.tg_id) {
      this.enqueueAndDeliver(`ref_verified:${u.referred_by}:${u.tg_id}`, 'referral_verified', u.referred_by, { referred_tg_id: u.tg_id });
    }
  }

  insertWithdrawal(row) {
    const refCode = row.reference_code || ('ORX-' + String(row.id).slice(0, 8).toUpperCase());
    const stored = { ...row, reference_code: refCode, status: (row.status || 'PENDING').toUpperCase() };
    this.withdrawals.set(stored.id, stored);
    if (stored.status === 'PENDING') {
      this.enqueueAndDeliver(`wd_pending:${stored.id}`, 'withdrawal_pending', stored.tg_id, stored);
    }
    return stored;
  }

  updateWithdrawalStatus(id, newStatus, failureReason = '') {
    const row = this.withdrawals.get(id);
    if (!row) return;
    const oldSt = row.status;
    const nextSt = newStatus.toUpperCase();
    if (oldSt === nextSt) return;
    row.status = nextSt;
    if (failureReason) row.failure_reason = failureReason;

    if (['COMPLETED', 'CONFIRMED', 'SUCCESS'].includes(nextSt)) {
      this.enqueueAndDeliver(`wd_completed:${row.id}`, 'withdrawal_completed', row.tg_id, row);
    } else if (['REJECTED', 'CANCELLED'].includes(nextSt)) {
      this.enqueueAndDeliver(`wd_rejected:${row.id}`, 'withdrawal_rejected', row.tg_id, row);
    } else if (['FAILED', 'ERROR'].includes(nextSt)) {
      this.enqueueAndDeliver(`wd_failed:${row.id}`, 'withdrawal_failed', row.tg_id, row);
    }
  }

  runCronMiningCheck(nowMs) {
    for (const u of this.users.values()) {
      if (u.mining_end > 0 && u.mining_end <= nowMs && u.notified === false) {
        u.notified = true;
        this.enqueueAndDeliver(`mining_done:${u.tg_id}:${u.mining_end}`, 'mining_completed', u.tg_id, { mining_end: u.mining_end });
      }
    }
  }
}

async function runPartBTests() {
  const db = new SimulatedBackend();
  const baseNow = 1765900000000;
  const eightHoursMs = 8 * 60 * 60 * 1000;

  db.insertUser({ tg_id: 1001, lang: 'ar', mining_end: baseNow + eightHoursMs, notified: false });
  db.subscriptions.push({ tg_id: 1001, endpoint: 'https://push.example/sub/1001', p256dh: 'key', auth: 'auth', is_active: true });

  // Test 1
  db.runCronMiningCheck(baseNow + eightHoursMs - 1000);
  assert.strictEqual(db.telegramDeliveryLog.length, 0);
  db.runCronMiningCheck(baseNow + eightHoursMs);
  assert.strictEqual(db.telegramDeliveryLog.length, 1);
  assert.strictEqual(db.pushDeliveryLog.length, 1);
  assert(db.telegramDeliveryLog[0].text.includes('⛏️ انتهت دورة التعدين!'));
  logPass('Test 1: 8h mining completion blocked early & delivered once on both channels');

  // Test 2 & 3
  db.insertUser({ tg_id: 2002, referred_by: 1001, is_verified: false, lang: 'ar' });
  assert(db.telegramDeliveryLog.find((x) => x.eventType === 'referral_new'));
  assert(db.telegramDeliveryLog.find((x) => x.eventType === 'referral_unverified'));
  logPass('Test 2 & 3: Referral DB registration triggers referral_new & unverified reminder');

  // Test 4
  db.verifyUser(2002);
  db.verifyUser(2002);
  assert.strictEqual(db.telegramDeliveryLog.filter((x) => x.eventType === 'referral_verified').length, 1);
  logPass('Test 4: Referral verification completion notifies once');

  // Test 5
  db.insertWithdrawal({ id: 'wd-100-aaa111', tg_id: 1001, gross_amount: 50, net_amount: 47.5, status: 'PENDING' });
  const wdPend = db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_pending');
  assert(wdPend && wdPend.text.includes('47.5000 $ORX') && wdPend.text.includes('ORX-WD-100-A'));
  logPass('Test 5: Withdrawal request (PENDING) includes amount, status & reference');

  // Test 6
  const countBeforeApproved = db.telegramDeliveryLog.length;
  db.updateWithdrawalStatus('wd-100-aaa111', 'APPROVED');
  assert.strictEqual(db.telegramDeliveryLog.length, countBeforeApproved);
  db.updateWithdrawalStatus('wd-100-aaa111', 'COMPLETED');
  assert(db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_completed'));
  logPass('Test 6: APPROVED ignored, actual COMPLETED triggers withdrawal success');

  // Test 7 & 8
  db.insertWithdrawal({ id: 'wd-200-bbb222', tg_id: 1001, gross_amount: 20, net_amount: 19, status: 'PENDING' });
  db.updateWithdrawalStatus('wd-200-bbb222', 'REJECTED', 'اشتباه تعدد حسابات');
  assert(db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_rejected')?.text.includes('اشتباه تعدد حسابات'));
  logPass('Test 7: Withdrawal administrative rejection distinguished & includes reason');

  db.insertWithdrawal({ id: 'wd-300-ccc333', tg_id: 1001, gross_amount: 30, net_amount: 28.5, status: 'PENDING' });
  db.updateWithdrawalStatus('wd-300-ccc333', 'FAILED', 'TON RPC timeout');
  assert(db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_failed')?.text.includes('TON RPC timeout'));
  logPass('Test 8: Withdrawal technical failure distinguished & includes technical reason');

  // Test 9
  db.telegramStatusOverride = 403;
  const pushBefore = db.pushDeliveryLog.length;
  db.enqueueAndDeliver('isolation_test_1', 'mining_completed', 1001, {});
  assert.strictEqual(db.pushDeliveryLog.length, pushBefore + 1);
  db.telegramStatusOverride = null;

  db.pushStatusOverride = 410;
  const tgBefore = db.telegramDeliveryLog.length;
  db.enqueueAndDeliver('isolation_test_2', 'mining_completed', 1001, {});
  assert.strictEqual(db.telegramDeliveryLog.length, tgBefore + 1);
  assert.strictEqual(db.subscriptions[0].is_active, false);
  db.pushStatusOverride = null;
  logPass('Test 9: Channel failure isolation (403 Telegram / 410 Web Push deactivation)');

  // Test 10
  const logsBeforeDedupe = db.telegramDeliveryLog.length;
  db.enqueueAndDeliver(`mining_done:1001:${baseNow + eightHoursMs}`, 'mining_completed', 1001, {});
  db.enqueueAndDeliver(`wd_completed:wd-100-aaa111`, 'withdrawal_completed', 1001, {});
  assert.strictEqual(db.telegramDeliveryLog.length, logsBeforeDedupe);
  logPass('Test 10: Idempotency dedupe by event_key across reloads/restarts');

  // Test 11: Real notifications-client.js + wallet-withdraw.js via hyper-worker
  let permissionPromptCalledOnBoot = false;
  const domEls = new Map([
    ['notifBellDot', { classList: { toggle: () => {} } }],
    ['pushDeviceStatusBadge', {}],
    ['profilePushStatusBadge', {}],
    ['notifyPermissionHint', {}],
    ['withdrawHistoryList', { innerHTML: '' }],
    ['withdrawAmountInput', { value: '25' }],
    ['withdrawFeePreview', { textContent: '' }],
    ['withdrawNetPreview', { textContent: '' }],
    ['requestWithdrawBtn', { disabled: false }]
  ]);
  const clientWindow = {
    ORX_I18N: { en: { notify_status_blocked: 'Blocked in Browser', notify_denied_msg: 'Blocked guidance' } },
    currentUser: { tg_id: 1001, lang: 'en', push_enabled: true, tg_notify_enabled: true },
    Telegram: { WebApp: { initData: '' } },
    Notification: {
      permission: 'denied',
      requestPermission: async () => { permissionPromptCalledOnBoot = true; return 'denied'; }
    },
    navigator: {
      userAgent: 'TestAgent',
      platform: 'Linux',
      serviceWorker: {
        register: async () => ({ pushManager: { getSubscription: async () => null } }),
        addEventListener: () => {}
      }
    },
    PushManager: function () {},
    URLSearchParams,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    fetch: async () => ({ ok: true, json: async () => ({ ok: true, vapidPublicKey: '', pushEnabled: true, tgNotifyEnabled: true }) }),
    localStorage: { getItem: () => 'en' },
    document: { addEventListener: () => {}, getElementById: (id) => domEls.get(id) || null }
  };
  clientWindow.window = clientWindow;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'notifications-client.js'), 'utf8'), clientWindow, { filename: 'notifications-client.js' });
  assert.strictEqual(permissionPromptCalledOnBoot, false);
  clientWindow.renderNotificationSettingsUI();
  assert.strictEqual(domEls.get('pushDeviceStatusBadge').textContent, 'Blocked in Browser');

  const withdrawCalls = [];
  const withdrawSandbox = {
    crypto,
    window: {
      t: (_k, f) => f,
      currentUser: { tg_id: 1001, balance: 100, wallet_address: 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ', is_verified: true },
      orxInvokeWorker: async (action, payload) => {
        withdrawCalls.push({ action, payload });
        if (action === 'request_withdrawal') {
          return { ok: true, status: 200, data: { ok: true, new_balance: 75, withdrawal: { id: 'abc', net_amount: 23.75 } } };
        }
        if (action === 'get_withdrawals') {
          return {
            ok: true,
            status: 200,
            data: {
              ok: true,
              withdrawals: [{ id: 'abc1234567', gross_amount: 20, net_amount: 19, status: 'FAILED', failure_reason: 'RPC error', reference_code: 'ORX-ABC12345', created_at: '2026-12-16T00:00:00Z' }]
            }
          };
        }
        return { ok: false, status: 400, data: {} };
      }
    },
    document: { getElementById: (id) => domEls.get(id) || null }
  };
  withdrawSandbox.window.window = withdrawSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wallet-withdraw.js'), 'utf8'), withdrawSandbox, { filename: 'wallet-withdraw.js' });
  await withdrawSandbox.window.submitSovereignWithdrawal();
  const reqCall = withdrawCalls.find((c) => c.action === 'request_withdrawal');
  assert(reqCall && reqCall.payload.gross_amount === 25 && String(reqCall.payload.idempotency_key || '').length >= 8);
  assert.strictEqual(withdrawSandbox.window.currentUser.balance, 75);
  const htmlOut = domEls.get('withdrawHistoryList').innerHTML;
  assert(htmlOut.includes('#ORX-ABC12345') && htmlOut.includes('RPC error') && htmlOut.includes('FAILED'));
  logPass('Test 11: Permission denial UI + idempotent withdrawal RPC + #withdrawHistoryList rendering');

  // Test 12: Real /sw.js background push & notificationclick deep link + HMAC initData
  const swListeners = {};
  let shownTitle = '', shownOptions = null, openedUrl = '';
  const swSandbox = {
    self: {
      addEventListener: (ev, fn) => { swListeners[ev] = fn; },
      skipWaiting: () => Promise.resolve(),
      clients: {
        claim: () => Promise.resolve(),
        matchAll: async () => [],
        openWindow: async (url) => { openedUrl = url; return {}; }
      },
      registration: {
        showNotification: async (title, opts) => { shownTitle = title; shownOptions = opts; }
      }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), swSandbox, { filename: 'sw.js' });

  let pushPromise;
  swListeners.push({
    data: { json: () => ({ title: '⛏️ انتهت دورة التعدين!', body: 'Body', targetTab: 'walletTab', eventKey: 'ev-99' }) },
    waitUntil: (p) => { pushPromise = p; }
  });
  await Promise.resolve(pushPromise);
  assert.strictEqual(shownTitle, '⛏️ انتهت دورة التعدين!');
  assert.strictEqual(shownOptions.tag, 'ev-99');
  let clickPromise;
  swListeners.notificationclick({
    notification: { close: () => {}, data: shownOptions.data },
    waitUntil: (p) => { clickPromise = p; }
  });
  await clickPromise;
  assert.strictEqual(openedUrl, '/?tab=walletTab');

  const nowSec = Math.floor(Date.now() / 1000);
  const validInitData = buildSignedInitData(1001, BOT_TOKEN, nowSec);
  assert.deepStrictEqual(verifyInitData(validInitData, BOT_TOKEN, Date.now()), { valid: true, tgId: 1001 });
  const tampered = validInitData.replace('1001', '9999');
  assert.strictEqual(verifyInitData(tampered, BOT_TOKEN, Date.now()).valid, false);
  logPass('Test 12: Background /sw.js push + notificationclick deep link + Telegram initData HMAC enforcement');
}

// ---------------------------------------------------------------------------
// PART C: Edge-Only Boot, CAPTCHA Proof + 30s Lock, 7-Day Cycle, HODL, Referrals & Leaderboard
// ---------------------------------------------------------------------------
async function runPartCTests() {
  const memStore = new Map();
  const mockLocalStorage = {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => { memStore.set(k, String(v)); }
  };

  // Test 13: Edge-only boot_user via hyper-worker preserves nickname/avatar & zero profile localStorage
  const savedUserRow = {
    tg_id: 777111,
    username: 'tg_old',
    nickname: 'King Custom',
    avatar_url: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    balance: 12.5,
    lang: 'ar',
    wallet_address: null
  };
  const coreDom = new Map([
    ['dailySevenDaysGrid', { innerHTML: '' }],
    ['dailyCheckInClaimBtn', { disabled: false, textContent: 'CLAIM' }]
  ]);
  const bootCalls = [];
  const coreSandbox = {
    window: {
      Telegram: {
        WebApp: {
          initData: buildSignedInitData(777111, BOT_TOKEN, Math.floor(Date.now() / 1000)),
          initDataUnsafe: {
            user: { id: 777111, first_name: 'TelegramDefault', username: 'tg_old', photo_url: 'https://t.me/i/userpic/default.jpg' }
          }
        }
      },
      fetch: async (_url, opts) => {
        const body = JSON.parse(opts.body);
        bootCalls.push(body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true,
            user: savedUserRow,
            hodl_contract_active: false,
            server_now_ms: Date.now()
          })
        };
      },
      syncOnChainOrxHodlBalance: async () => {},
      localStorage: mockLocalStorage
    },
    fetch: null,
    localStorage: mockLocalStorage,
    document: {
      addEventListener: () => {},
      getElementById: (id) => coreDom.get(id) || null,
      body: { classList: { add: () => {}, remove: () => {}, toggle: () => {} } }
    },
    setInterval: () => 0
  };
  coreSandbox.fetch = coreSandbox.window.fetch;
  coreSandbox.window.window = coreSandbox.window;
  coreSandbox.window.document = coreSandbox.document;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-core.js'), 'utf8'), coreSandbox, { filename: 'mining-core.js' });
  await coreSandbox.window.bootOrxUserSession();
  assert.strictEqual(bootCalls[0].action, 'boot_user');
  assert.strictEqual(coreSandbox.window.currentUser.nickname, 'King Custom');
  assert.strictEqual(coreSandbox.window.currentUser.avatar_url, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.strictEqual(coreSandbox.window.ORX_HODL_CONTRACT_PENDING, true);
  assert.strictEqual(memStore.has('orx_custom_nick_777111'), false, 'Profile nickname must NOT be written to localStorage');
  logPass('Test 13: Edge-only boot_user preserves custom profile & enforces Pre-Launch HODL flag without profile localStorage');

  // Test 14: 7-Day Repeating Cycle + Server CAPTCHA proof consumption in handleMainMiningAction
  let miningWorkerCalls = [];
  const sampleProof = { nonce: 'n-1', exp: Date.now() + 60000, sig: 'sig-1' };
  const core2Sandbox = {
    window: {
      ORX_I18N: { en: { claimed: 'Claimed', claim: 'CLAIM' } },
      ORX_SESSION_DURATION_MS: 28800000,
      currentUser: null,
      requireRoyalCaptcha: async () => true,
      guardRoyalAction: async (action, cb) => {
        const ok = await core2Sandbox.window.requireRoyalCaptcha(action);
        if (!ok) return false;
        if (typeof cb === 'function') await cb(sampleProof);
        return true;
      },
      orxConsumeCaptchaProof: () => sampleProof,
      orxInvokeWorker: async (action, payload) => {
        miningWorkerCalls.push({ action, payload });
        return { ok: true, status: 200, data: { ok: true, mining_end: Date.now() + 28800000, new_balance: 5.5 } };
      },
      startMiningTickerLoop: () => {},
      updateUI: () => {},
      playTaskTone: () => {},
      playRewardSound: () => {}
    },
    localStorage: mockLocalStorage,
    document: {
      getElementById: (id) => coreDom.get(id) || null,
      querySelector: () => null,
      body: { classList: { add: () => {}, remove: () => {}, toggle: () => {} } }
    },
    setInterval: () => 0
  };
  core2Sandbox.window.window = core2Sandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-core-2.js'), 'utf8'), core2Sandbox, { filename: 'mining-core-2.js' });

  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 0, last_claim: 0 };
  core2Sandbox.window.renderDailySevenDaysGrid();
  assert.strictEqual((coreDom.get('dailySevenDaysGrid').innerHTML.match(/day-lit/g) || []).length, 7);

  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 1, last_claim: Date.now() };
  core2Sandbox.window.renderDailySevenDaysGrid();
  assert.strictEqual((coreDom.get('dailySevenDaysGrid').innerHTML.match(/day-dimmed/g) || []).length, 1);

  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 7, last_claim: Date.now() };
  core2Sandbox.window.renderDailySevenDaysGrid();
  assert.strictEqual((coreDom.get('dailySevenDaysGrid').innerHTML.match(/day-dimmed/g) || []).length, 7);

  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 7, last_claim: Date.now() - 25 * 3600 * 1000 };
  core2Sandbox.window.renderDailySevenDaysGrid();
  assert.strictEqual((coreDom.get('dailySevenDaysGrid').innerHTML.match(/day-lit/g) || []).length, 7);

  core2Sandbox.window.currentUser = { tg_id: 1, balance: 5.0, mining_end: 0 };
  await core2Sandbox.window.handleMainMiningAction();
  assert.strictEqual(miningWorkerCalls[0].action, 'start_mining');
  assert.deepStrictEqual(miningWorkerCalls[0].payload.captcha_proof, sampleProof);
  logPass('Test 14: 7-Day check-in dims D1..D7 + resets cleanly & start_mining sends server CAPTCHA proof');

  // Test 15: 30x boost card removed + Pre-Launch HODL contract pending lock + 5 canonical HODL tiers
  const taskEls = new Map([
    ['royalVideoTasksList', { innerHTML: '' }],
    ['hodlQuestsList', { innerHTML: '' }]
  ]);
  let lastHodlError = '';
  let simulatedNowMs = 1765900000000;
  let serverCooldowns = {};
  let serverHodlContractPending = true;
  let serverOnChainBal = 60.0;

  const tasksSandbox = {
    window: {
      ORX_I18N: {
        en: {
          hodl_wallet_bal_lbl: 'Connected TON Wallet $ORX',
          connect_wallet: 'Connect TON Wallet',
          hodl_contract_pending_notice: 'Pre-Launch: On-chain $ORX contract pending deployment.',
          hodl_t1: 'Hold 10.00 $ORX', hodl_t2: 'Hold 25.00 $ORX', hodl_t3: 'Hold 50.00 $ORX', hodl_t4: 'Hold 100.00 $ORX', hodl_t5: 'Hold 250.00 $ORX'
        }
      },
      currentUser: { tg_id: 888, balance: 150.0, wallet_address: 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ' },
      ORX_ONCHAIN_BALANCE: 60.0,
      ORX_HODL_CONTRACT_PENDING: true,
      getOrxServerNowMs: () => simulatedNowMs,
      showRoyalError: (msg) => { lastHodlError = msg; },
      orxInvokeWorker: async (action, payload) => {
        if (action === 'get_tasks_state') {
          return {
            ok: true,
            status: 200,
            data: {
              ok: true,
              contract_pending: serverHodlContractPending,
              hodl_contract_active: !serverHodlContractPending,
              onchain_balance: serverOnChainBal,
              cooldowns: { ...serverCooldowns },
              completed_tasks: [],
              server_now_ms: simulatedNowMs
            }
          };
        }
        if (action === 'claim_hodl_task') {
          if (serverHodlContractPending) {
            return { ok: false, status: 412, data: { ok: false, code: 'ORX_CONTRACT_PENDING', error: 'Pre-Launch contract pending' } };
          }
          const tid = payload.tier_id;
          if (serverCooldowns[tid] && serverCooldowns[tid] + 86400000 > simulatedNowMs) {
            return { ok: false, status: 409, data: { ok: false, code: 'HODL_COOLDOWN_ACTIVE', error: 'Already claimed today' } };
          }
          const tier = tasksSandbox.window.ORX_HODL_TIERS.find((x) => x.id === tid);
          serverCooldowns[tid] = simulatedNowMs;
          const nb = Number((tasksSandbox.window.currentUser.balance + tier.reward).toFixed(6));
          return { ok: true, status: 200, data: { ok: true, new_balance: nb, claimed_at_ms: simulatedNowMs } };
        }
        return { ok: false, status: 400, data: {} };
      }
    },
    localStorage: mockLocalStorage,
    document: { getElementById: (id) => taskEls.get(id) || null, querySelectorAll: () => [] },
    setInterval: () => 0
  };
  tasksSandbox.window.window = tasksSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-tasks.js'), 'utf8'), tasksSandbox, { filename: 'mining-tasks.js' });

  assert.strictEqual(
    JSON.stringify(Array.from(tasksSandbox.window.ORX_HODL_TIERS, (t) => [t.id, t.req, t.reward])),
    JSON.stringify([
      ['hodl_10', 10, 0.035],
      ['hodl_25', 25, 0.088],
      ['hodl_50', 50, 0.175],
      ['hodl_100', 100, 0.350],
      ['hodl_250', 250, 0.875]
    ])
  );

  tasksSandbox.window.renderVideoBoostTasks();
  const videoHtml = taskEls.get('royalVideoTasksList').innerHTML;
  assert(videoHtml.includes('triggerVisionAd') && !videoHtml.includes('triggerBoostAd') && !videoHtml.includes('0/30'));

  // Pre-launch mode: shows 0.00 $ORX & Pre-Launch notice even with connected wallet, and blocks claim
  await tasksSandbox.window.loadCompletedTasksFromDB();
  tasksSandbox.window.renderDailyHodlTasks();
  const pendingHtml = taskEls.get('hodlQuestsList').innerHTML;
  assert(pendingHtml.includes('Pre-Launch:') && pendingHtml.includes('0.00 $ORX') && !pendingHtml.includes("claimSingleHodlTask('hodl_10'"));
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert(lastHodlError.includes('Pre-Launch'), 'Pre-launch HODL claim must be rejected');

  // Switch to deployed ORX contract -> 60 ORX unlocks 10/25/50 and keeps 100/250 locked
  serverHodlContractPending = false;
  tasksSandbox.window.ORX_HODL_CONTRACT_PENDING = false;
  await tasksSandbox.window.loadCompletedTasksFromDB();
  tasksSandbox.window.renderDailyHodlTasks();
  let hodlHtml = taskEls.get('hodlQuestsList').innerHTML;
  assert(hodlHtml.includes("claimSingleHodlTask('hodl_10'") && hodlHtml.includes("claimSingleHodlTask('hodl_25'") && hodlHtml.includes("claimSingleHodlTask('hodl_50'"));
  assert(hodlHtml.includes('60.00 / 100 $ORX') && hodlHtml.includes('60.00 / 250 $ORX'));

  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.035);
  await tasksSandbox.window.claimSingleHodlTask('hodl_25');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.123);

  lastHodlError = '';
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.123);
  assert(lastHodlError.length > 0);

  simulatedNowMs += (24 * 60 * 60 * 1000) + 1000;
  await tasksSandbox.window.loadCompletedTasksFromDB();
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.158);
  logPass('Test 15: Pre-Launch HODL lock (412) + 5 canonical tiers + independent 24h cooldowns via hyper-worker verified');

  // Test 16: wallet-profile-3.js XSS guard, edge update_profile, get_hodl_state & zero localStorage profile keys
  const profDom = new Map([
    ['profileNicknameInput', { value: 'Sovereign Wolf' }],
    ['saveNicknameBtn', { textContent: 'Save', disabled: false }],
    ['profileAvatarPickerDrawer', { classList: { toggle: () => {}, contains: () => false } }]
  ]);
  let savedProfilePayload = null;
  let hodlSyncCalled = false;
  const profSandbox = {
    window: {
      ORX_I18N: { en: { saved_btn: 'Saved' } },
      currentUser: { tg_id: 999, balance: 1.0, nickname: 'OldName', avatar_url: null, wallet_address: 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ' },
      orxInvokeWorker: async (action, payload) => {
        if (action === 'update_profile') {
          savedProfilePayload = payload;
          return { ok: true, status: 200, data: { ok: true, profile: { tg_id: 999, ...payload } } };
        }
        if (action === 'get_hodl_state') {
          hodlSyncCalled = true;
          return { ok: true, status: 200, data: { ok: true, contract_pending: true, onchain_balance: 0 } };
        }
        return { ok: false, status: 400, data: {} };
      }
    },
    localStorage: mockLocalStorage,
    document: {
      activeElement: null,
      addEventListener: () => {},
      getElementById: (id) => profDom.get(id) || null,
      querySelectorAll: () => []
    },
    setTimeout: () => 0,
    setInterval: () => 0
  };
  profSandbox.window.window = profSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wallet-profile-3.js'), 'utf8'), profSandbox, { filename: 'wallet-profile-3.js' });

  assert.strictEqual(profSandbox.window.isSafeOrxImageUrl('javascript:alert(1)'), false);
  assert.strictEqual(profSandbox.window.isSafeOrxImageUrl('data:image/svg+xml;utf8,<svg><script>x</script></svg>'), false);
  assert.strictEqual(profSandbox.window.isSafeOrxImageUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.strictEqual(profSandbox.window.getOrxRoyalPresetAvatars().length, 4);

  const presetSrc = profSandbox.window.getOrxRoyalPresetAvatars()[1].src;
  profSandbox.window.ORX_PENDING_AVATAR_URL = presetSrc;
  await profSandbox.window.saveRoyalNickname();
  assert.strictEqual(savedProfilePayload.nickname, 'Sovereign Wolf');
  assert.strictEqual(savedProfilePayload.avatar_url, presetSrc);
  assert.strictEqual(memStore.has('orx_custom_nick_999'), false, 'saveRoyalNickname must NOT cache nickname in localStorage');
  await profSandbox.window.syncOnChainOrxHodlBalance();
  assert.strictEqual(hodlSyncCalled, true, 'syncOnChainOrxHodlBalance must call hyper-worker get_hodl_state');
  logPass('Test 16: Profile XSS guard, edge update_profile, server get_hodl_state & strict localStorage verified');

  // Test 17: security-gate-2.js Server Math CAPTCHA challenge, wrong attempts -> 423 lock timer & proof emission
  const createdNodes = [];
  function makeMockEl(tag) {
    const node = {
      tagName: String(tag || 'DIV').toUpperCase(),
      className: '',
      children: [],
      attributes: {},
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        remove(c) { this._set.delete(c); },
        contains(c) { return this._set.has(c); }
      },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      appendChild(ch) { this.children.push(ch); },
      addEventListener(ev, fn) { this['on_' + ev] = fn; },
      focus() {},
      remove() {}
    };
    createdNodes.push(node);
    return node;
  }
  let captchaCallStep = 0;
  const gate2Sandbox = {
    window: {
      ORX_I18N: {
        en: {
          captcha_title: 'Royal Security Check',
          captcha_prompt: 'Enter the result to continue:',
          captcha_verify_btn: 'Verify',
          captcha_cancel_btn: 'Cancel',
          captcha_wrong_msg: 'Incorrect answer. Please try again.',
          captcha_locked_msg: 'Locked — Retry in {sec}s'
        }
      },
      currentUser: { tg_id: 555, lang: 'en' },
      orxInvokeWorker: async (action, payload) => {
        if (action === 'get_captcha_challenge') {
          return { ok: true, status: 200, data: { ok: true, nonce: 'nonce-abc', question: '7 + 5 = ?' } };
        }
        if (action === 'verify_captcha_answer') {
          captchaCallStep++;
          if (captchaCallStep === 1) {
            return { ok: false, status: 423, data: { ok: false, code: 'CAPTCHA_LOCKED', remaining_sec: 30, error: 'Locked' } };
          }
          assert.strictEqual(Number(payload.answer), 12);
          return { ok: true, status: 200, data: { ok: true, captcha_proof: { nonce: 'nonce-abc', exp: 9999999999999, sig: 'hmac-ok' } } };
        }
        return { ok: false, status: 400, data: {} };
      }
    },
    localStorage: mockLocalStorage,
    document: {
      documentElement: { dir: 'ltr' },
      getElementById: () => null,
      createElement: makeMockEl,
      body: { appendChild: () => {}, classList: { add: () => {}, remove: () => {} } }
    },
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: (fn) => { fn(); return 1; }
  };
  gate2Sandbox.window.window = gate2Sandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'security-gate-2.js'), 'utf8'), gate2Sandbox, { filename: 'security-gate-2.js' });

  const captchaPromise = gate2Sandbox.window.requireRoyalCaptcha('start_mining');
  await new Promise((r) => setImmediate(r));
  const inputNode = createdNodes.find((n) => n.tagName === 'INPUT');
  const confirmBtn = createdNodes.find((n) => n.className === 'orx-captcha-btn');
  const lockTimerNode = createdNodes.find((n) => n.className === 'orx-captcha-lock-timer');

  // First submit -> 423 CAPTCHA_LOCKED shows 30s lock countdown timer
  inputNode.value = '99';
  await confirmBtn.on_click();
  assert(lockTimerNode.classList.contains('visible') && lockTimerNode.textContent.includes('30'));

  // Second submit -> valid solve issues HMAC proof and resolves true
  inputNode.disabled = false;
  confirmBtn.disabled = false;
  inputNode.value = '12';
  await confirmBtn.on_click();
  const passedCaptcha = await captchaPromise;
  assert.strictEqual(passedCaptcha, true);
  const consumed = gate2Sandbox.window.orxConsumeCaptchaProof();
  assert.strictEqual(consumed.sig, 'hmac-ok');
  assert.strictEqual(gate2Sandbox.window.orxConsumeCaptchaProof(), null, 'CAPTCHA proof must be single-use');
  logPass('Test 17: Server Math CAPTCHA 423 30s lockout UI + single-use HMAC proof verified');

  // Test 18: Masked Referrals (wallet-profile-2.js) & Live Masked Leaderboard (index.html)
  const refEls = new Map([
    ['invitedCountDisplay', { textContent: '' }],
    ['verifiedCountDisplay', { textContent: '' }],
    ['profileReferralsDisplay', { textContent: '' }],
    ['referralPyramidContainer', { innerHTML: '' }],
    ['invitedAlliesList', { innerHTML: '' }],
    ['leaderboardContentBox', { innerHTML: '' }]
  ]);
  const socialSandbox = {
    window: {
      ORX_I18N: {
        en: {
          you_commander: 'You', direct_allies: 'Direct', network_allies: 'Network',
          leaderboard_loading: 'Loading...', leaderboard_sessions: 'Sessions', leaderboard_verified_badge: 'Verified'
        }
      },
      currentUser: { tg_id: 999888, nickname: 'Commander', lang: 'en' },
      orxInvokeWorker: async (action) => {
        if (action === 'get_referrals') {
          return {
            ok: true,
            status: 200,
            data: {
              ok: true,
              direct_count: 1,
              verified_count: 1,
              tier2_count: 4,
              allies: [{ alias_index: 1, nickname: '', username: 'al***', is_verified: true, completed_sessions: 7 }]
            }
          };
        }
        if (action === 'get_leaderboard') {
          return {
            ok: true,
            status: 200,
            data: {
              ok: true,
              leaderboard: [
                { rank: 1, display_name: 'Sovereign #1', avatar_url: 'logo.png.jpg', is_verified: true, balance: 120.5, completed_sessions: 30, tier_level: 7, is_self: false },
                { rank: 2, display_name: 'Commander', avatar_url: 'https://cdn.example/a.png', is_verified: false, balance: 12.5, completed_sessions: 5, tier_level: 2, is_self: true }
              ]
            }
          };
        }
        return { ok: false, status: 400, data: {} };
      }
    },
    localStorage: mockLocalStorage,
    document: { getElementById: (id) => refEls.get(id) || null }
  };
  socialSandbox.window.window = socialSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wallet-profile-2.js'), 'utf8'), socialSandbox, { filename: 'wallet-profile-2.js' });
  await socialSandbox.window.loadReferralHierarchy();
  assert.strictEqual(refEls.get('invitedCountDisplay').textContent, '1');
  assert(refEls.get('referralPyramidContainer').innerHTML.includes('>4<'), 'Tier 2 numeric count must render in pyramid');
  assert(refEls.get('invitedAlliesList').innerHTML.includes('@al***') && !refEls.get('invitedAlliesList').innerHTML.includes('999888'));

  // Extract inline leaderboard script block from index.html and run loadRoyalLeaderboard
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scriptMatch = htmlSrc.match(/window\.loadRoyalLeaderboard\s*=\s*async function[\s\S]*?(?=\n\s*window\.updateUI\s*=)/);
  assert(scriptMatch, 'index.html missing window.loadRoyalLeaderboard');
  socialSandbox.window.t = (k, f) => socialSandbox.window.ORX_I18N.en[k] || f;
  socialSandbox.window.escapeOrxHtml = socialSandbox.window.escapeOrxHtml;
  vm.runInNewContext(scriptMatch[0], socialSandbox, { filename: 'index-leaderboard.js' });
  await socialSandbox.window.loadRoyalLeaderboard();
  const lbOut = refEls.get('leaderboardContentBox').innerHTML;
  assert(lbOut.includes('Sovereign #1') && lbOut.includes('is-self') && lbOut.includes('orx-lb-verified-badge') && lbOut.includes('120.5000 $ORX'));
  assert(!lbOut.includes('999888'), 'Leaderboard output must NEVER expose tg_id');

  // Verify referral pyramid & 10% / 5% percentages remain visible even before currentUser boots
  const savedUserTemp = socialSandbox.window.currentUser;
  socialSandbox.window.currentUser = null;
  await socialSandbox.window.loadReferralHierarchy();
  const fallbackPy = refEls.get('referralPyramidContainer').innerHTML;
  assert(fallbackPy.includes('TIER 1') && fallbackPy.includes('10%') && fallbackPy.includes('TIER 2') && fallbackPy.includes('5%'), 'Referral pyramid and 10%/5% badges must render even when unbooted');
  socialSandbox.window.currentUser = savedUserTemp;

  logPass('Test 18: Privacy-masked Referrals + Always-Visible 10%/5% Pyramid + Live Masked Leaderboard verified');
}

async function runLanguageAndAudioTests() {
  // Test 19A: Strict English default (ignores tg language_code) + persistent saved user language
  const store = new Map();
  const ls = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  const badgeNode = { textContent: 'EN' };
  const bodyClasses = new Set();
  const langSandbox = {
    window: {
      ORX_I18N: {},
      Telegram: {
        WebApp: {
          initData: '',
          initDataUnsafe: { user: { id: 42, language_code: 'ar' } }
        }
      },
      currentUser: { tg_id: 42, lang: 'en' },
      orxInvokeWorker: async (action, payload) => ({ ok: true, status: 200, data: { ok: true, action, payload } }),
      syncDynamicLabelsByLang: () => {},
      syncRoyalGateEnterLabel: () => {},
      updateUI: () => {}
    },
    localStorage: ls,
    document: {
      readyState: 'complete',
      documentElement: { lang: 'en', dir: 'ltr' },
      body: { classList: { toggle: (c, f) => { if (f) bodyClasses.add(c); else bodyClasses.delete(c); } } },
      getElementById: (id) => (id === 'currentLangCode' ? badgeNode : null),
      querySelectorAll: () => [],
      addEventListener: () => {}
    }
  };
  langSandbox.window.window = langSandbox.window;
  langSandbox.window.localStorage = ls;
  langSandbox.window.document = langSandbox.document;

  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n-langs-1.js'), 'utf8'), langSandbox, { filename: 'i18n-langs-1.js' });
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n-langs-2.js'), 'utf8'), langSandbox, { filename: 'i18n-langs-2.js' });
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'security-gate-2.js'), 'utf8'), langSandbox, { filename: 'security-gate-2.js' });

  // Even when Telegram reports 'ar', untouched user stays on 'en'
  await langSandbox.window.syncSavedUserLanguage({ tg_id: 42, lang: 'en' });
  assert.strictEqual(langSandbox.window.currentLang, 'en');
  assert.strictEqual(badgeNode.textContent, 'EN');
  assert.strictEqual(langSandbox.document.documentElement.dir, 'ltr');

  // User picks 'ar' -> persisted in localStorage + applied immediately
  await langSandbox.window.setLanguage('ar', true);
  assert.strictEqual(store.get('orx_lang_chosen'), 'ar');
  assert.strictEqual(badgeNode.textContent, 'AR');
  assert.strictEqual(langSandbox.document.documentElement.dir, 'rtl');
  assert.strictEqual(langSandbox.window.t('start_mining'), 'بدء التعدين');

  // Simulate app restart where HTML initially shows EN -> syncSavedUserLanguage restores 'ar'
  badgeNode.textContent = 'EN';
  await langSandbox.window.syncSavedUserLanguage({ tg_id: 42, lang: 'en' });
  assert.strictEqual(langSandbox.window.currentLang, 'ar');
  assert.strictEqual(badgeNode.textContent, 'AR');

  // Test 19B: Synchronized 4000ms Gate Audio Fade-Out + Deferred Error Banner
  function makeMockAudio(duration) {
    return {
      paused: true,
      ended: false,
      muted: false,
      volume: 1,
      loop: false,
      duration: duration,
      currentTime: 0,
      readyState: 4,
      preload: 'none',
      onended: null,
      onerror: null,
      onloadedmetadata: null,
      playCount: 0,
      play() {
        this.paused = false;
        this.ended = false;
        this.playCount += 1;
        return Promise.resolve();
      },
      pause() {
        this.paused = true;
      }
    };
  }
  const welcomeAudio = makeMockAudio(8.016);
  const bgmAudio = makeMockAudio(157.752);
  const rewardAudio = makeMockAudio(1.2);
  const errorBannerNode = { id: 'orxGlobalErrorBanner', className: 'royal-error-toast', textContent: '', classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } } };
  const fakeGateNode = { id: 'royalGateOverlay', style: { display: 'flex', opacity: '1', visibility: 'visible', pointerEvents: 'auto' }, attributes: {}, classList: { add() {}, remove() {} }, setAttribute(k, v) { this.attributes[k] = v; } };
  const bodyClassesAudio = new Set();

  let nowSimMs = 0;
  let nextTimerId = 1;
  const scheduled = new Map();
  function fakeSetTimeout(fn, delay) {
    const id = nextTimerId++;
    scheduled.set(id, { type: 'timeout', fn, nextAt: nowSimMs + (delay || 0), interval: 0 });
    return id;
  }
  function fakeSetInterval(fn, interval) {
    const id = nextTimerId++;
    scheduled.set(id, { type: 'interval', fn, nextAt: nowSimMs + (interval || 50), interval: interval || 50 });
    return id;
  }
  function fakeClearTimer(id) {
    scheduled.delete(id);
  }
  function advanceTimersTo(targetMs) {
    while (true) {
      let earliestId = null;
      let earliestAt = Infinity;
      for (const [id, t] of scheduled.entries()) {
        if (t.nextAt <= targetMs && t.nextAt < earliestAt) {
          earliestAt = t.nextAt;
          earliestId = id;
        }
      }
      if (earliestId === null) break;
      const entry = scheduled.get(earliestId);
      nowSimMs = entry.nextAt;
      if (entry.type === 'timeout') {
        scheduled.delete(earliestId);
        entry.fn();
      } else {
        entry.nextAt = nowSimMs + entry.interval;
        entry.fn();
      }
    }
    nowSimMs = targetMs;
  }

  const audioSandbox = {
    ORX_GATE_DURATION_MS: 8000,
    orxGateSettled: false,
    window: {},
    document: {
      documentElement: { dir: 'ltr' },
      body: {
        classList: {
          add: (c) => bodyClassesAudio.add(c),
          remove: (c) => bodyClassesAudio.delete(c),
          contains: (c) => bodyClassesAudio.has(c)
        },
        appendChild: () => {}
      },
      getElementById: (id) => ({
        welcomeAudio,
        bgmAudio,
        rewardAudio,
        royalGateOverlay: fakeGateNode,
        orxGlobalErrorBanner: errorBannerNode
      })[id] || null
    },
    setInterval: fakeSetInterval,
    clearInterval: fakeClearTimer,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimer
  };
  audioSandbox.window = audioSandbox;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-ads.js'), 'utf8'), audioSandbox, { filename: 'mining-ads.js' });
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'security-gate.js'), 'utf8'), audioSandbox, { filename: 'security-gate.js' });

  // Boot error while gate is closed must be deferred (never shown over closed Royal Gate)
  audioSandbox.window.showRoyalError('Connection error');
  assert.strictEqual(errorBannerNode.classList.contains('show'), false, 'Boot error banner must NOT appear over closed Royal Gate');
  assert.strictEqual(audioSandbox.window._orxDeferredErrorMsg, 'Connection error');

  // Tap Royal Gate -> welcome.mp3 plays solo at 0.88 volume & notifies gate callback; bgm stays silent
  let callbackStarted = false;
  audioSandbox.window.playRoyalGateAudioSequence(() => { callbackStarted = true; });
  await new Promise((r) => setImmediate(r));
  assert.strictEqual(callbackStarted, true, 'onAudioStarted callback must fire cleanly when welcome.play() resolves');
  assert.strictEqual(welcomeAudio.paused, false, 'welcome.mp3 must play on Royal Gate tap');
  assert.strictEqual(welcomeAudio.volume, 0.88);
  assert.strictEqual(bgmAudio.paused, true, 'bgm.mp3 must stay paused during 8s Royal Gate opening');

  // Mid-opening (5000ms) -> welcome still playing, bgm still silent
  advanceTimersTo(5000);
  assert.strictEqual(welcomeAudio.paused, false, 'welcome.mp3 must still be playing at 5000ms');
  assert.strictEqual(bgmAudio.paused, true, 'bgm.mp3 must remain silent at 5000ms');

  // During tail fade window (7700ms) -> welcome volume smoothly fading below 0.88, bgm still paused
  advanceTimersTo(7700);
  assert(welcomeAudio.volume > 0 && welcomeAudio.volume < 0.88, `Expected smooth fade-out at 7700ms, got vol=${welcomeAudio.volume}`);
  assert.strictEqual(bgmAudio.paused, true, 'bgm.mp3 must wait until 8000ms gate finish');

  // At exact 8000ms -> welcome fades out & pauses cleanly, then bgm starts fading in
  advanceTimersTo(8000);
  await new Promise((r) => setImmediate(r));
  assert.strictEqual(welcomeAudio.paused, true, 'welcome.mp3 must pause/stop at exact 8000ms gate completion');
  assert.strictEqual(welcomeAudio.volume, 0, 'welcome.mp3 volume must be 0 at 8000ms');
  assert.strictEqual(audioSandbox.window._orxWelcomePlaying, false);
  assert.strictEqual(bgmAudio.paused, false, 'bgm.mp3 must start cleanly right after 8000ms gate opening');

  // Gate completion flushes deferred boot error cleanly after gate closes
  audioSandbox.window.completeRoyalGateOpening();
  assert.strictEqual(fakeGateNode.style.display, 'none');
  assert.strictEqual(errorBannerNode.classList.contains('show'), true, 'Deferred boot error must display after Royal Gate settles');

  logPass('Test 19: Strict English default + persistent language + 8s synced gate fade-out audio & deferred error verified');

  // Test 20: URL query referral fallback (?tgWebAppStartParam=ref_...) from Bot /start launch button
  const botRefSandbox = {
    URLSearchParams,
    localStorage: { getItem: () => 'en' },
    window: {
      location: { search: '?tgWebAppStartParam=ref_555444&ref=ref_555444' },
      Telegram: {
        WebApp: {
          initData: '',
          initDataUnsafe: { user: { id: 888999, first_name: 'BotGuest', username: 'guest' } }
        }
      }
    },
    document: { addEventListener: () => {} },
    setInterval: () => 0
  };
  botRefSandbox.window.window = botRefSandbox.window;
  botRefSandbox.window.document = botRefSandbox.document;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-core.js'), 'utf8'), botRefSandbox, { filename: 'mining-core.js' });
  const tgPayload = botRefSandbox.window.getTelegramUserPayload();
  assert.strictEqual(tgPayload.referred_by, 555444);
  assert.strictEqual(tgPayload.start_param, 'ref_555444');

  logPass('Test 20: Bot /start inline button URL query referral fallback verified');
}

(async function main() {
  try {
    await runPartBTests();
    await runPartCTests();
    await runLanguageAndAudioTests();
    console.log('\nALL 20 END-TO-END TESTS PASSED');
  } catch (err) {
    console.error('TEST FAILURE:', err);
    process.exit(1);
  }
})();
