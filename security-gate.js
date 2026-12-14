// =========================================================================
// ORXcoin ($ORX) - Double-Door Royal Gate & Anti-Sybil Security (v4.6)
// Immediate Slow 8.5s Center-Split Gate Opening + Instant Welcome Audio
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
            if (typeof tg.expand === 'function') tg.expand();
            if (typeof tg.enableClosingConfirmation === 'function') tg.enableClosingConfirmation();
            if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#06080d');
            if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#06080d');
        }
    } catch (e) {}
};

window.bootInstantWelcomeAudio = function () {
    try {
        const welcomeEl = document.getElementById('welcomeAudio');
        if (!welcomeEl) return;
        welcomeEl.muted = false;
        welcomeEl.volume = 1.0;
        welcomeEl.currentTime = 0;
        window.orxWelcomePlaying = true;
        window.orxWelcomeFinished = false;

        const playPromise = welcomeEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(function () {
                const unlockOnce = function () {
                    if (!window.orxGateOpened && welcomeEl.paused) {
                        welcomeEl.muted = false;
                        welcomeEl.play().catch(function () {});
                    }
                    document.removeEventListener('touchstart', unlockOnce);
                    document.removeEventListener('pointerdown', unlockOnce);
                    document.removeEventListener('click', unlockOnce);
                };
                document.addEventListener('touchstart', unlockOnce, { passive: true });
                document.addEventListener('pointerdown', unlockOnce, { passive: true });
                document.addEventListener('click', unlockOnce, { passive: true });
            });
        }
    } catch (e) {}
};
window.startRoyalGateSequence = function () {
    const gate = document.getElementById('royalGateOverlay');

    if (!gate) {
        window.orxGateOpened = true;
        if (typeof window.startBgmSafely === 'function') window.startBgmSafely();
        return;
    }

    window.bootInstantWelcomeAudio();
    if (typeof window.playWelcomeSound === 'function') {
        window.playWelcomeSound();
    }

    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            gate.classList.add('gate-doors-open');
        });
    });

    setTimeout(function () {
        window.completeRoyalGateOpening();
    }, window.ORX_GATE_DURATION_MS);
};

window.completeRoyalGateOpening = function () {
    if (window.orxGateOpened) return;
    window.orxGateOpened = true;

    const gate = document.getElementById('royalGateOverlay');
    if (gate) {
        gate.style.display = 'none';
    }

    const welcomeEl = document.getElementById('welcomeAudio');
    if (welcomeEl && !welcomeEl.paused) {
        welcomeEl.pause();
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
            if (noticeBox) noticeBox.style.display = 'flex';
        } else {
            window.orxReferralRestricted = false;
            if (noticeBox) noticeBox.style.display = 'none';
        }
    } catch (e) {}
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
