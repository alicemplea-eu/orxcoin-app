// =========================================================================
// ORXcoin ($ORX) - Double-Door Royal Gate & Anti-Tamper Security (v6.3)
// Part 1/2: 8000ms Center-Split Gate + Device Fingerprint + Telegram Guard
// =========================================================================

window.ORX_GATE_DURATION_MS = 8000;
window.orxGateOpened = false;
window.orxGateSettled = false;
window.orxGateSequenceStarted = false;
window.orxGateStartedAt = 0;
window.orxFarmBlocked = false;
window.orxReferralRestricted = false;
window.orxBootPerfMs = (window.performance && typeof window.performance.now === 'function')
    ? window.performance.now()
    : 0;
window.orxBootEpochMs = Date.now();
window.orxCaptchaCooldownUntil = 0;

window.ORX_GATE_LABELS = {
    en: { action: 'Tap to Enter', brand: 'ORX WORLD', dir: 'ltr' },
    ar: { action: 'اضغط لدخول عالم', brand: 'ORX', dir: 'rtl' },
    fa: { action: 'برای ورود به دنیای', brand: 'ORX', dir: 'rtl' },
    ru: { action: 'Нажмите, чтобы войти в мир', brand: 'ORX', dir: 'ltr' },
    tr: { action: 'Dünyasına Girmek İçin Dokun', brand: 'ORX', dir: 'ltr' },
    fr: { action: 'Appuyez pour entrer dans l’univers', brand: 'ORX', dir: 'ltr' },
    es: { action: 'Toca para entrar al mundo', brand: 'ORX', dir: 'ltr' },
    de: { action: 'Tippen, um einzutreten in', brand: 'ORX', dir: 'ltr' },
    hi: { action: 'प्रवेश करने के लिए टैप करें', brand: 'ORX', dir: 'ltr' },
    zh: { action: '点击进入世界', brand: 'ORX', dir: 'ltr' },
    pt: { action: 'Toque para entrar no mundo', brand: 'ORX', dir: 'ltr' }
};

window.syncRoyalGateEnterLabel = function () {
    try {
        const lbl = document.getElementById('royalGateEnterLabel');
        const wrap = document.getElementById('royalGateLabelWrap');
        const brandEl = document.querySelector('#royalGateBrandSub .royal-gate-brand-word');
        const btn = document.getElementById('royalGateEnterBtn');
        if (!lbl) return;
        const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
        const cfg = window.ORX_GATE_LABELS[lang] || window.ORX_GATE_LABELS.en;
        lbl.textContent = cfg.action;
        lbl.setAttribute('dir', cfg.dir || 'ltr');
        if (wrap) wrap.setAttribute('dir', cfg.dir || 'ltr');
        if (brandEl) brandEl.textContent = cfg.brand || 'ORX';
        if (btn) btn.setAttribute('aria-label', cfg.action + ' ' + (cfg.brand || 'ORX'));
    } catch (e) {}
};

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
            return hashArray.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 32);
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

window.logSecurityEvent = async function () {
    return false;
};

window.initTelegramEnvironment = function () {
    try {
        if (window.Telegram && window.Telegram.WebApp) {
            const tg = window.Telegram.WebApp;
            const supports = function (ver) {
                return typeof tg.isVersionAtLeast === 'function' && tg.isVersionAtLeast(ver);
            };
            if (typeof tg.ready === 'function') tg.ready();
            if (typeof tg.expand === 'function') tg.expand();
            if (supports('6.2') && typeof tg.enableClosingConfirmation === 'function') {
                tg.enableClosingConfirmation();
            }
            if (supports('7.7') && typeof tg.disableVerticalSwipes === 'function') {
                tg.disableVerticalSwipes();
            }
            if (supports('6.1') && typeof tg.setHeaderColor === 'function') {
                tg.setHeaderColor('#02050d');
            }
            if (supports('6.1') && typeof tg.setBackgroundColor === 'function') {
                tg.setBackgroundColor('#02050d');
            }
        }
    } catch (e) {}
};

window.startRoyalGateSequence = function () {
    if (window.orxGateSequenceStarted || window.orxGateOpened) return;
    window.orxGateSequenceStarted = true;
    window.orxGateStartedAt = Date.now();

    const gate = document.getElementById('royalGateOverlay');
    const reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    const totalMs = reducedMotion ? 250 : window.ORX_GATE_DURATION_MS;
    const fadeDelayMs = totalMs;
    const fadeDurationMs = reducedMotion ? 200 : 400;

    if (!gate) {
        if (typeof window.playRoyalGateAudioSequence === 'function') {
            window.playRoyalGateAudioSequence();
        }
        window.orxGateOpened = true;
        return;
    }

    gate.style.pointerEvents = 'none';
    gate.style.display = 'flex';
    gate.style.visibility = 'visible';
    gate.style.opacity = '1';
    gate.style.setProperty('background', 'transparent', 'important');

    const slideCurve = 'cubic-bezier(0.45, 0.05, 0.55, 0.95)';
    gate.style.setProperty(
        'transition',
        'opacity ' + fadeDurationMs + 'ms ease ' + fadeDelayMs + 'ms, visibility ' + fadeDurationMs + 'ms ease ' + fadeDelayMs + 'ms',
        'important'
    );
    gate.querySelectorAll('.gate-door').forEach(function (door) {
        door.style.setProperty('transition', 'transform ' + totalMs + 'ms ' + slideCurve, 'important');
    });

    let finalized = false;
    const finalize = function () {
        if (finalized) return;
        finalized = true;
        if (document.body && document.body.classList) {
            document.body.classList.add('royal-gate-settled');
        }
        window.completeRoyalGateOpening();
    };

    let visualStarted = false;
    const beginVisualGateOpen = function () {
        if (visualStarted) return;
        visualStarted = true;
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                gate.classList.add('gate-doors-open');
                window.orxGateOpened = true;
            });
        });
        setTimeout(finalize, totalMs + fadeDurationMs + 40);
    };

    if (typeof window.playRoyalGateAudioSequence === 'function') {
        window.playRoyalGateAudioSequence(beginVisualGateOpen);
        setTimeout(beginVisualGateOpen, 650);
    } else {
        beginVisualGateOpen();
    }
};

window.setupInteractiveRoyalGate = function () {
    const gate = document.getElementById('royalGateOverlay');
    const enterBtn = document.getElementById('royalGateEnterBtn');
    window.syncRoyalGateEnterLabel();

    if (!gate) {
        window.orxGateOpened = true;
        return;
    }
    if (window.orxGateSequenceStarted || window.orxGateOpened) return;

    gate.style.display = 'flex';
    gate.style.opacity = '1';
    gate.style.visibility = 'visible';
    gate.style.pointerEvents = 'auto';

    const triggerEnter = function (ev) {
        if (ev && ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
        if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        window.startRoyalGateSequence();
    };

    if (!gate._orxBound) {
        gate.addEventListener('click', triggerEnter);
        gate.addEventListener('keydown', triggerEnter);
        if (enterBtn) {
            enterBtn.addEventListener('click', function (ev) {
                if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
                triggerEnter(ev);
            });
        }
        gate._orxBound = true;
    }
};

window.completeRoyalGateOpening = function () {
    window.orxGateOpened = true;
    window.orxGateSettled = true;
    if (document.body && document.body.classList) {
        document.body.classList.add('royal-gate-settled');
    }

    const gate = document.getElementById('royalGateOverlay');
    if (gate) {
        gate.classList.add('gate-doors-open');
        gate.style.pointerEvents = 'none';
        gate.style.opacity = '0';
        gate.style.visibility = 'hidden';
        gate.style.display = 'none';
        gate.setAttribute('aria-hidden', 'true');
    }

    if (window.orxAudioBlocked && !window.orxAudioMuted && !window.orxAudioUnlocked && typeof window.showAudioUnlockPrompt === 'function') {
        window.showAudioUnlockPrompt();
    } else if (typeof window.hideAudioUnlockPrompt === 'function') {
        window.hideAudioUnlockPrompt();
    }

    if (window._orxDeferredErrorMsg && typeof window.showRoyalError === 'function') {
        const deferredErr = window._orxDeferredErrorMsg;
        window._orxDeferredErrorMsg = null;
        window.showRoyalError(deferredErr);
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

// Fair household handling: server computes risk score & referral_bonus_hold without banning miners
window.checkMultiAccountSecurity = async function (userRecord) {
    try {
        const noticeBox = document.getElementById('securityNoticeBanner');
        const holdReferrals = Boolean(userRecord && (userRecord.referral_bonus_hold || userRecord.referral_restricted));
        window.orxFarmBlocked = false;
        window.orxReferralRestricted = holdReferrals;
        if (noticeBox) {
            noticeBox.style.display = holdReferrals ? 'flex' : 'none';
        }
        return true;
    } catch (e) {
        window.orxFarmBlocked = false;
        return true;
    }
};
