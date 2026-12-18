// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) & Royal Audio Feedback Engine (v6.4)
// Part 1: Gate Welcome Fanfare, BGM, Reward Audio, Task Tone & Error Banner
// =========================================================================

window.ORX_ADSGRAM_BLOCK_ID = '64453';
window.orxAudioMuted = false;
window.orxAudioUnlocked = false;
window.orxAudioBlocked = false;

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
        players.welcome.loop = false;
        players.welcome.volume = 0.88;
        players.bgm.loop = true;
        players.bgm.volume = 0.28;
        players.reward.volume = 0.85;

        if (!window.orxAudioMuted) {
            players.welcome.muted = false;
            players.bgm.muted = false;
            players.reward.muted = false;
        }

        try {
            if (players.bgm.preload !== 'auto') players.bgm.preload = 'auto';
        } catch (e) {}
        window.syncAudioToggleButton();
    } catch (e) {}
};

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

window.unlockRoyalAudioFromPrompt = function () {
    window.orxAudioMuted = false;
    window.orxAudioBlocked = false;
    window.unlockAudioContextSilently();
    window.hideAudioUnlockPrompt();
    window.startBgmSafely();
    window.syncAudioToggleButton();
};

window.playRoyalGateAudioSequence = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    window.unlockAudioContextSilently();
    const players = window.getOrxAudioElements();
    try {
        players.welcome.muted = false;
        players.welcome.volume = 0.88;
        players.welcome.currentTime = 0;
        const wPlay = players.welcome.play();
        if (wPlay && typeof wPlay.then === 'function') {
            wPlay.then(function () {
                window.orxAudioUnlocked = true;
                window.orxAudioBlocked = false;
                window.hideAudioUnlockPrompt();
            }).catch(function () {});
        }
    } catch (e) {}

    // Unlock and start looping BGM inside the same user tap gesture for Telegram WebView
    try {
        players.bgm.muted = false;
        players.bgm.volume = 0.20;
        if (players.bgm.paused) {
            const bPlay = players.bgm.play();
            if (bPlay && typeof bPlay.then === 'function') {
                bPlay.then(function () {
                    window.orxAudioUnlocked = true;
                    window.orxAudioBlocked = false;
                    window.hideAudioUnlockPrompt();
                }).catch(function () {
                    window.orxAudioBlocked = true;
                });
            }
        }
        players.welcome.onended = function () {
            if (!window.orxAudioMuted && players.bgm) {
                players.bgm.volume = 0.28;
            }
        };
    } catch (e) {}
    window.syncAudioToggleButton();
};

window.startBgmSafely = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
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
        window.startBgmSafely();
        window.playTaskTone();
    } else {
        window.hideAudioUnlockPrompt();
    }

    window.syncAudioToggleButton();
};

window.showRoyalError = function (msg) {
    const t = window.t || function (k, f) { return f || k; };
    const text = msg || t('action_failed_error', 'Action could not be completed. Please try again.');

    let banner = document.getElementById('orxGlobalErrorBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'orxGlobalErrorBanner';
        banner.className = 'royal-error-toast';
        document.body.appendChild(banner);
    }

    banner.textContent = '⚠️ ' + String(text).replace(/<[^>]*>/g, '');
    banner.classList.add('show');

    clearTimeout(window.orxErrorTimer);
    window.orxErrorTimer = setTimeout(function () {
        banner.classList.remove('show');
    }, 4000);
};
