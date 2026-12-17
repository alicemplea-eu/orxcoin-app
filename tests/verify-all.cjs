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
// PART A: Static Asset, CSS, HTML, i18n, Build & Secret Leak Checks
// ---------------------------------------------------------------------------
(function verifyStaticAndAssets() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(html.includes('style-royal-economy-notify.css'), 'index.html missing style-royal-economy-notify.css');
  assert(html.includes('notifications-client.js'), 'index.html missing notifications-client.js');
  assert(html.includes('id="notificationBellBtn"'), 'index.html missing notificationBellBtn');
  assert(html.includes('id="profileNotificationCard"'), 'index.html missing profileNotificationCard');
  assert(html.includes('id="notificationSettingsModal"'), 'index.html missing notificationSettingsModal');
  assert(html.includes('id="economyInstitutionalStatement"'), 'index.html missing economyInstitutionalStatement');

  assert(html.includes('id="profileAvatarFileInput"'), 'index.html missing profileAvatarFileInput');
  assert(html.includes('id="orxAvatarPresetsGrid"'), 'index.html missing orxAvatarPresetsGrid');
  assert(html.includes('class="profile-stats-grid"'), 'index.html missing profile-stats-grid');
  assert(html.includes('id="dailySevenDaysGrid"'), 'index.html missing dailySevenDaysGrid');
  assert(!/hamster/i.test(html), 'index.html must NOT contain any hamster reference');

  for (const fn of ['mining_architecture', 'tokenomics', 'transparency_proofs', 'governance']) {
    assert(html.includes(`openEconomyMilestoneCard('${fn}')`), `Missing milestone handler for ${fn}`);
  }
  for (const key of ['eco_mining_pct', 'eco_liq_pct', 'eco_dev_pct', 'eco_mkt_pct', 'vis_1_title', 'vis_4_desc']) {
    assert(html.includes(`data-i18n="${key}"`), `Missing data-i18n="${key}"`);
  }

  // Check CSS balanced braces across main royal stylesheets
  for (const cssFile of ['style-royal-nav.css', 'style-royal-economy-notify.css', 'style-royal-ext-5.css', 'style-royal-metaverse.css']) {
    const css = fs.readFileSync(path.join(ROOT, cssFile), 'utf8');
    const opens = (css.match(/\{/g) || []).length;
    const closes = (css.match(/\}/g) || []).length;
    assert.strictEqual(opens, closes, `Unbalanced CSS braces in ${cssFile} (${opens} vs ${closes})`);
  }

  // Verify bottom nav grid conflict was removed from style-royal-ext-5.css
  const ext5Css = fs.readFileSync(path.join(ROOT, 'style-royal-ext-5.css'), 'utf8');
  assert(!/nav\.bottom-nav\s*\{/.test(ext5Css), 'style-royal-ext-5.css must NOT override nav.bottom-nav grid layout');

  // Verify SQL migration & Edge Function define the 5 canonical HODL tiers and server RPC
  const hodlSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261217_hodl_5_tiers.sql'), 'utf8');
  for (const tid of ['hodl_10', 'hodl_25', 'hodl_50', 'hodl_100', 'hodl_250']) {
    assert(hodlSql.includes(`'${tid}'`), `SQL migration missing tier ${tid}`);
  }
  assert(hodlSql.includes('claim_orx_hodl_task'), 'SQL migration missing claim_orx_hodl_task RPC');

  const workerTs = fs.readFileSync(path.join(ROOT, 'supabase/functions/hyper-worker/index.ts'), 'utf8');
  assert(workerTs.includes('claim_hodl_task') && workerTs.includes('get_hodl_state') && workerTs.includes('fetchOnChainOrxBalance'), 'hyper-worker missing server-side HODL verification actions');

  // Check all 11 i18n languages for notification + profile/tasks/economy keys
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
    'hodl_wallet_bal_lbl', 'hodl_connect_prompt', 'hodl_wallet_req_err',
    'hodl_t1', 'hodl_t2', 'hodl_t3', 'hodl_t4', 'hodl_t5',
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
    for (const [hk, amtTxt] of expectedHodlNumbers) {
      assert(dict[hk].includes(amtTxt), `Expected ${hk} in ${lang} to include "${amtTxt}", got "${dict[hk]}"`);
    }
  }

  // Verify no secret strings exist in frontend files or dist/
  const secretPatterns = [/VAPID_PRIVATE_KEY/, /TELEGRAM_BOT_TOKEN/, /SUPABASE_SERVICE_ROLE_KEY/, /bot[0-9]{8,}:AA[A-Za-z0-9_-]{20,}/];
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
  for (const expected of ['index.html', 'sw.js', 'notifications-client.js', 'style-royal-economy-notify.css', 'style-royal-ext-5.css', 'wallet-withdraw.js', 'wallet-profile-3.js']) {
    assert(fs.existsSync(path.join(distDir, expected)), `Missing ${expected} in dist/`);
  }
  assert(!fs.existsSync(path.join(distDir, 'supabase')), 'supabase folder must NOT be copied into dist/');
  assert(!fs.existsSync(path.join(distDir, 'tests')), 'tests folder must NOT be copied into dist/');

  logPass('Static HTML, Economy/Profile/Tasks UI, balanced CSS, 11-language i18n, secret scan & dist/ build');
})();

// ---------------------------------------------------------------------------
// PART B: Simulated Dual-Channel Notification Server + DB Trigger Harness
// Mirrors logic of supabase/migrations/20261216_notifications_system.sql
// and supabase/functions/hyper-worker/index.ts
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
    this.telegramStatusOverride = null; // e.g., 403
    this.pushStatusOverride = null; // e.g., 410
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

(function runAll12Tests() {
  const db = new SimulatedBackend();
  const baseNow = 1765900000000;
  const eightHoursMs = 8 * 60 * 60 * 1000;

  db.insertUser({ tg_id: 1001, lang: 'ar', mining_end: baseNow + eightHoursMs, notified: false });
  db.subscriptions.push({ tg_id: 1001, endpoint: 'https://push.example/sub/1001', p256dh: 'key', auth: 'auth', is_active: true });

  // Test 1: 8-hour mining completion (must NOT fire early; fires once when >= 8h)
  db.runCronMiningCheck(baseNow + eightHoursMs - 1000);
  assert.strictEqual(db.telegramDeliveryLog.length, 0, 'Mining notification must NOT fire before 8h completes');
  db.runCronMiningCheck(baseNow + eightHoursMs);
  assert.strictEqual(db.telegramDeliveryLog.length, 1, 'Mining notification must fire on Telegram at >= 8h');
  assert.strictEqual(db.pushDeliveryLog.length, 1, 'Mining notification must fire on Web Push at >= 8h');
  assert(db.telegramDeliveryLog[0].text.includes('⛏️ انتهت دورة التعدين!'));
  assert(db.telegramDeliveryLog[0].text.includes('اكتملت دورة التعدين لمدة 8 ساعات.'));
  logPass('Test 1: 8h mining completion blocked early & delivered once on both channels');

  // Test 2 & 3: Referral link visit without registration = 0; DB registration fires new + unverified
  db.insertUser({ tg_id: 2002, referred_by: 1001, is_verified: false, lang: 'ar' });
  const refNew = db.telegramDeliveryLog.find((x) => x.eventType === 'referral_new');
  const refUnver = db.telegramDeliveryLog.find((x) => x.eventType === 'referral_unverified');
  assert(refNew && refNew.text.includes('🎉 إحالة جديدة!'));
  assert(refUnver && refUnver.text.includes('لم توثّق حسابها بعد'));
  assert.strictEqual(db.pushDeliveryLog.filter((x) => x.eventType.startsWith('referral_')).length, 2);
  logPass('Test 2 & 3: Referral DB registration triggers referral_new & unverified reminder');

  // Test 4: Referral verification false -> true; re-verify stays deduped
  db.verifyUser(2002);
  db.verifyUser(2002);
  const refVerLogs = db.telegramDeliveryLog.filter((x) => x.eventType === 'referral_verified');
  assert.strictEqual(refVerLogs.length, 1, 'referral_verified must fire once on false -> true');
  assert(refVerLogs[0].text.includes('✅ تم توثيق إحالتك بنجاح!'));
  logPass('Test 4: Referral verification completion notifies once');

  // Test 5: Withdrawal requested (PENDING)
  db.insertWithdrawal({ id: 'wd-100-aaa111', tg_id: 1001, gross_amount: 50, net_amount: 47.5, status: 'PENDING' });
  const wdPend = db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_pending');
  assert(wdPend && wdPend.text.includes('47.5000 $ORX') && wdPend.text.includes('قيد المراجعة') && wdPend.text.includes('ORX-WD-100-A'));
  logPass('Test 5: Withdrawal request (PENDING) includes amount, status & reference');

  // Test 6: APPROVED must NOT trigger completion; COMPLETED triggers success
  const countBeforeApproved = db.telegramDeliveryLog.length;
  db.updateWithdrawalStatus('wd-100-aaa111', 'APPROVED');
  assert.strictEqual(db.telegramDeliveryLog.length, countBeforeApproved, 'APPROVED must NOT trigger completion notification');
  db.updateWithdrawalStatus('wd-100-aaa111', 'COMPLETED');
  const wdDone = db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_completed');
  assert(wdDone && wdDone.text.includes('✅ تم تنفيذ عملية السحب بنجاح!') && wdDone.text.includes('47.5000 $ORX'));
  logPass('Test 6: APPROVED ignored, actual COMPLETED triggers withdrawal success');

  // Test 7: Administrative Rejection vs Test 8: Technical Failure
  db.insertWithdrawal({ id: 'wd-200-bbb222', tg_id: 1001, gross_amount: 20, net_amount: 19, status: 'PENDING' });
  db.updateWithdrawalStatus('wd-200-bbb222', 'REJECTED', 'اشتباه تعدد حسابات');
  const wdRej = db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_rejected');
  assert(wdRej && wdRej.text.includes('مرفوض') && wdRej.text.includes('اشتباه تعدد حسابات'));
  logPass('Test 7: Withdrawal administrative rejection distinguished & includes reason');

  db.insertWithdrawal({ id: 'wd-300-ccc333', tg_id: 1001, gross_amount: 30, net_amount: 28.5, status: 'PENDING' });
  db.updateWithdrawalStatus('wd-300-ccc333', 'FAILED', 'TON RPC timeout');
  const wdFail = db.telegramDeliveryLog.find((x) => x.eventType === 'withdrawal_failed');
  assert(wdFail && wdFail.text.includes('❌ تعذّر تنفيذ عملية السحب.') && wdFail.text.includes('TON RPC timeout'));
  logPass('Test 8: Withdrawal technical failure distinguished & includes technical reason');

  // Test 9: Channel isolation (Telegram 403 -> Push still works; Push 410 -> Telegram still works & marks endpoint inactive)
  db.telegramStatusOverride = 403;
  const pushBefore = db.pushDeliveryLog.length;
  db.enqueueAndDeliver('isolation_test_1', 'mining_completed', 1001, {});
  assert.strictEqual(db.pushDeliveryLog.length, pushBefore + 1, 'Push must succeed even when Telegram returns 403');
  db.telegramStatusOverride = null;

  db.pushStatusOverride = 410;
  const tgBefore = db.telegramDeliveryLog.length;
  db.enqueueAndDeliver('isolation_test_2', 'mining_completed', 1001, {});
  assert.strictEqual(db.telegramDeliveryLog.length, tgBefore + 1, 'Telegram must succeed even when Push returns 410');
  assert.strictEqual(db.subscriptions[0].is_active, false, 'HTTP 410 must mark push subscription inactive');
  db.pushStatusOverride = null;
  logPass('Test 9: Channel failure isolation (403 Telegram / 410 Web Push deactivation)');

  // Test 10: Idempotency across duplicate dispatches / restarts
  const logsBeforeDedupe = db.telegramDeliveryLog.length;
  db.enqueueAndDeliver(`mining_done:1001:${baseNow + eightHoursMs}`, 'mining_completed', 1001, {});
  db.enqueueAndDeliver(`wd_completed:wd-100-aaa111`, 'withdrawal_completed', 1001, {});
  assert.strictEqual(db.telegramDeliveryLog.length, logsBeforeDedupe, 'Duplicate event_key must be dropped');
  logPass('Test 10: Idempotency dedupe by event_key across reloads/restarts');

  // Test 11: Real notifications-client.js permission denial + no auto prompt + wallet-withdraw.js DOM ID fix
  let permissionPromptCalledOnBoot = false;
  const domEls = new Map([
    ['notifBellDot', { classList: { toggle: () => {} } }],
    ['pushDeviceStatusBadge', {}],
    ['profilePushStatusBadge', {}],
    ['notifyPermissionHint', {}],
    ['withdrawHistoryList', { innerHTML: '' }]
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
    document: {
      addEventListener: () => {},
      getElementById: (id) => domEls.get(id) || null
    }
  };
  clientWindow.window = clientWindow;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'notifications-client.js'), 'utf8'), clientWindow, { filename: 'notifications-client.js' });
  assert.strictEqual(permissionPromptCalledOnBoot, false, 'Must NEVER auto-prompt Notification.requestPermission on load');
  clientWindow.renderNotificationSettingsUI();
  assert.strictEqual(domEls.get('pushDeviceStatusBadge').textContent, 'Blocked in Browser');

  // Verify wallet-withdraw.js renders into #withdrawHistoryList
  const withdrawSandbox = {
    window: {
      t: (_k, f) => f,
      currentUser: { tg_id: 1001 },
      sbClient: {
        from: () => ({
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: async () => ({
                  data: [{ id: 'abc1234567', gross_amount: 20, net_amount: 19, status: 'FAILED', failure_reason: 'RPC error', reference_code: 'ORX-ABC12345', created_at: '2026-12-16T00:00:00Z' }],
                  error: null
                })
              })
            })
          })
        })
      }
    },
    document: { getElementById: (id) => domEls.get(id) || null }
  };
  withdrawSandbox.window.window = withdrawSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wallet-withdraw.js'), 'utf8'), withdrawSandbox, { filename: 'wallet-withdraw.js' });
  withdrawSandbox.window.loadWithdrawalHistory().then(() => {
    const htmlOut = domEls.get('withdrawHistoryList').innerHTML;
    assert(htmlOut.includes('#ORX-ABC12345') && htmlOut.includes('RPC error') && htmlOut.includes('FAILED'));
    logPass('Test 11: Permission denial UI + no auto-prompt + wallet-withdraw.js #withdrawHistoryList rendering');
  });

  // Test 12: Real /sw.js background push & notificationclick deep link + HMAC initData check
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
  Promise.resolve(pushPromise).then(async () => {
    assert.strictEqual(shownTitle, '⛏️ انتهت دورة التعدين!');
    assert.strictEqual(shownOptions.tag, 'ev-99');
    let clickPromise;
    swListeners.notificationclick({
      notification: { close: () => {}, data: shownOptions.data },
      waitUntil: (p) => { clickPromise = p; }
    });
    await clickPromise;
    assert.strictEqual(openedUrl, '/?tab=walletTab');

    // Telegram HMAC verification valid vs forged
    const nowSec = Math.floor(Date.now() / 1000);
    const validInitData = buildSignedInitData(1001, BOT_TOKEN, nowSec);
    assert.deepStrictEqual(verifyInitData(validInitData, BOT_TOKEN, Date.now()), { valid: true, tgId: 1001 });
    const tampered = validInitData.replace('1001', '9999');
    assert.strictEqual(verifyInitData(tampered, BOT_TOKEN, Date.now()).valid, false, 'Forged tg_id must be rejected');

    logPass('Test 12: Background /sw.js push + notificationclick deep link + Telegram initData HMAC signature enforcement');
  });
})();

// ---------------------------------------------------------------------------
// PART C: Profile Persistence, 7-Day Repeating Cycle, 30x Removal & Wallet HODL
// ---------------------------------------------------------------------------
(async function runPartCTests() {
  const memStore = new Map();
  const mockLocalStorage = {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => { memStore.set(k, String(v)); }
  };

  // Test 13: Profile custom nickname & avatar persistence (must not be overwritten by Telegram sync)
  let updatedUsersPayload = null;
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
  const coreSandbox = {
    supabase: {
      createClient: () => ({
        from: () => ({
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: savedUserRow, error: null }) }) }),
          update: (payload) => { updatedUsersPayload = payload; return { eq: async () => ({ error: null }) }; }
        })
      })
    },
    window: {
      Telegram: {
        WebApp: {
          ready: () => {},
          expand: () => {},
          initDataUnsafe: {
            user: { id: 777111, first_name: 'TelegramDefault', username: 'tg_old', photo_url: 'https://t.me/i/userpic/default.jpg' }
          }
        }
      },
      startMiningTickerLoop: () => {},
      syncOnChainOrxHodlBalance: async () => {},
      localStorage: mockLocalStorage
    },
    localStorage: mockLocalStorage,
    document: {
      addEventListener: () => {},
      getElementById: (id) => coreDom.get(id) || null,
      body: { classList: { add: () => {}, remove: () => {} } }
    },
    setInterval: () => 0
  };
  coreSandbox.window.window = coreSandbox.window;
  coreSandbox.window.document = coreSandbox.document;
  coreSandbox.window.supabase = coreSandbox.supabase;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-core.js'), 'utf8'), coreSandbox, { filename: 'mining-core.js' });
  await coreSandbox.window.bootOrxUserSession();
  assert.strictEqual(coreSandbox.window.currentUser.nickname, 'King Custom', 'Telegram sync must NOT overwrite saved custom nickname');
  assert.strictEqual(coreSandbox.window.currentUser.avatar_url, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', 'Telegram sync must NOT overwrite saved custom avatar');
  assert.strictEqual(updatedUsersPayload, null, 'Existing custom nickname & avatar must not trigger unnecessary overwrite');
  assert.strictEqual(mockLocalStorage.getItem('orx_custom_nick_777111'), 'King Custom');
  logPass('Test 13: Custom nickname & avatar preserved on app reload and cached in localStorage');

  // Test 14: 7-Day Repeating Cycle (starts lit, claiming dims D1..D7, resets to D1 all lit after D7)
  const core2Sandbox = {
    window: { ORX_I18N: { en: { claimed: 'Claimed', claim: 'CLAIM' } }, ORX_SESSION_DURATION_MS: 28800000, currentUser: null },
    localStorage: mockLocalStorage,
    document: {
      getElementById: (id) => coreDom.get(id) || null,
      querySelector: () => null,
      body: { classList: { add: () => {}, remove: () => {} } }
    },
    setInterval: () => 0
  };
  core2Sandbox.window.window = core2Sandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-core-2.js'), 'utf8'), core2Sandbox, { filename: 'mining-core-2.js' });

  // Day 0 -> all 7 lit
  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 0, last_claim: 0 };
  core2Sandbox.window.renderDailySevenDaysGrid();
  let gridHtml = coreDom.get('dailySevenDaysGrid').innerHTML;
  assert.strictEqual((gridHtml.match(/day-lit/g) || []).length, 7, 'Cycle start must light up all 7 days');
  assert.strictEqual((gridHtml.match(/day-dimmed/g) || []).length, 0, 'Cycle start must have 0 dimmed days');

  // Day 1 claimed -> D1 dimmed, D2-D7 lit
  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 1, last_claim: Date.now() };
  core2Sandbox.window.renderDailySevenDaysGrid();
  gridHtml = coreDom.get('dailySevenDaysGrid').innerHTML;
  assert.strictEqual((gridHtml.match(/day-dimmed/g) || []).length, 1, 'After Day 1 claim, D1 dims');
  assert.strictEqual((gridHtml.match(/day-lit/g) || []).length, 6, 'After Day 1 claim, D2-D7 stay lit');

  // Day 7 claimed -> D1-D7 all dimmed
  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 7, last_claim: Date.now() };
  core2Sandbox.window.renderDailySevenDaysGrid();
  gridHtml = coreDom.get('dailySevenDaysGrid').innerHTML;
  assert.strictEqual((gridHtml.match(/day-dimmed/g) || []).length, 7, 'After Day 7 claim, all 7 dim for the day');

  // Next day after Day 7 (24h elapsed) -> resets cleanly to Cycle 2 with all 7 lit
  core2Sandbox.window.currentUser = { tg_id: 1, daily_streak: 7, last_claim: Date.now() - 25 * 3600 * 1000 };
  core2Sandbox.window.renderDailySevenDaysGrid();
  gridHtml = coreDom.get('dailySevenDaysGrid').innerHTML;
  assert.strictEqual((gridHtml.match(/day-lit/g) || []).length, 7, 'After Day 7 cycle ends, next cycle resets all 7 lit');
  logPass('Test 14: 7-Day check-in dims sequential D1..D7 and restarts cleanly after Day 7');

  // Test 15: 30x card removed + 5-tier HODL (10/25/50/100/250 ORX) + independent 24h cooldown + legacy isolation
  const taskEls = new Map([
    ['royalVideoTasksList', { innerHTML: '' }],
    ['hodlQuestsList', { innerHTML: '' }]
  ]);
  let lastHodlError = '';
  let simulatedNowMs = 1765900000000;
  let mockUserLogs = [];
  const tasksSandbox = {
    window: {
      ORX_I18N: {
        en: {
          hodl_wallet_bal_lbl: 'Connected TON Wallet $ORX',
          connect_wallet: 'Connect TON Wallet',
          hodl_t1: 'Hold 10.00 $ORX',
          hodl_t2: 'Hold 25.00 $ORX',
          hodl_t3: 'Hold 50.00 $ORX',
          hodl_t4: 'Hold 100.00 $ORX',
          hodl_t5: 'Hold 250.00 $ORX'
        }
      },
      currentUser: { tg_id: 888, balance: 150.0, wallet_address: null },
      ORX_ONCHAIN_BALANCE: 0,
      getOrxServerNowMs: () => simulatedNowMs,
      showRoyalError: (msg) => { lastHodlError = msg; },
      sbClient: {
        from: (table) => {
          if (table === 'user_logs') {
            return {
              select: () => {
                const eqFilters = [];
                const chain = {
                  eq: (col, val) => { eqFilters.push([col, val]); return chain; },
                  gte: () => chain,
                  order: () => chain,
                  limit: async () => ({
                    data: mockUserLogs.filter((row) => eqFilters.every(([c, v]) => row[c] === v)),
                    error: null
                  })
                };
                return chain;
              },
              insert: async (row) => {
                mockUserLogs.push({ ...row, created_at: new Date(simulatedNowMs).toISOString() });
                return { error: null };
              }
            };
          }
          return {
            update: (p) => { tasksSandbox.window._dbBalanceUpdate = p.balance; return { eq: async () => ({ error: null }) }; }
          };
        }
      }
    },
    localStorage: mockLocalStorage,
    document: { getElementById: (id) => taskEls.get(id) || null, querySelectorAll: () => [] },
    setInterval: () => 0
  };
  tasksSandbox.window.window = tasksSandbox.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'mining-tasks.js'), 'utf8'), tasksSandbox, { filename: 'mining-tasks.js' });

  // Verify exact 5 tiers (10/25/50/100/250 -> 0.035/0.088/0.175/0.350/0.875) & removal of 1 & 5 ORX
  assert.strictEqual(
    JSON.stringify(Array.from(tasksSandbox.window.ORX_HODL_TIERS, (t) => [t.id, t.req, t.reward])),
    JSON.stringify([
      ['hodl_10', 10, 0.035],
      ['hodl_25', 25, 0.088],
      ['hodl_50', 50, 0.175],
      ['hodl_100', 100, 0.350],
      ['hodl_250', 250, 0.875]
    ]),
    'HODL tiers must strictly match the 5 canonical 10/25/50/100/250 schedule'
  );

  tasksSandbox.window.renderVideoBoostTasks();
  const videoHtml = taskEls.get('royalVideoTasksList').innerHTML;
  assert(videoHtml.includes('triggerVisionAd'), 'Royal Vision task must remain');
  assert(!videoHtml.includes('triggerBoostAd') && !videoHtml.includes('0/30'), '30x boost card must be removed from Tasks tab');

  // Legacy logs from today's old 1/5/10/25/50 tasks must NOT block the new canonical 5 tiers
  mockUserLogs = [
    { action_type: 'hodl_hodl_1', created_at: new Date(simulatedNowMs - 3600000).toISOString() },
    { action_type: 'hodl_1', created_at: new Date(simulatedNowMs - 3600000).toISOString() },
    { action_type: 'hodl_3', created_at: new Date(simulatedNowMs - 3600000).toISOString() }
  ];
  await tasksSandbox.window.loadCompletedTasksFromDB();
  assert.strictEqual(tasksSandbox.window.orxHodlClaimedAtMap.size, 0, 'Legacy hodl_1..5 / hodl_hodl_1..5 records must not block new 5 tiers');

  // Disconnected wallet despite 150 bot balance -> wallet balance shows 0.00 $ORX & claim rejected
  tasksSandbox.window.renderDailyHodlTasks();
  const disconnectedHtml = taskEls.get('hodlQuestsList').innerHTML;
  assert(disconnectedHtml.includes('0.00 $ORX') && disconnectedHtml.includes('connectSovereignWallet'));
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert(lastHodlError.length > 0 && !tasksSandbox.window._dbBalanceUpdate, 'Bot balance must NEVER unlock HODL without connected wallet');

  // Connected wallet with 60 on-chain $ORX -> unlocks 10, 25, and 50 ORX tiers independently (100 & 250 stay locked)
  tasksSandbox.window.currentUser.wallet_address = 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ';
  tasksSandbox.window.ORX_ONCHAIN_BALANCE = 60.0;
  tasksSandbox.window.renderDailyHodlTasks();
  let hodlHtml = taskEls.get('hodlQuestsList').innerHTML;
  assert(hodlHtml.includes("claimSingleHodlTask('hodl_10'"), '10 ORX tier should be claimable at 60 ORX');
  assert(hodlHtml.includes("claimSingleHodlTask('hodl_25'"), '25 ORX tier should be claimable at 60 ORX');
  assert(hodlHtml.includes("claimSingleHodlTask('hodl_50'"), '50 ORX tier should be claimable at 60 ORX');
  assert(hodlHtml.includes('60.00 / 100 $ORX') && hodlHtml.includes('60.00 / 250 $ORX'), '100 and 250 tiers must remain locked at 60 ORX');

  // Claim Tier 1 (10 ORX -> +0.035) & Tier 2 (25 ORX -> +0.088) independently
  mockUserLogs = [];
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.035, 'Tier 1 must credit +0.035 ORX');
  await tasksSandbox.window.claimSingleHodlTask('hodl_25');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.123, 'Tier 2 must credit +0.088 ORX independently');

  // Tier 3 (50 ORX) remains claimable right away; Tier 1 (10 ORX) is blocked by 24h cooldown
  lastHodlError = '';
  const logsForTier1 = mockUserLogs.filter((l) => l.action_type === 'hodl_10');
  mockUserLogs = logsForTier1;
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.123, 'Duplicate Tier 1 claim within 24h must be blocked');
  assert(lastHodlError.length > 0, 'Duplicate claim must show cooldown error');

  // Advance clock +24h + 1s -> Tier 1 renews cleanly!
  simulatedNowMs += (24 * 60 * 60 * 1000) + 1000;
  mockUserLogs = [];
  tasksSandbox.window.renderDailyHodlTasks();
  hodlHtml = taskEls.get('hodlQuestsList').innerHTML;
  assert(hodlHtml.includes("claimSingleHodlTask('hodl_10'"), 'Tier 1 must renew automatically after 24h');
  await tasksSandbox.window.claimSingleHodlTask('hodl_10');
  assert.strictEqual(tasksSandbox.window.currentUser.balance, 150.158, 'Tier 1 must credit +0.035 ORX again after 24h');
  logPass('Test 15: 30x card removed, 5-tier HODL (10/25/50/100/250 ORX), independent 24h cooldown & legacy isolation verified');

  // Test 16: wallet-profile-3.js XSS URL guard + nickname/avatar DB save
  const profDom = new Map([
    ['profileNicknameInput', { value: 'Sovereign Wolf' }],
    ['saveNicknameBtn', { textContent: 'Save', disabled: false }],
    ['profileAvatarPickerDrawer', { classList: { toggle: () => {}, contains: () => false } }]
  ]);
  const profSandbox = {
    window: {
      ORX_I18N: { en: { saved_btn: 'Saved' } },
      currentUser: { tg_id: 999, balance: 1.0, nickname: 'OldName', avatar_url: null },
      sbClient: {
        from: () => ({
          update: (p) => { profSandbox.window._savedProfilePayload = p; return { eq: async () => ({ error: null }) }; }
        })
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
  assert.strictEqual(profSandbox.window._savedProfilePayload.nickname, 'Sovereign Wolf');
  assert.strictEqual(profSandbox.window._savedProfilePayload.avatar_url, presetSrc);
  assert.strictEqual(mockLocalStorage.getItem('orx_custom_nick_999'), 'Sovereign Wolf');
  logPass('Test 16: Profile image URL guard, 4 royal presets & persistent save verified');
})();
