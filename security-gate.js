// =========================================================================
// ORXcoin ($ORX) - Double-Door Royal Gate & Strict Anti-Farm Security (v4.8)
// Part 1/2: Center-Split Gate + Device Hash + Anti-Sybil + Anti-Cheat
// =========================================================================

window.ORX_GATE_DURATION_MS = 3900;
window.orxGateOpened = false;
window.orxGateSequenceStarted = false;
window.orxGateStartedAt = 0;
window.orxFarmBlocked = false;
window.orxReferralRestricted = false;
window.orxBootPerfMs = (window.performance && typeof window.performance.now === 'function')
    ? window.performance.now()
    : 0;
window.orxBootEpochMs = Date.now();
window.orxCaptchaCooldownUntil = 0;

window.computeRoyalDeviceHash = async function () {
    try {
        const raw = [
            navigator.userAgent || '',
            navigator.language || '',
            screen.width + 'x' + screen.height,
            screen.colorDepth || '',
            Intl.DateTimeFormat().resolvedOptions().timeZone || '',
            navigator.hardwareConcurrency || '4',
            navigator.deviceMemory || '0',
            navigator.maxTouchPoints || '0'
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

window.logSecurityEvent = async function (eventType, details) {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const devHash = await window.computeRoyalDeviceHash();
        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action: eventType,
            details: String(details || '') + ' | dev:' + devHash
        });
    } catch (e) {}
};

window.initTelegramEnvironment = function () {
    try {
        if (window.Telegram && window.Telegram.WebApp) {
            const tg = window.Telegram.WebApp;
            tg.ready();
            if (typeof tg.expand === 'function') tg.expand();
            if (typeof tg.enableClosingConfirmation === 'function') tg.enableClosingConfirmation();
            if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
            if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#06080d');
            if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#06080d');
        }
    } catch (e) {}
};

window.startRoyalGateSequence = function () {
    if (window.orxGateSequenceStarted || window.orxGateOpened) return;
    window.orxGateSequenceStarted = true;
    window.orxGateStartedAt = Date.now();

    const gate = document.getElementById('royalGateOverlay');
    if (!gate) {
        window.orxGateOpened = true;
        if (typeof window.playRoyalGateAudioSequence === 'function') {
            window.playRoyalGateAudioSequence();
        } else if (typeof window.startBgmSafely === 'function') {
            window.startBgmSafely();
        }
        return;
    }

    gate.style.pointerEvents = 'none';
    gate.style.display = 'flex';
    gate.style.opacity = '1';
    gate.style.visibility = 'visible';

    const reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    const totalMs = reducedMotion ? 550 : window.ORX_GATE_DURATION_MS;

    // Trigger visual split and entrance door + welcome audio in the exact same animation frame
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            gate.classList.add('gate-doors-open');
            window.orxGateOpened = true;
            if (typeof window.playRoyalGateAudioSequence === 'function') {
                window.playRoyalGateAudioSequence();
            }
        });
    });

    setTimeout(function () {
        document.body.classList.add('royal-gate-settled');
    }, Math.max(400, totalMs - 150));

    setTimeout(function () {
        window.completeRoyalGateOpening();
    }, totalMs + 650);
};

window.completeRoyalGateOpening = function () {
    window.orxGateOpened = true;

    const gate = document.getElementById('royalGateOverlay');
    if (gate) {
        gate.classList.add('gate-doors-open');
        gate.style.pointerEvents = 'none';
        gate.style.opacity = '0';
        gate.style.visibility = 'hidden';
        gate.style.display = 'none';
        gate.setAttribute('aria-hidden', 'true');
    }

    if (typeof window.playRoyalGateAudioSequence === 'function' && !window.orxGateAudioPlayed && !window.orxWelcomePlaying) {
        window.playRoyalGateAudioSequence();
    } else if (typeof window.startBgmSafely === 'function') {
        window.startBgmSafely();
    }
};

window.detectAutomationOrClockTamper = function () {
    if (navigator.webdriver === true) {
        return 'webdriver_detected';
    }
    if (window._phantom || window.__nightmare || window.callPhantom) {
        return 'headless_browser_detected';
    }
    if (window.performance && typeof window.performance.now === 'function' && window.orxBootPerfMs > 0) {
        const elapsedPerf = window.performance.now() - window.orxBootPerfMs;
        const elapsedWall = Date.now() - window.orxBootEpochMs;
        if (Math.abs(elapsedWall - elapsedPerf) > 120000) {
            return 'clock_drift_detected';
        }
    }
    return null;
};

window.checkMultiAccountSecurity = async function (userRecord) {
    try {
        if (!window.sbClient || !userRecord || !userRecord.tg_id) return false;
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
        if (!error && typeof count === 'number' && count > 1) {
            window.orxFarmBlocked = true;
            window.orxReferralRestricted = true;
            if (noticeBox) noticeBox.style.display = 'flex';
            await window.logSecurityEvent('multi_account_blocked', 'count=' + count);
            return false;
        }

        window.orxFarmBlocked = false;
        window.orxReferralRestricted = false;
        if (noticeBox) noticeBox.style.display = 'none';
        return true;
    } catch (e) {
        return false;
    }
};
