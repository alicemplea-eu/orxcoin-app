// =================================================================
// ORXcoin ($ORX) - Sovereign Security Gate & Anti-Sybil Engine (v4.4)
// =================================================================

(function () {
  window.ORX_SECURITY = {
    captchaVerifiedUntil: 0,
    pendingCallback: null,
    currentAnswer: 0
  };

  window.openRoyalGate = function () {
    const gate = document.getElementById('royalGateOverlay');
    if (!gate) return;
    const leftDoor = gate.querySelector('.gate-door-left, .royal-gate-left, #gateLeftDoor');
    const rightDoor = gate.querySelector('.gate-door-right, .royal-gate-right, #gateRightDoor');
    const centerCrest = gate.querySelector('.gate-center-crest, .royal-gate-crest, .gate-content');

    gate.classList.add('gate-opening', 'gate-opened', 'open');
    if (leftDoor) {
      leftDoor.style.transition = 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)';
      leftDoor.style.transform = 'translateX(-105%)';
    }
    if (rightDoor) {
      rightDoor.style.transition = 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)';
      rightDoor.style.transform = 'translateX(105%)';
    }
    if (centerCrest) {
      centerCrest.style.transition = 'opacity 0.6s ease, transform 0.8s ease';
      centerCrest.style.opacity = '0';
      centerCrest.style.transform = 'scale(1.08)';
    }

    setTimeout(function () {
      gate.style.display = 'none';
      gate.classList.remove('gate-opening');
    }, 1150);
  };

  window.initTelegramWebApp = function () {
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg) {
        tg.ready();
        tg.expand();
        if (typeof tg.enableClosingConfirmation === 'function') {
          tg.enableClosingConfirmation();
        }
        if (typeof tg.setHeaderColor === 'function') {
          tg.setHeaderColor('#07090F');
        }
        if (typeof tg.setBackgroundColor === 'function') {
          tg.setBackgroundColor('#07090F');
        }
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
  window.ensureCaptchaModal = function () {
    let modal = document.getElementById('royalCaptchaModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'royalCaptchaModal';
    modal.className = 'royal-modal-backdrop';
    modal.style.display = 'none';
    modal.innerHTML = [
      '<div class="royal-modal-card captcha-glass-card">',
      '  <div class="captcha-crown-badge">🛡️</div>',
      '  <h3 id="captchaTitle" class="royal-modal-title">Sovereign Verification</h3>',
      '  <p id="captchaDesc" class="royal-modal-sub">Solve this quick royal challenge to continue</p>',
      '  <div id="captchaEquation" class="captcha-equation-box">3 + 4 = ?</div>',
      '  <div id="captchaOptions" class="captcha-options-grid"></div>',
      '  <p id="captchaError" class="captcha-error-text" style="display:none;"></p>',
      '</div>'
    ].join('');
    document.body.appendChild(modal);
    return modal;
  };

  window.verifyRoyalCaptcha = function (onSuccess) {
    const now = Date.now();
    if (window.ORX_SECURITY.captchaVerifiedUntil > now) {
      if (typeof onSuccess === 'function') onSuccess();
      return;
    }

    const modal = window.ensureCaptchaModal();
    const t = typeof window.t === 'function' ? window.t : function (k, fb) { return fb || k; };

    const titleEl = document.getElementById('captchaTitle');
    const descEl = document.getElementById('captchaDesc');
    const eqEl = document.getElementById('captchaEquation');
    const optsEl = document.getElementById('captchaOptions');
    const errEl = document.getElementById('captchaError');

    if (titleEl) titleEl.textContent = t('captcha_title', 'Sovereign Security Check');
    if (descEl) descEl.textContent = t('captcha_desc', 'Select the correct answer to verify human activity');
    if (errEl) errEl.style.display = 'none';

    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    const answer = a + b;
    window.ORX_SECURITY.currentAnswer = answer;
    window.ORX_SECURITY.pendingCallback = onSuccess;

    if (eqEl) eqEl.textContent = a + ' + ' + b + ' = ?';

    const choices = new Set([answer]);
    while (choices.size < 3) {
      const offset = Math.floor(Math.random() * 5) + 1;
      const candidate = Math.random() > 0.5 ? answer + offset : Math.max(1, answer - offset);
      choices.add(candidate);
    }

    const shuffled = Array.from(choices).sort(function () {
      return Math.random() - 0.5;
    });

    if (optsEl) {
      optsEl.innerHTML = '';
      shuffled.forEach(function (val) {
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
          } else if (errEl) {
            errEl.textContent = t('captcha_wrong', 'Incorrect answer, try again');
            errEl.style.display = 'block';
          }
        };
        optsEl.appendChild(btn);
      });
    }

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
    if (savedLang) {
      window.ORX_STATE.lang = savedLang;
    } else if (row.lang) {
      window.ORX_STATE.lang = String(row.lang);
      localStorage.setItem('orx_lang_chosen', window.ORX_STATE.lang);
    }
  };

  window.syncUserWithSupabase = async function () {
    const sb = window.initOrxSupabase();
    if (!sb) return;

    const tgId = window.ORX_STATE.tgId;
    const chosenLang = localStorage.getItem('orx_lang_chosen') || window.ORX_STATE.lang || 'en';

    if (!tgId || window.ORX_STATE.isGuest) {
      window.ORX_STATE.balance = 0;
      window.ORX_STATE.miningEnd = 0;
      window.ORX_STATE.lang = chosenLang;
      if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
      return;
    }

    try {
      const deviceHash = await window.generateDeviceHash();
      window.ORX_STATE.deviceHash = deviceHash;

      const antiRes = await window.callHyperWorker({
        action: 'check_anti_farm',
        tg_id: tgId,
        device_hash: deviceHash
      });

      if (antiRes && antiRes.ip_hash) {
        window.ORX_STATE.ipHash = antiRes.ip_hash;
      }

      if (antiRes && antiRes.allowed === false) {
        window.ORX_STATE.antiFarmBlocked = true;
        window.ORX_STATE.antiFarmReason = antiRes.reason || 'device_limit_exceeded';
      }

      const { data: existing } = await sb
        .from('users')
        .select('*')
        .eq('tg_id', tgId)
        .maybeSingle();

      const tgUser = window.ORX_STATE.tgUser || {};
      const tgUsername = tgUser.username ? String(tgUser.username) : '';
      const rawName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();

      if (existing) {
        const updates = {
          updated_at: new Date().toISOString()
        };
        if (tgUsername && existing.username !== tgUsername) updates.username = tgUsername;
        if (!existing.nickname && rawName) updates.nickname = rawName;
        if (deviceHash && !existing.device_hash) updates.device_hash = deviceHash;
        if (window.ORX_STATE.ipHash && !existing.ip_hash) updates.ip_hash = window.ORX_STATE.ipHash;
        if (chosenLang && existing.lang !== chosenLang) updates.lang = chosenLang;

        const { data: updatedRow } = await sb
          .from('users')
          .update(updates)
          .eq('tg_id', tgId)
          .select('*')
          .maybeSingle();

        window.applyUserRowToState(updatedRow || existing);
      } else {
        let refId = window.extractStartAppRef();
        if (refId === tgId || window.ORX_STATE.antiFarmBlocked) {
          refId = '';
        }

        const newUserPayload = {
          tg_id: tgId,
          username: tgUsername,
          nickname: rawName || 'Miner',
          avatar_url: '',
          balance: 0,
          mining_end: 0,
          notified: false,
          is_verified: false,
          wallet_address: '',
          referred_by: refId,
          boost_count: 0,
          boost_reset: 0,
          daily_streak: 0,
          last_claim: 0,
          ad_reward_reset: 0,
          hodl_claim_reset: 0,
          completed_sessions: 0,
          device_hash: deviceHash,
          ip_hash: window.ORX_STATE.ipHash || '',
          lang: chosenLang,
          updated_at: new Date().toISOString()
        };

        const { data: insertedRow } = await sb
          .from('users')
          .insert(newUserPayload)
          .select('*')
          .maybeSingle();

        window.applyUserRowToState(insertedRow || newUserPayload);

        if (refId) {
          window.callHyperWorker({
            action: 'notify_referral',
            referrer_id: refId,
            friend_name: rawName || (tgUsername ? '@' + tgUsername : 'Miner #' + tgId)
          });
        }
      }
    } catch (err) {}
    try {
      const { data: allUsers } = await sb
        .from('users')
        .select('balance');
      let sum = 0;
      (allUsers || []).forEach(function (u) {
        sum += Number(u.balance || 0);
      });
      window.ORX_STATE.networkTotalMined = sum;
    } catch (e) {}

    if (typeof window.loadFriendsAndWithdrawals === 'function') {
      await window.loadFriendsAndWithdrawals();
    }
    if (typeof window.refreshAllUI === 'function') {
      window.refreshAllUI();
    }
  };

  window.bootstrapOrxApp = function () {
    const versionBadge = document.getElementById('appVersionBadge');
    const gateBadge = document.getElementById('gateVersionTag');
    if (versionBadge) versionBadge.textContent = 'ORX Protocol ' + window.APP_VERSION;
    if (gateBadge) gateBadge.textContent = 'ORX Protocol ' + window.APP_VERSION;

    window.initTelegramWebApp();

    if (typeof window.applyTranslations === 'function') {
      window.applyTranslations(window.ORX_STATE.lang || 'en');
    }

    setTimeout(function () {
      window.openRoyalGate();
    }, 1400);

    window.syncUserWithSupabase();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.bootstrapOrxApp);
  } else {
    window.bootstrapOrxApp();
  }
})();
