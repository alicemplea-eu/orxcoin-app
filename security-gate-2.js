// =========================================================================
// ORXcoin ($ORX) - Server-Verified Math CAPTCHA & Action Guard (v6.3)
// Part 2/2: HMAC Proof Challenge/Verify + 30s Lockout Timer + Language Sync
// =========================================================================

window.orxPendingCaptchaProof = null;

window.orxConsumeCaptchaProof = function () {
    const proof = window.orxPendingCaptchaProof;
    window.orxPendingCaptchaProof = null;
    return proof || null;
};

window.orxGateTr = function (key, fallbackEn) {
    const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N.en) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.requireRoyalCaptcha = function (actionName) {
    return new Promise(function (resolve) {
        if (typeof window.orxInvokeWorker !== 'function') {
            resolve(false);
            return;
        }

        const existing = document.getElementById('orxRoyalCaptchaModal');
        if (existing) existing.remove();

        const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
        const isRtl = (lang === 'ar' || lang === 'fa' || document.documentElement.dir === 'rtl');

        const overlay = document.createElement('div');
        overlay.id = 'orxRoyalCaptchaModal';
        overlay.className = 'orx-captcha-overlay';

        const card = document.createElement('div');
        card.className = 'orx-captcha-card';

        const title = document.createElement('div');
        title.className = 'orx-captcha-title';
        title.textContent = window.orxGateTr('captcha_title', isRtl ? 'التحقق الأمني الملكي' : 'Royal Security Check');

        const desc = document.createElement('div');
        desc.className = 'orx-captcha-desc';
        desc.textContent = window.orxGateTr('captcha_prompt', isRtl ? 'أدخل ناتج العملية للمتابعة:' : 'Enter the result to continue:');

        const eq = document.createElement('div');
        eq.className = 'orx-captcha-equation';
        eq.setAttribute('dir', 'ltr');
        eq.textContent = '...';

        const input = document.createElement('input');
        input.type = 'number';
        input.inputMode = 'numeric';
        input.className = 'orx-captcha-input';
        input.setAttribute('dir', 'ltr');
        input.placeholder = '?';

        const lockTimerEl = document.createElement('div');
        lockTimerEl.className = 'orx-captcha-lock-timer';

        const errEl = document.createElement('div');
        errEl.className = 'orx-captcha-error';

        const btnRow = document.createElement('div');
        btnRow.className = 'orx-captcha-actions';

        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.className = 'orx-captcha-btn';
        confirmBtn.textContent = window.orxGateTr('captcha_verify_btn', isRtl ? 'تحقق' : 'Verify');

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'orx-captcha-cancel';
        cancelBtn.textContent = window.orxGateTr('captcha_cancel_btn', isRtl ? 'إلغاء' : 'Cancel');

        let currentNonce = '';
        let lockIntervalId = null;
        let isDisposed = false;
        let isSubmitting = false;

        function cleanup(result) {
            isDisposed = true;
            if (lockIntervalId) {
                clearInterval(lockIntervalId);
                lockIntervalId = null;
            }
            overlay.remove();
            resolve(result);
        }

        function startLockCountdown(seconds) {
            if (lockIntervalId) clearInterval(lockIntervalId);
            let rem = Math.max(1, parseInt(seconds || 30, 10));
            window.orxCaptchaCooldownUntil = Date.now() + (rem * 1000);
            input.disabled = true;
            confirmBtn.disabled = true;
            lockTimerEl.classList.add('visible');

            const renderCountdown = function () {
                const tpl = window.orxGateTr(
                    'captcha_locked_msg',
                    isRtl ? 'تم القفل مؤقتاً — أعد المحاولة خلال {sec} ثانية' : 'Locked — Retry in {sec}s'
                );
                lockTimerEl.textContent = tpl.replace('{sec}', String(rem));
            };
            renderCountdown();

            lockIntervalId = setInterval(function () {
                if (isDisposed) return;
                rem -= 1;
                if (rem <= 0) {
                    clearInterval(lockIntervalId);
                    lockIntervalId = null;
                    lockTimerEl.classList.remove('visible');
                    lockTimerEl.textContent = '';
                    errEl.textContent = '';
                    input.disabled = false;
                    confirmBtn.disabled = false;
                    loadChallenge();
                    return;
                }
                renderCountdown();
            }, 1000);
        }

        async function loadChallenge() {
            if (isDisposed) return;
            eq.textContent = '...';
            input.value = '';
            input.disabled = true;
            confirmBtn.disabled = true;
            errEl.textContent = '';

            const res = await window.orxInvokeWorker('get_captcha_challenge', {
                target_action: actionName
            });
            if (isDisposed) return;

            if (res.status === 423 || (res.data && res.data.code === 'CAPTCHA_LOCKED')) {
                eq.textContent = '🔒';
                startLockCountdown(res.data && res.data.remaining_sec ? res.data.remaining_sec : 30);
                return;
            }

            if (!res.ok || !res.data || !res.data.nonce) {
                errEl.textContent = window.orxGateTr('task_conn_err', 'Connection error. Unable to verify.');
                input.disabled = false;
                confirmBtn.disabled = false;
                return;
            }

            currentNonce = res.data.nonce;
            eq.textContent = res.data.question || '? + ? = ?';
            input.disabled = false;
            confirmBtn.disabled = false;
            input.focus();
        }

        async function handleSubmit() {
            if (isSubmitting || isDisposed || !currentNonce) return;
            const rawVal = String(input.value || '').trim();
            if (!rawVal || isNaN(Number(rawVal))) {
                errEl.textContent = window.orxGateTr('captcha_enter_num', isRtl ? 'أدخل رقماً صحيحاً' : 'Please enter a valid number');
                return;
            }

            isSubmitting = true;
            confirmBtn.disabled = true;
            errEl.textContent = '';

            const res = await window.orxInvokeWorker('verify_captcha_answer', {
                nonce: currentNonce,
                target_action: actionName,
                answer: parseInt(rawVal, 10)
            });

            if (isDisposed) return;
            isSubmitting = false;

            if (res.ok && res.data && res.data.captcha_proof) {
                window.orxPendingCaptchaProof = res.data.captcha_proof;
                cleanup(true);
                return;
            }

            if (res.status === 423 || (res.data && res.data.code === 'CAPTCHA_LOCKED')) {
                startLockCountdown(res.data && res.data.remaining_sec ? res.data.remaining_sec : 30);
                return;
            }

            if (res.data && res.data.code === 'CAPTCHA_EXPIRED') {
                errEl.textContent = window.orxGateTr('captcha_expired_msg', isRtl ? 'انتهت صلاحية التحدي، جاري التحديث...' : 'Challenge expired. Loading a fresh challenge...');
                await loadChallenge();
                return;
            }

            confirmBtn.disabled = false;
            const attemptsLeft = (res.data && Number.isFinite(Number(res.data.attempts_left)))
                ? Number(res.data.attempts_left)
                : '';
            const wrongTpl = window.orxGateTr(
                'captcha_wrong_msg',
                isRtl ? 'إجابة غير صحيحة. المحاولات المتبقية: {left}' : 'Incorrect answer. Attempts left: {left}'
            );
            errEl.textContent = wrongTpl.replace('{left}', String(attemptsLeft));
            input.value = '';
            input.focus();
        }

        confirmBtn.addEventListener('click', handleSubmit);
        input.addEventListener('keydown', function (ev) {
            if (ev && ev.key === 'Enter') {
                ev.preventDefault();
                handleSubmit();
            }
        });
        cancelBtn.addEventListener('click', function () {
            window.orxPendingCaptchaProof = null;
            cleanup(false);
        });

        btnRow.appendChild(confirmBtn);
        btnRow.appendChild(cancelBtn);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(eq);
        card.appendChild(input);
        card.appendChild(lockTimerEl);
        card.appendChild(errEl);
        card.appendChild(btnRow);
        overlay.appendChild(card);
        document.body.appendChild(overlay);

        loadChallenge();
    });
};

window.guardRoyalAction = async function (actionName, optionalCallback) {
    if (!window.orxGateOpened) {
        return false;
    }

    if (typeof window.detectAutomationOrClockTamper === 'function') {
        const tamperReason = window.detectAutomationOrClockTamper();
        if (tamperReason) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxGateTr('conn_error', 'Security verification failed.'));
            }
            return false;
        }
    }

    if (!window.currentUser || !window.currentUser.tg_id) {
        return false;
    }

    window.orxPendingCaptchaProof = null;
    const protectedActions = ['start_mining', 'claim_mining', 'claim_reward'];
    if (protectedActions.indexOf(actionName) !== -1) {
        const captchaPassed = await window.requireRoyalCaptcha(actionName);
        if (!captchaPassed || !window.orxPendingCaptchaProof) {
            return false;
        }
    }

    if (typeof optionalCallback === 'function') {
        await optionalCallback(window.orxPendingCaptchaProof);
    }
    return true;
};

window.syncSavedUserLanguage = async function (userRecord) {
    try {
        const dicts = window.ORX_I18N || {};
        const rawLocal = localStorage.getItem('orx_lang_chosen');
        const localLang = (rawLocal && dicts[rawLocal]) ? rawLocal : null;
        const rawDb = userRecord && userRecord.lang ? String(userRecord.lang).trim().toLowerCase() : null;
        const dbLang = (rawDb && dicts[rawDb]) ? rawDb : null;
        const pendingSync = localStorage.getItem('orx_lang_pending_sync') === '1';

        const chosen = localLang || dbLang || 'en';
        const shouldPersistToServer = Boolean(localLang && (pendingSync || localLang !== dbLang));
        const persistMode = shouldPersistToServer ? true : ((localLang || dbLang) ? false : 'init');

        if (typeof window.setLanguage === 'function') {
            await window.setLanguage(chosen, persistMode);
        }
        if (typeof window.syncRoyalGateEnterLabel === 'function') {
            window.syncRoyalGateEnterLabel();
        }
    } catch (e) {}
};

window.ensureSmoothFullGateSequence = function () {
    if (typeof window.setupInteractiveRoyalGate === 'function') {
        window.setupInteractiveRoyalGate();
    }
};

if (typeof window.initTelegramEnvironment === 'function') {
    window.initTelegramEnvironment();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
        window.ensureSmoothFullGateSequence();
    });
} else {
    window.ensureSmoothFullGateSequence();
}
