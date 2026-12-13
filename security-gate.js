// =================================================================
// ORXcoin ($ORX) - Sovereign Security Gate & Anti-Sybil Engine (v4.4)
// =================================================================

(function () {
  if (document.documentElement) document.documentElement.style.backgroundColor = '#07090F';
  if (document.body) document.body.style.backgroundColor = '#07090F';

  window.ORX_SECURITY = { captchaVerifiedUntil: 0, pendingCallback: null, currentAnswer: 0 };

  window.getRoyalGateElement = function () {
    return document.getElementById('royalGate') || document.getElementById('royalGateOverlay') || document.querySelector('.royal-gate');
  };

  window.prepareRoyalGateVisuals = function () {
    const gate = window.getRoyalGateElement();
    if (!gate) return;

    if (!document.getElementById('orxGateFxStyle')) {
      const st = document.createElement('style');
      st.id = 'orxGateFxStyle';
      st.textContent = [
        '#royalGate,#royalGateOverlay,.royal-gate{background:transparent!important;background-image:none!important;overflow:hidden!important}',
        '#royalGate>*:not(.orx-gate-doors-wrap),#royalGateOverlay>*:not(.orx-gate-doors-wrap),.royal-gate>*:not(.orx-gate-doors-wrap){display:none!important}',
        '.orx-gate-doors-wrap{position:fixed!important;inset:0!important;z-index:99999!important;pointer-events:none!important;overflow:hidden!important}',
        '.orx-gate-half{position:absolute!important;top:0!important;bottom:0!important;width:100%!important;height:100%!important;background:url("royal-gate.png?v=4.4") center/cover no-repeat!important;transition:transform 1.8s cubic-bezier(.22,1,.36,1)!important;will-change:transform}',
        '.orx-gate-left{clip-path:inset(0 50% 0 0)!important;transform:translateX(0)!important}',
        '.orx-gate-right{clip-path:inset(0 0 0 50%)!important;transform:translateX(0)!important}',
        '.orx-doors-open .orx-gate-left{transform:translateX(-102%)!important}',
        '.orx-doors-open .orx-gate-right{transform:translateX(102%)!important}',
        '.orx-center-seam{position:absolute!important;top:0!important;bottom:0!important;left:50%!important;width:2px!important;transform:translateX(-50%)!important;background:linear-gradient(180deg,transparent,rgba(245,197,66,.95),transparent)!important;box-shadow:0 0 16px 3px rgba(245,197,66,.8)!important;transition:opacity .45s ease!important}',
        '.orx-doors-open .orx-center-seam,.orx-doors-open .orx-gate-ver-pill{opacity:0!important}',
        '.orx-gate-ver-pill{position:absolute!important;right:14px!important;bottom:14px!important;z-index:100001!important;padding:6px 14px!important;border-radius:999px!important;background:rgba(7,9,15,.84)!important;border:1px solid rgba(245,197,66,.6)!important;color:#F8FAFC!important;font-size:12px!important;font-weight:700!important;letter-spacing:.4px!important;backdrop-filter:blur(8px)!important;transition:opacity .4s ease!important}'
      ].join('');
      document.head.appendChild(st);
    }

    gate.style.setProperty('display', 'block', 'important');
    if (!gate.querySelector('.orx-gate-doors-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'orx-gate-doors-wrap';
      wrap.innerHTML = '<div class="orx-gate-half orx-gate-left"></div><div class="orx-gate-half orx-gate-right"></div><div class="orx-center-seam"></div><div class="orx-gate-ver-pill">ORX Protocol ' + window.APP_VERSION + '</div>';
      gate.appendChild(wrap);
    }
  };
  window.openRoyalGate = function () {
    const gate = window.getRoyalGateElement();
    if (!gate) return;
    if (window.ORX_AUDIO && typeof window.ORX_AUDIO.playGateRoar === 'function') {
      window.ORX_AUDIO.playGateRoar();
    }
    const wrap = gate.querySelector('.orx-gate-doors-wrap');
    if (wrap) {
      void wrap.offsetWidth;
      wrap.classList.add('orx-doors-open');
    }
    setTimeout(function () {
      gate.style.setProperty('display', 'none', 'important');
    }, 1850);
  };

  window.initTelegramWebApp = function () {
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg) {
        tg.ready();
        tg.expand();
        if (typeof tg.enableClosingConfirmation === 'function') tg.enableClosingConfirmation();
        if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#07090F');
        if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#07090F');
        const user = tg.initDataUnsafe && tg.initDataUnsafe.user;
        if (user && user.id) {
          window.ORX_STATE.tgUser = user;
          window.ORX_STATE.tgId = String(user.id);
          window.ORX_STATE.isGuest = false;
          return;
        }
      }
    } catch (e) {}
    window.ORX_STATE.tgUser = null;
    window.ORX_STATE.tgId = 'guest_preview';
    window.ORX_STATE.isGuest = true;
  };
  window.verifyRoyalCaptcha = function (onSuccess) {
    if (window.ORX_SECURITY.captchaVerifiedUntil > Date.now()) {
      if (typeof onSuccess === 'function') onSuccess();
      return;
    }
    let modal = document.getElementById('royalCaptchaModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'royalCaptchaModal';
      modal.className = 'royal-modal-backdrop';
      modal.innerHTML = '<div class="royal-modal-card captcha-glass-card"><div class="captcha-crown-badge">🛡️</div><h3 id="captchaTitle" class="royal-modal-title"></h3><p id="captchaDesc" class="royal-modal-sub"></p><div id="captchaEquation" class="captcha-equation-box"></div><div id="captchaOptions" class="captcha-options-grid"></div><p id="captchaError" class="captcha-error-text" style="display:none;"></p></div>';
      document.body.appendChild(modal);
    }
    const t = typeof window.t === 'function' ? window.t : function (k, fb) { return fb || k; };
    document.getElementById('captchaTitle').textContent = t('captcha_title', 'Sovereign Security Check');
    document.getElementById('captchaDesc').textContent = t('captcha_desc', 'Select the correct answer to continue');
    const errEl = document.getElementById('captchaError');
    errEl.style.display = 'none';

    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    const answer = a + b;
    window.ORX_SECURITY.currentAnswer = answer;
    window.ORX_SECURITY.pendingCallback = onSuccess;
    document.getElementById('captchaEquation').textContent = a + ' + ' + b + ' = ?';

    const set = new Set([answer]);
    while (set.size < 3) {
      const off = Math.floor(Math.random() * 5) + 1;
      set.add(Math.random() > 0.5 ? answer + off : Math.max(1, answer - off));
    }
    const optsEl = document.getElementById('captchaOptions');
    optsEl.innerHTML = '';
    Array.from(set).sort(function () { return Math.random() - 0.5; }).forEach(function (val) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'captcha-choice-btn';
      btn.textContent = String(val);
      btn.onclick = function () {
        if (val === window.ORX_SECURITY.currentAnswer) {
          window.ORX_SECURITY.captchaVerifiedUntil = Date.now() + 300000;
          modal.style.display = 'none';
          const cb = window.ORX_SECURITY.pendingCallback;
          window.ORX_SECURITY.pendingCallback = null;
          if (typeof cb === 'function') cb();
        } else {
          errEl.textContent = t('captcha_wrong', 'Incorrect answer, try again');
          errEl.style.display = 'block';
        }
      };
      optsEl.appendChild(btn);
    });
    modal.style.display = 'flex';
  };
  window.applyUserRowToState = function (row) {
    if (!row) return;
    window.ORX_STATE.user = row;
    window.ORX_STATE.balance = Number(row.balance || 0);
    window.ORX_STATE.miningEnd = window.normalizeTimestampMs(row.mining_end);
    window.ORX_STATE.notified = Boolean(row.notified);
    window.ORX_STATE.isVerified = Boolean(row.is_verified);
    window.ORX_STATE.walletAddress = String(row.wallet_address || '');
    window.ORX_STATE.referredBy = String(row.referred_by || '');
    window.ORX_STATE.boostCount = Number(row.boost_count || 0);
    window.ORX_STATE.boostReset = window.normalizeTimestampMs(row.boost_reset);
    window.ORX_STATE.dailyStreak = Number(row.daily_streak || 0);
    window.ORX_STATE.lastClaim = window.normalizeTimestampMs(row.last_claim);
    window.ORX_STATE.adRewardReset = window.normalizeTimestampMs(row.ad_reward_reset);
    window.ORX_STATE.hodlClaimReset = window.normalizeTimestampMs(row.hodl_claim_reset);
    window.ORX_STATE.completedSessions = Number(row.completed_sessions || 0);
    const savedLang = localStorage.getItem('orx_lang_chosen');
    if (savedLang) window.ORX_STATE.lang = savedLang;
    else if (row.lang) { window.ORX_STATE.lang = String(row.lang); localStorage.setItem('orx_lang_chosen', window.ORX_STATE.lang); }
    else { window.ORX_STATE.lang = 'en'; }
  };

  window.syncUserWithSupabase = async function () {
    const sb = window.initOrxSupabase();
    if (!sb) return;
    const tgId = window.ORX_STATE.tgId;
    const chosenLang = localStorage.getItem('orx_lang_chosen') || 'en';
    if (!tgId || window.ORX_STATE.isGuest) {
      window.ORX_STATE.lang = chosenLang;
      if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
      return;
    }
    try {
      const deviceHash = await window.generateDeviceHash();
      window.ORX_STATE.deviceHash = deviceHash;
      const antiRes = await window.callHyperWorker({ action: 'check_anti_farm', tg_id: tgId, device_hash: deviceHash });
      if (antiRes && antiRes.ip_hash) window.ORX_STATE.ipHash = antiRes.ip_hash;
      if (antiRes && antiRes.allowed === false) { window.ORX_STATE.antiFarmBlocked = true; window.ORX_STATE.antiFarmReason = antiRes.reason || 'device_limit_exceeded'; }
      const { data: existing } = await sb.from('users').select('*').eq('tg_id', tgId).maybeSingle();
      const tgUser = window.ORX_STATE.tgUser || {};
      const tgUsername = tgUser.username ? String(tgUser.username) : '';
      const rawName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
      if (existing) {
        const updates = { updated_at: new Date().toISOString() };
        if (tgUsername && existing.username !== tgUsername) updates.username = tgUsername;
        if (!existing.nickname && rawName) updates.nickname = rawName;
        if (deviceHash && !existing.device_hash) updates.device_hash = deviceHash;
        if (window.ORX_STATE.ipHash && !existing.ip_hash) updates.ip_hash = window.ORX_STATE.ipHash;
        if (chosenLang && existing.lang !== chosenLang) updates.lang = chosenLang;
        const { data: updatedRow } = await sb.from('users').update(updates).eq('tg_id', tgId).select('*').maybeSingle();
        window.applyUserRowToState(updatedRow || existing);
      } else {
        let refId = window.extractStartAppRef();
        if (refId === tgId || window.ORX_STATE.antiFarmBlocked) refId = '';
        const newPayload = { tg_id: tgId, username: tgUsername, nickname: rawName || 'Miner', avatar_url: '', balance: 0, mining_end: 0, notified: false, is_verified: false, wallet_address: '', referred_by: refId, boost_count: 0, boost_reset: 0, daily_streak: 0, last_claim: 0, ad_reward_reset: 0, hodl_claim_reset: 0, completed_sessions: 0, device_hash: deviceHash, ip_hash: window.ORX_STATE.ipHash || '', lang: chosenLang, updated_at: new Date().toISOString() };
        const { data: insertedRow } = await sb.from('users').insert(newPayload).select('*').maybeSingle();
        window.applyUserRowToState(insertedRow || newPayload);
        if (refId) window.callHyperWorker({ action: 'notify_referral', referrer_id: refId, friend_name: rawName || (tgUsername ? '@' + tgUsername : 'Miner #' + tgId) });
      }
      const { data: allUsers } = await sb.from('users').select('balance');
      let sum = 0;
      (allUsers || []).forEach(function (u) { sum += Number(u.balance || 0); });
      window.ORX_STATE.networkTotalMined = sum;
    } catch (e) {}
    if (typeof window.loadFriendsAndWithdrawals === 'function') await window.loadFriendsAndWithdrawals();
    if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
  };

  window.bootstrapOrxApp = function () {
    const vb = document.getElementById('appVersionBadge');
    const gb = document.getElementById('gateVersionTag');
    if (vb) vb.textContent = 'ORX Protocol ' + window.APP_VERSION;
    if (gb) gb.textContent = 'ORX Protocol ' + window.APP_VERSION;
    window.prepareRoyalGateVisuals();
    window.initTelegramWebApp();
    if (typeof window.applyTranslations === 'function') window.applyTranslations(window.ORX_STATE.lang || 'en');
    setTimeout(function () { window.openRoyalGate(); }, 2200);
    window.syncUserWithSupabase();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.bootstrapOrxApp);
  else window.bootstrapOrxApp();
})();
