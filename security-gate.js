// =========================================================================
// ORXcoin ($ORX) - Royal Gate Synchronizer & Anti-Sybil Security (v4.5)
// 8.5s Gate Opening synced with welcome.mp3 + Device Fingerprint + Telegram Init
// =========================================================================

window.ORX_GATE_DURATION_MS = 8500;
window.orxGateOpened = false;

window.computeRoyalDeviceHash = async function () {
    try {
        const raw = [
            navigator.userAgent || '',
            navigator.language || '',
            screen.width + 'x' + screen.height,
            screen.colorDepth || '',
            Intl.DateTimeFormat().resolvedOptions().timeZone || '',
            navigator.hardwareConcurrency || '4'
        ].join('|');

        if (window.crypto && window.crypto.subtle) {
            const encoder = new TextEncoder();
            const data = encoder.encode(raw);
            const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
        }
        let h = 0;
        for (let i = 0; i < raw.length; i++) {
            h = ((h << 5) - h) + raw.charCodeAt(i);
            h |= 0;
        }
        return 'orx_dev_' + Math.abs(h).toString(16);
    } catch (e) {
        return 'orx_dev_default';
    }
};

window.initTelegramEnvironment = function () {
    try {
        if (window.Telegram && window.Telegram.WebApp) {
            const tg = window.Telegram.WebApp;
            tg.ready();
            if (typeof tg.expand === 'function') {
                tg.expand();
            }
            if (typeof tg.enableClosingConfirmation === 'function') {
                tg.enableClosingConfirmation();
            }
            if (typeof tg.setHeaderColor === 'function') {
                tg.setHeaderColor('#090b10');
            }
            if (typeof tg.setBackgroundColor === 'function') {
                tg.setBackgroundColor('#090b10');
            }
        }
    } catch (e) {
        console.warn('Telegram WebApp init warning:', e);
    }
};

window.startRoyalGateSequence = function () {
    const gate = document.getElementById('royalGateOverlay');
    const fill = document.getElementById('royalGateProgressFill');
    const pctText = document.getElementById('royalGatePercent');
    const enterBtn = document.getElementById('royalGateEnterBtn');

    if (!gate) {
        window.orxGateOpened = true;
        if (typeof window.startBgmSafely === 'function') window.startBgmSafely();
        return;
    }

    if (typeof window.playWelcomeSound === 'function') {
        window.playWelcomeSound();
    }

    const startTime = Date.now();
    const duration = window.ORX_GATE_DURATION_MS;

    const timer = setInterval(function () {
        const elapsed = Date.now() - startTime;
        const ratio = Math.min(1, elapsed / duration);
        const percent = Math.floor(ratio * 100);

        if (fill) fill.style.width = percent + '%';
        if (pctText) pctText.textContent = percent + '%';

        if (ratio >= 1) {
            clearInterval(timer);
            window.completeRoyalGateOpening();
        }
    }, 80);

    gate.addEventListener('click', function () {
        if (typeof window.playWelcomeSound === 'function' && !window.orxWelcomePlaying && !window.orxWelcomeFinished) {
            window.playWelcomeSound();
        }
    }, { once: true });

    if (enterBtn) {
        enterBtn.style.display = 'none';
    }
};

window.completeRoyalGateOpening = function () {
    if (window.orxGateOpened) return;
    window.orxGateOpened = true;

    const gate = document.getElementById('royalGateOverlay');
    if (gate) {
        gate.classList.add('gate-opening-anim');
        setTimeout(function () {
            gate.style.display = 'none';
        }, 700);
    }

    window.orxWelcomePlaying = false;
    window.orxWelcomeFinished = true;
    if (typeof window.startBgmSafely === 'function') {
        window.startBgmSafely();
    }
};
window.checkMultiAccountSecurity = async function (userRecord) {
    try {
        if (!window.sbClient || !userRecord || !userRecord.tg_id) return;
        const devHash = await window.computeRoyalDeviceHash();

        if (!userRecord.device_hash || userRecord.device_hash !== devHash) {
            await window.sbClient
                .from('users')
                .update({ device_hash: devHash })
                .eq('tg_id', userRecord.tg_id);
            userRecord.device_hash = devHash;
        }

        const { count, error } = await window.sbClient
            .from('users')
            .select('tg_id', { count: 'exact', head: true })
            .eq('device_hash', devHash);

        const noticeBox = document.getElementById('securityNoticeBanner');
        if (!error && typeof count === 'number' && count > 2) {
            window.orxReferralRestricted = true;
            if (noticeBox) {
                noticeBox.style.display = 'flex';
            }
        } else {
            window.orxReferralRestricted = false;
            if (noticeBox) {
                noticeBox.style.display = 'none';
            }
        }
    } catch (e) {
        console.warn('Security check skipped:', e);
    }
};

window.syncSavedUserLanguage = async function (userRecord) {
    try {
        const localLang = localStorage.getItem('orx_lang_chosen');
        const dbLang = userRecord && userRecord.lang ? userRecord.lang : null;
        const tgLang = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user)
            ? window.Telegram.WebApp.initDataUnsafe.user.language_code
            : null;

        const chosen = localLang || dbLang || (tgLang ? tgLang.slice(0, 2).toLowerCase() : 'en');
        if (typeof window.setLanguage === 'function') {
            window.setLanguage(chosen, false);
        }
    } catch (e) {
        console.warn('Language sync warning:', e);
    }
};

document.addEventListener('DOMContentLoaded', function () {
    window.initTelegramEnvironment();
    window.startRoyalGateSequence();
});
