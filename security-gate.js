// =================================================================
// ORXcoin ($ORX) - Sovereign Security Gate & Anti-Sybil Engine (v4.4)
// =================================================================

(function () {
  window.ORX_SECURITY = { captchaVerifiedUntil: 0, pendingCallback: null, currentAnswer: 0 };

  window.prepareRoyalGateVisuals = function () {
    const gate = document.getElementById('royalGateOverlay');
    if (!gate) return;
    const oldBtn = gate.querySelector('button, .enter-kingdom-btn, #enterKingdomBtn');
    if (oldBtn) oldBtn.style.display = 'none';

    if (!document.getElementById('orxGateFxStyle')) {
      const st = document.createElement('style');
      st.id = 'orxGateFxStyle';
      st.textContent = [
        '@keyframes royalGatePulse{0%,100%{filter:brightness(1.06) drop-shadow(0 0 18px rgba(245,197,66,.55))}50%{filter:brightness(1.22) drop-shadow(0 0 34px rgba(56,189,248,.85))}}',
        '@keyframes pillarNeonGlow{0%,100%{opacity:.65;box-shadow:0 0 24px 6px rgba(56,189,248,.75),inset 0 0 18px rgba(245,197,66,.8)}50%{opacity:1;box-shadow:0 0 42px 12px rgba(245,197,66,.95),inset 0 0 26px rgba(56,189,248,.95)}}',
        '.orx-gate-half{position:absolute;inset:0;background:url("royal-gate.png") center/cover no-repeat;transition:transform 1.15s cubic-bezier(.22,1,.36,1),opacity 1.15s ease;animation:royalGatePulse 2.2s infinite ease-in-out;will-change:transform}',
        '.orx-gate-left{clip-path:inset(0 50% 0 0);border-right:1px solid rgba(245,197,66,.7)}',
        '.orx-gate-right{clip-path:inset(0 0 0 50%);border-left:1px solid rgba(245,197,66,.7)}',
        '.orx-pillar-glow{position:absolute;top:8%;bottom:8%;width:14%;border-radius:18px;pointer-events:none;mix-blend-mode:screen;animation:pillarNeonGlow 1.8s infinite ease-in-out}',
        '.orx-pillar-left{left:2%}.orx-pillar-right{right:2%}',
        '.orx-side-emblem{position:absolute;top:45%;width:15%;height:11%;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,230,128,.85) 0%,rgba(56,189,248,.45) 55%,transparent 75%);mix-blend-mode:screen;animation:pillarNeonGlow 1.5s infinite ease-in-out}',
        '.orx-emblem-left{left:1.5%}.orx-emblem-right{right:1.5%}',
        '.orx-center-seam{position:absolute;top:0;bottom:0;left:50%;width:3px;transform:translateX(-50%);background:linear-gradient(180deg,transparent,#ffd700,#38bdf8,#ffd700,transparent);box-shadow:0 0 24px 6px rgba(255,215,0,.95);transition:opacity .4s ease}'
      ].join('');
      document.head.appendChild(st);
    }

    if (!gate.querySelector('.orx-gate-left')) {
      const origImg = gate.querySelector('img');
      if (origImg) origImg.style.opacity = '0';
      const wrap = document.createElement('div');
      wrap.className = 'orx-gate-doors-wrap';
      wrap.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;';
      wrap.innerHTML = [
        '<div class="orx-gate-half orx-gate-left"><span class="orx-pillar-glow orx-pillar-left"></span><span class="orx-side-emblem orx-emblem-left"></span></div>',
        '<div class="orx-gate-half orx-gate-right"><span class="orx-pillar-glow orx-pillar-right"></span><span class="orx-side-emblem orx-emblem-right"></span></div>',
        '<div class="orx-center-seam"></div>'
      ].join('');
      gate.appendChild(wrap);
    }
  };
  window.openRoyalGate = function () {
    const gate = document.getElementById('royalGateOverlay');
    if (!gate) return;
    const left = gate.querySelector('.orx-gate-left');
    const right = gate.querySelector('.orx-gate-right');
    const seam = gate.querySelector('.orx-center-seam');
    if (seam) seam.style.opacity = '0';
    if (left) left.style.transform = 'translateX(-102%)';
    if (right) right.style.transform = 'translateX(102%)';
    gate.style.transition = 'background 1.1s ease';
    gate.style.background = 'transparent';
    setTimeout(function () {
      gate.style.display = 'none';
    }, 1180);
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
  };

  window.syncUserWithSupabase = async function () {
    const sb = window.initOrxSupabase();
    if (!sb) return;
    const tgId = window.ORX_STATE.tgId;
    const chosenLang = localStorage.getItem('orx_lang_chosen') || window.ORX_STATE.lang || 'en';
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
    setTimeout(function () { window.openRoyalGate(); }, 1350);
    window.syncUserWithSupabase();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.bootstrapOrxApp);
  else window.bootstrapOrxApp();
})();
