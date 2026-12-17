// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) & Instant Auto-Audio Engine (v4.7)
// Part 1: Audio Engine & Global Error Banner
// =========================================================================

window.ORX_ADSGRAM_BLOCK_ID = '64453';
window.orxAudioMuted = false;
window.orxWelcomePlaying = false;
window.orxWelcomeFinished = false;
window.orxAudioUnlocked = false;

window.getOrxAudioElements = function () {
    return {
        welcome: document.getElementById('welcomeAudio') || window._orxWelcomeFallback || (window._orxWelcomeFallback = new Audio('welcome.mp3')),
        bgm: document.getElementById('bgmAudio') || window._orxBgmFallback || (window._orxBgmFallback = new Audio('bgm.mp3')),
        reward: document.getElementById('rewardAudio') || window._orxRewardFallback || (window._orxRewardFallback = new Audio('reward.mp3'))
    };
};

window.syncAudioToggleButton = function () {
    const btn = document.getElementById('audioToggleBtn');
    if (btn) {
        btn.innerHTML = window.orxAudioMuted ? '🔇' : '🔊';
        btn.classList.toggle('muted', window.orxAudioMuted);
        btn.setAttribute('aria-pressed', window.orxAudioMuted ? 'false' : 'true');
    }
};

window.initRoyalAudio = function () {
    try {
        const players = window.getOrxAudioElements();
        players.welcome.volume = 0.85;
        players.bgm.loop = true;
        players.bgm.volume = 0.35;
        players.reward.volume = 0.90;

        if (!window.orxAudioMuted) {
            players.welcome.muted = false;
            players.bgm.muted = false;
            players.reward.muted = false;
        }

        if (!players.welcome._orxBound) {
            players.welcome.addEventListener('ended', function () {
                window.orxWelcomePlaying = false;
                window.orxWelcomeFinished = true;
                window.startBgmSafely();
            });
            players.welcome._orxBound = true;
        }
        try {
            if (players.welcome.preload !== 'auto') players.welcome.preload = 'auto';
            if (players.bgm.preload !== 'auto') players.bgm.preload = 'auto';
        } catch (e) {}
        window.syncAudioToggleButton();
    } catch (e) {}
};

window.orxGateAudioPlayed = false;
window.orxAudioBlocked = false;
window._orxDoorSoundLastPlayedAt = 0;

window.unlockAudioContextSilently = function () {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !window._orxSharedCtx) {
            window._orxSharedCtx = new AudioCtx();
        }
        if (window._orxSharedCtx && window._orxSharedCtx.state === 'suspended') {
            return window._orxSharedCtx.resume().catch(function () {});
        }
        return Promise.resolve();
    } catch (e) {
        return Promise.resolve();
    }
};

window.showAudioUnlockPrompt = function () {
    // Only display audio recovery prompt after gate has already opened
    if (window.orxAudioMuted || window.orxAudioUnlocked || !window.orxGateOpened) return;
    const bar = document.getElementById('royalAudioUnlockBar');
    const lbl = document.getElementById('royalAudioUnlockLabel');
    if (lbl) {
        const isRtl = document.documentElement.dir === 'rtl';
        lbl.textContent = isRtl ? 'اضغط لتفعيل الصوت الملكي' : 'Tap to enable Royal Sound';
    }
    if (bar) bar.classList.add('visible');
};

window.hideAudioUnlockPrompt = function () {
    const bar = document.getElementById('royalAudioUnlockBar');
    if (bar) bar.classList.remove('visible');
};

function scheduleRoyalDoorSlideSynth(ctx, slideDurationMs) {
    if (!ctx || ctx.state !== 'running' || window.orxAudioMuted) return;
    const nowMs = Date.now();
    if (nowMs - (window._orxDoorSoundLastPlayedAt || 0) < 2500) return;
    window._orxDoorSoundLastPlayedAt = nowMs;

    const durSec = Math.max(2.0, Math.min(9.0, (slideDurationMs || 7450) / 1000));
    const now = ctx.currentTime;

    // 1. Resonant heavy palace bronze & stone door slide rumble harmonized across the full opening
    const oscLow = ctx.createOscillator();
    const gainLow = ctx.createGain();
    oscLow.type = 'triangle';
    oscLow.frequency.setValueAtTime(76, now);
    oscLow.frequency.exponentialRampToValueAtTime(52, now + durSec * 0.45);
    oscLow.frequency.exponentialRampToValueAtTime(36, now + durSec);
    gainLow.gain.setValueAtTime(0.001, now);
    gainLow.gain.linearRampToValueAtTime(0.085, now + 0.45);
    gainLow.gain.linearRampToValueAtTime(0.055, now + durSec * 0.72);
    gainLow.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    oscLow.connect(gainLow);
    gainLow.connect(ctx.destination);
    oscLow.start(now);
    oscLow.stop(now + durSec + 0.05);

    // 2. Subtle warm royal brass & crystal shimmer chord peaking during gate swell & fading gently at settle
    [220, 329.63, 440].forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const startOffset = now + 0.12 + i * 0.18;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startOffset);
        g.gain.setValueAtTime(0.0004, startOffset);
        g.gain.linearRampToValueAtTime(0.022, startOffset + 1.1);
        g.gain.linearRampToValueAtTime(0.014, now + durSec * 0.75);
        g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(startOffset);
        osc.stop(now + durSec + 0.05);
    });
}

window.playRoyalGateDoorSound = function (slideDurationMs) {
    if (window.orxAudioMuted) return;
    try {
        const resumePromise = window.unlockAudioContextSilently();
        const ctx = window._orxSharedCtx;
        if (!ctx) return;
        if (ctx.state === 'running') {
            scheduleRoyalDoorSlideSynth(ctx, slideDurationMs);
        } else if (resumePromise && typeof resumePromise.then === 'function') {
            resumePromise.then(function () {
                scheduleRoyalDoorSlideSynth(ctx, slideDurationMs);
            }).catch(function () {});
        }
    } catch (e) {}
};

window.playRoyalGateAudioSequence = function (slideDurationMs) {
    if (window.orxAudioMuted || window.orxGateAudioPlayed) return;
    window.initRoyalAudio();
    window.playRoyalGateDoorSound(slideDurationMs);
    window.playWelcomeSound();
};

window.unlockRoyalAudioFromPrompt = function () {
    window.orxAudioMuted = false;
    window.orxAudioBlocked = false;
    window.unlockAudioContextSilently();
    window.hideAudioUnlockPrompt();

    if (!window.orxWelcomeFinished) {
        window.playRoyalGateDoorSound(7450);
        window.playWelcomeSound();
    } else {
        window.startBgmSafely();
    }
    window.syncAudioToggleButton();
};

window.playWelcomeSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted || window.orxWelcomeFinished || window.orxWelcomePlaying) return;

    const players = window.getOrxAudioElements();
    window.unlockAudioContextSilently();

    try {
        if (!players.bgm.paused) players.bgm.pause();
        players.welcome.muted = false;
        players.welcome.volume = 0.72;
        try {
            if (players.welcome.paused) players.welcome.currentTime = 0;
        } catch (e) {}

        const playPromise = players.welcome.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(function () {
                window.orxWelcomePlaying = true;
                window.orxAudioUnlocked = true;
                window.orxGateAudioPlayed = true;
                window.orxAudioBlocked = false;
                window.hideAudioUnlockPrompt();
            }).catch(function () {
                window.orxWelcomePlaying = false;
                window.orxAudioBlocked = true;
                window.showAudioUnlockPrompt();
            });
        } else {
            window.orxWelcomePlaying = true;
            window.orxAudioUnlocked = true;
            window.orxGateAudioPlayed = true;
            window.hideAudioUnlockPrompt();
        }
    } catch (e) {
        window.orxWelcomePlaying = false;
        window.orxAudioBlocked = true;
        window.showAudioUnlockPrompt();
    }
};
window.startBgmSafely = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted || window.orxWelcomePlaying) return;
    const players = window.getOrxAudioElements();
    try {
        players.bgm.muted = false;
        players.bgm.volume = 0.28;
        if (players.bgm.paused) {
            players.bgm.play().then(function () {
                window.orxAudioUnlocked = true;
                window.orxAudioBlocked = false;
                window.hideAudioUnlockPrompt();
            }).catch(function () {
                window.orxAudioBlocked = true;
                window.showAudioUnlockPrompt();
            });
        } else {
            window.orxAudioUnlocked = true;
            window.hideAudioUnlockPrompt();
        }
    } catch (e) {}
};

window.playRewardSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    const players = window.getOrxAudioElements();
    try {
        players.reward.muted = false;
        players.reward.volume = 0.72;
        players.reward.currentTime = 0;
        players.reward.play().catch(function () {});
    } catch (e) {}
};

window.playTaskTone = function () {
    if (window.orxAudioMuted) return;
    try {
        window.unlockAudioContextSilently();
        const ctx = window._orxSharedCtx;
        if (!ctx) return;
        const now = ctx.currentTime;
        [587.33, 880.00].forEach(function (freq, idx) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.09);
            gain.gain.setValueAtTime(0.001, now + idx * 0.09);
            gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.28);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.09);
            osc.stop(now + idx * 0.09 + 0.30);
        });
    } catch (e) {}
};

window.toggleRoyalAudio = function () {
    window.initRoyalAudio();
    window.orxAudioMuted = !window.orxAudioMuted;
    const players = window.getOrxAudioElements();

    Object.keys(players).forEach(function (key) {
        const p = players[key];
        if (p) {
            p.muted = window.orxAudioMuted;
            if (window.orxAudioMuted && !p.paused) p.pause();
        }
    });

    if (!window.orxAudioMuted) {
        window.hideAudioUnlockPrompt();
        if (!window.orxWelcomeFinished) {
            window.playWelcomeSound();
        } else {
            window.startBgmSafely();
        }
        window.playTaskTone();
    } else {
        window.hideAudioUnlockPrompt();
    }

    window.syncAudioToggleButton();
};

window.showRoyalError = function (msg) {
    const t = window.t || ((k, f) => f || k);
    const text = msg || t('action_failed_error', 'Action could not be completed. Please try again.');

    let banner = document.getElementById('orxGlobalErrorBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'orxGlobalErrorBanner';
        banner.className = 'royal-error-toast';
        document.body.appendChild(banner);
    }

    banner.textContent = '⚠️ ' + text;
    banner.classList.add('show');

    clearTimeout(window.orxErrorTimer);
    window.orxErrorTimer = setTimeout(function () {
        banner.classList.remove('show');
    }, 4000);
};
