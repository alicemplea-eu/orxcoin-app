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
            window._orxSharedCtx.resume().catch(function () {});
        }
    } catch (e) {}
};

window.playWelcomeSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted || window.orxWelcomeFinished) return;

    const players = window.getOrxAudioElements();
    window.unlockAudioContextSilently();

    try {
        if (!players.bgm.paused) players.bgm.pause();
        players.welcome.muted = false;
        players.welcome.volume = 0.85;

        const playPromise = players.welcome.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(function () {
                window.orxWelcomePlaying = true;
                window.orxAudioUnlocked = true;
            }).catch(function () {
                players.welcome.muted = true;
                players.welcome.play().then(function () {
                    window.orxWelcomePlaying = true;
                    setTimeout(function () {
                        if (!window.orxAudioMuted) {
                            players.welcome.muted = false;
                            players.welcome.volume = 0.85;
                        }
                    }, 120);
                }).catch(function () {
                    window.orxWelcomePlaying = false;
                });
            });
        }
    } catch (e) {
        window.orxWelcomePlaying = false;
    }
};
window.startBgmSafely = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted || window.orxWelcomePlaying) return;
    const players = window.getOrxAudioElements();
    try {
        players.bgm.muted = false;
        players.bgm.volume = 0.35;
        if (players.bgm.paused) {
            players.bgm.play().then(function () {
                window.orxAudioUnlocked = true;
            }).catch(function () {});
        }
    } catch (e) {}
};

window.playRewardSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    const players = window.getOrxAudioElements();
    try {
        players.reward.muted = false;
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
        if (!window.orxWelcomeFinished) {
            window.playWelcomeSound();
        } else {
            window.startBgmSafely();
        }
        window.playTaskTone();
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
