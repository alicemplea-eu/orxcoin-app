// =========================================================================
// ORXcoin ($ORX) - Double-Door Royal Gate & Strict Anti-Farm Security (v4.8)
// Part 1/2: Center-Split Gate + Device Hash + Anti-Sybil + Anti-Cheat
// =========================================================================

window.ORX_GATE_DURATION_MS = 7900;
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
        const tgUser = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe)
            ? window.Telegram.WebApp.initDataUnsafe.user
            : null;
        const tgLang = tgUser && tgUser.language_code ? tgUser.language_code.slice(0, 2).toLowerCase() : null;
        const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || tgLang || 'en';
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
    const welcomeEl = document.getElementById('welcomeAudio');
    const reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    let totalMs = window.ORX_GATE_DURATION_MS;
    if (!reducedMotion && welcomeEl && Number.isFinite(welcomeEl.duration) && welcomeEl.duration > 2) {
        totalMs = Math.round(welcomeEl.duration * 1000);
    }
    if (reducedMotion) {
        totalMs = 650;
    }

    const slideMs = Math.max(450, Math.round(totalMs * 0.93));
    const fadeDelayMs = Math.max(300, Math.round(totalMs * 0.91));
    const fadeDurationMs = Math.max(250, totalMs - fadeDelayMs + 120);

    // Synchronously unlock & start welcome track + continuous bronze slide SFX inside this user gesture
    if (typeof window.playRoyalGateAudioSequence === 'function') {
        window.playRoyalGateAudioSequence(slideMs);
    }

    if (!gate) {
        window.orxGateOpened = true;
        return;
    }

    gate.style.pointerEvents = 'none';
    gate.style.display = 'flex';
    gate.style.visibility = 'visible';
    gate.style.opacity = '1';

    if (!reducedMotion) {
        const slideCurve = 'cubic-bezier(0.26, 0.08, 0.16, 1)';
        gate.style.setProperty(
            'transition',
            'opacity ' + fadeDurationMs + 'ms ease ' + fadeDelayMs + 'ms, visibility ' + fadeDurationMs + 'ms ease ' + fadeDelayMs + 'ms, background 1400ms ease',
            'important'
        );
        gate.querySelectorAll('.gate-door').forEach(function (door) {
            door.style.setProperty('transition', 'transform ' + slideMs + 'ms ' + slideCurve, 'important');
        });
    }

    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            gate.classList.add('gate-doors-open');
            window.orxGateOpened = true;
        });
    });

    let finalized = false;
    const finalize = function () {
        if (finalized) return;
        finalized = true;
        document.body.classList.add('royal-gate-settled');
        window.completeRoyalGateOpening();
    };

    if (!reducedMotion && welcomeEl && !window.orxAudioMuted) {
        const onWelcomeEnd = function () {
            welcomeEl.removeEventListener('ended', onWelcomeEnd);
            const elapsed = Date.now() - window.orxGateStartedAt;
            if (elapsed >= fadeDelayMs) {
                setTimeout(finalize, 90);
            } else {
                setTimeout(finalize, Math.max(90, fadeDelayMs - elapsed + 160));
            }
        };
        welcomeEl.addEventListener('ended', onWelcomeEnd);
    }

    setTimeout(finalize, totalMs + 220);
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

    const gate = document.getElementById('royalGateOverlay');
    if (gate) {
        gate.classList.add('gate-doors-open');
        gate.style.pointerEvents = 'none';
        gate.style.opacity = '0';
        gate.style.visibility = 'hidden';
        gate.style.display = 'none';
        gate.setAttribute('aria-hidden', 'true');
    }

    if (typeof window.hideAudioUnlockPrompt === 'function') {
        window.hideAudioUnlockPrompt();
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
