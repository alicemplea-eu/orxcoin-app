// =========================================================================
// ORXcoin ($ORX) - Post-Gate Captcha & Action Guard (v4.8)
// Part 2/2: Royal Math Captcha + Start/Claim Guard + Language Sync
// =========================================================================

window.requireRoyalCaptcha = function (actionName) {
    return new Promise(function (resolve) {
        const now = Date.now();
        if (now < window.orxCaptchaCooldownUntil) {
            resolve(false);
            return;
        }

        const existing = document.getElementById('orxRoyalCaptchaModal');
        if (existing) existing.remove();

        const numA = Math.floor(Math.random() * 8) + 2;
        const numB = Math.floor(Math.random() * 7) + 2;
        const expected = numA + numB;
        let attemptsLeft = 3;
        const isRtl = document.documentElement.dir === 'rtl';

        const overlay = document.createElement('div');
        overlay.id = 'orxRoyalCaptchaModal';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(6,8,13,0.88);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:18px;';

        const card = document.createElement('div');
        card.style.cssText = 'width:100%;max-width:340px;background:rgba(14,19,30,0.96);border:1.5px solid #d4af37;border-radius:18px;padding:20px;text-align:center;color:#f8fafc;box-shadow:0 0 32px rgba(212,175,55,0.25);';

        const title = document.createElement('div');
        title.style.cssText = 'font-size:16px;font-weight:700;color:#f5d061;margin-bottom:8px;';
        title.textContent = isRtl ? 'التحقق الأمني الملكي' : 'Royal Security Check';

        const desc = document.createElement('div');
        desc.style.cssText = 'font-size:13px;color:#cbd5e1;margin-bottom:14px;';
        desc.textContent = isRtl ? 'أدخل ناتج العملية للمتابعة:' : 'Enter the result to continue:';

        const eq = document.createElement('div');
        eq.setAttribute('dir', 'ltr');
        eq.style.cssText = 'font-size:22px;font-weight:800;color:#ffffff;margin-bottom:12px;letter-spacing:1px;';
        eq.textContent = numA + ' + ' + numB + ' = ?';

        const input = document.createElement('input');
        input.type = 'number';
        input.inputMode = 'numeric';
        input.setAttribute('dir', 'ltr');
        input.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #d4af37;background:#090d16;color:#ffffff;font-size:18px;text-align:center;margin-bottom:10px;outline:none;';

        const errEl = document.createElement('div');
        errEl.style.cssText = 'min-height:18px;font-size:12px;color:#f87171;margin-bottom:10px;';

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:flex;gap:10px;';

        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'button';
        confirmBtn.style.cssText = 'flex:1;padding:10px;border:none;border-radius:10px;background:linear-gradient(135deg,#f5d061,#b8860b);color:#06080d;font-weight:800;font-size:14px;cursor:pointer;';
        confirmBtn.textContent = isRtl ? 'تحقق' : 'Verify';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.style.cssText = 'padding:10px 14px;border:1px solid rgba(212,175,55,0.45);border-radius:10px;background:transparent;color:#cbd5e1;font-size:13px;cursor:pointer;';
        cancelBtn.textContent = isRtl ? 'إلغاء' : 'Cancel';

        confirmBtn.addEventListener('click', async function () {
            const val = parseInt(input.value, 10);
            if (val === expected) {
                overlay.remove();
                resolve(true);
                return;
            }
            attemptsLeft -= 1;
            if (attemptsLeft <= 0) {
                window.orxCaptchaCooldownUntil = Date.now() + 30000;
                await window.logSecurityEvent('captcha_failed_lockout', actionName || 'unknown');
                overlay.remove();
                resolve(false);
                return;
            }
            errEl.textContent = isRtl
                ? ('إجابة غير صحيحة. المحاولات المتبقية: ' + attemptsLeft)
                : ('Incorrect answer. Attempts left: ' + attemptsLeft);
        });

        cancelBtn.addEventListener('click', function () {
            overlay.remove();
            resolve(false);
        });

        btnRow.appendChild(confirmBtn);
        btnRow.appendChild(cancelBtn);
        card.appendChild(title);
        card.appendChild(desc);
        card.appendChild(eq);
        card.appendChild(input);
        card.appendChild(errEl);
        card.appendChild(btnRow);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        input.focus();
    });
};

window.guardRoyalAction = async function (actionName) {
    if (!window.orxGateOpened) {
        return false;
    }

    const tamperReason = window.detectAutomationOrClockTamper();
    if (tamperReason) {
        window.orxFarmBlocked = true;
        await window.logSecurityEvent('anti_cheat_blocked', (actionName || '') + ':' + tamperReason);
        return false;
    }

    if (!window.currentUser || !window.currentUser.tg_id || !window.sbClient) {
        return false;
    }

    const deviceAllowed = await window.checkMultiAccountSecurity(window.currentUser);
    if (!deviceAllowed || window.orxFarmBlocked) {
        return false;
    }

    const protectedActions = ['start_mining', 'claim_mining', 'claim_reward'];
    if (protectedActions.indexOf(actionName) !== -1) {
        const captchaPassed = await window.requireRoyalCaptcha(actionName);
        if (!captchaPassed) {
            return false;
        }
    }

    return true;
};

window.syncSavedUserLanguage = async function (userRecord) {
    try {
        const localLang = localStorage.getItem('orx_lang_chosen');
        const dbLang = userRecord && userRecord.lang ? userRecord.lang : null;
        const tgUser = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe)
            ? window.Telegram.WebApp.initDataUnsafe.user
            : null;
        const tgLang = tgUser && tgUser.language_code ? tgUser.language_code.slice(0, 2).toLowerCase() : null;

        const chosen = localLang || dbLang || tgLang || 'en';
        if (typeof window.setLanguage === 'function') {
            await window.setLanguage(chosen, false);
        }
    } catch (e) {}
};

window.initTelegramEnvironment();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
        window.startRoyalGateSequence();
    });
} else {
    window.startRoyalGateSequence();
}
