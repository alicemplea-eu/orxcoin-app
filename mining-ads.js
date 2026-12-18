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
            if (players.welcome.preload !== 'auto') players.welcome.preload = 'auto';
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
    const gate = document.getElementById('royalGateOverlay');
    const gateSettled = !gate || (gate.style && gate.style.display === 'none') || Boolean(window.orxGateSettled);
    if (window.orxAudioMuted || window.orxAudioUnlocked || !gateSettled) return;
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

window.clearOrxAudioTimers = function () {
    if (window._orxBgmFadeTimer) {
        clearInterval(window._orxBgmFadeTimer);
        window._orxBgmFadeTimer = null;
    }
    if (window._orxWelcomeFadeDelayTimer) {
        clearTimeout(window._orxWelcomeFadeDelayTimer);
        window._orxWelcomeFadeDelayTimer = null;
    }
    if (window._orxWelcomeFadeTimer) {
        clearInterval(window._orxWelcomeFadeTimer);
        window._orxWelcomeFadeTimer = null;
    }
    if (window._orxWelcomeSyncTimer) {
        clearTimeout(window._orxWelcomeSyncTimer);
        window._orxWelcomeSyncTimer = null;
    }
    if (window._orxAudioStartFallbackTimer) {
        clearTimeout(window._orxAudioStartFallbackTimer);
        window._orxAudioStartFallbackTimer = null;
    }
    if (window._orxWelcomeWatchdogTimer) {
        clearTimeout(window._orxWelcomeWatchdogTimer);
        window._orxWelcomeWatchdogTimer = null;
    }
};

window.fadeInOrxBgm = function (targetVol) {
    if (window.orxAudioMuted || window._orxWelcomePlaying) return;
    const players = window.getOrxAudioElements();
    const bgm = players.bgm;
    if (!bgm) return;

    const goal = typeof targetVol === 'number' ? targetVol : 0.26;
    if (window._orxBgmFadeTimer) {
        clearInterval(window._orxBgmFadeTimer);
        window._orxBgmFadeTimer = null;
    }

    try {
        bgm.loop = true;
        bgm.muted = false;
        bgm.volume = 0.02;
        const startFade = function () {
            let step = 0;
            const totalSteps = 12;
            window._orxBgmFadeTimer = setInterval(function () {
                if (window.orxAudioMuted || window._orxWelcomePlaying) {
                    clearInterval(window._orxBgmFadeTimer);
                    window._orxBgmFadeTimer = null;
                    return;
                }
                step += 1;
                const nextVol = 0.02 + ((goal - 0.02) * (step / totalSteps));
                bgm.volume = Math.min(goal, nextVol);
                if (step >= totalSteps) {
                    clearInterval(window._orxBgmFadeTimer);
                    window._orxBgmFadeTimer = null;
                }
            }, 50);
        };

        if (bgm.paused) {
            const p = bgm.play();
            if (p && typeof p.then === 'function') {
                p.then(function () {
                    window.orxAudioUnlocked = true;
                    window.orxAudioBlocked = false;
                    window.hideAudioUnlockPrompt();
                    startFade();
                }).catch(function () {
                    window.orxAudioBlocked = true;
                    window.showAudioUnlockPrompt();
                });
            } else {
                startFade();
            }
        } else {
            startFade();
        }
    } catch (e) {}
};

window.unlockRoyalAudioFromPrompt = function () {
    window.orxAudioMuted = false;
    window.orxAudioBlocked = false;
    window._orxWelcomePlaying = false;
    window.unlockAudioContextSilently();
    window.hideAudioUnlockPrompt();
    window.startBgmSafely();
    window.syncAudioToggleButton();
};

window.playRoyalGateAudioSequence = function (onAudioStarted) {
    window.clearOrxAudioTimers();
    window.initRoyalAudio();
    const fireStartedOnce = (function () {
        let called = false;
        return function () {
            if (called) return;
            called = true;
            if (window._orxAudioStartFallbackTimer) {
                clearTimeout(window._orxAudioStartFallbackTimer);
                window._orxAudioStartFallbackTimer = null;
            }
            if (typeof onAudioStarted === 'function') onAudioStarted();
        };
    })();

    if (window.orxAudioMuted) {
        fireStartedOnce();
        return;
    }
    window.unlockAudioContextSilently();

    const players = window.getOrxAudioElements();
    const welcome = players.welcome;
    const bgm = players.bgm;

    // Stop any running BGM immediately so welcome.mp3 plays solo with zero overlap
    window._orxWelcomePlaying = true;
    try {
        if (bgm) {
            bgm.pause();
            bgm.currentTime = 0;
            bgm.volume = 0;
        }
    } catch (e) {}

    // Silently prime BGM within the user tap gesture so mobile WebView permits delayed handoff
    try {
        if (bgm && !window._orxBgmPrimed) {
            bgm.muted = true;
            bgm.volume = 0;
            const primePromise = bgm.play();
            if (primePromise && typeof primePromise.then === 'function') {
                primePromise.then(function () {
                    window._orxBgmPrimed = true;
                    if (window._orxWelcomePlaying || window.orxAudioMuted) {
                        bgm.pause();
                        bgm.currentTime = 0;
                        bgm.muted = window.orxAudioMuted;
                    }
                }).catch(function () {});
            }
        }
    } catch (e) {}

    const reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    const syncDurationMs = reducedMotion ? 250 : (Number(window.ORX_GATE_DURATION_MS) || 8000);
    const fadeDurationMs = Math.min(600, Math.max(120, Math.floor(syncDurationMs * 0.12)));
    const fadeStartMs = Math.max(80, syncDurationMs - fadeDurationMs);

    let bgmStarted = false;
    const handoffToBgm = function () {
        if (bgmStarted) return;
        bgmStarted = true;
        fireStartedOnce();
        window._orxWelcomePlaying = false;
        window.clearOrxAudioTimers();
        if (welcome) {
            welcome.onended = null;
            welcome.onerror = null;
            welcome.onloadedmetadata = null;
            try {
                if (!welcome.paused) welcome.pause();
                welcome.volume = 0;
                welcome.currentTime = 0;
            } catch (e) {}
        }
        if (!window.orxAudioMuted) {
            window.fadeInOrxBgm(0.26);
        }
    };

    let timersArmed = false;
    const armSyncedFadeAndStop = function () {
        if (bgmStarted || timersArmed) return;
        timersArmed = true;
        if (window._orxWelcomeFadeDelayTimer) clearTimeout(window._orxWelcomeFadeDelayTimer);
        if (window._orxWelcomeFadeTimer) clearInterval(window._orxWelcomeFadeTimer);
        if (window._orxWelcomeSyncTimer) clearTimeout(window._orxWelcomeSyncTimer);

        window._orxWelcomeFadeDelayTimer = setTimeout(function () {
            if (bgmStarted || window.orxAudioMuted || !welcome) return;
            const startVol = Number(welcome.volume) > 0 ? Number(welcome.volume) : 0.88;
            const stepMs = 50;
            const totalSteps = Math.max(1, Math.round(fadeDurationMs / stepMs));
            let step = 0;
            window._orxWelcomeFadeTimer = setInterval(function () {
                if (bgmStarted || window.orxAudioMuted || !welcome) {
                    clearInterval(window._orxWelcomeFadeTimer);
                    window._orxWelcomeFadeTimer = null;
                    return;
                }
                step += 1;
                const ratio = Math.max(0, 1 - (step / totalSteps));
                welcome.volume = Math.max(0, startVol * ratio);
                if (step >= totalSteps) {
                    clearInterval(window._orxWelcomeFadeTimer);
                    window._orxWelcomeFadeTimer = null;
                }
            }, stepMs);
        }, fadeStartMs);

        window._orxWelcomeSyncTimer = setTimeout(function () {
            handoffToBgm();
        }, syncDurationMs);
    };

    const startAlignedPlayback = function () {
        armSyncedFadeAndStop();
        fireStartedOnce();
    };

    try {
        welcome.loop = false;
        welcome.muted = false;
        welcome.volume = 0.88;
        welcome.currentTime = 0;
        welcome.onended = handoffToBgm;
        welcome.onerror = handoffToBgm;

        window._orxAudioStartFallbackTimer = setTimeout(startAlignedPlayback, 600);

        const wPlay = welcome.play();
        if (wPlay && typeof wPlay.then === 'function') {
            wPlay.then(function () {
                window.orxAudioUnlocked = true;
                window.orxAudioBlocked = false;
                window.hideAudioUnlockPrompt();
                startAlignedPlayback();
            }).catch(function () {
                handoffToBgm();
            });
        } else {
            startAlignedPlayback();
        }
    } catch (e) {
        handoffToBgm();
    }

    window.syncAudioToggleButton();
};

window.startBgmSafely = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted || window._orxWelcomePlaying) return;
    const players = window.getOrxAudioElements();
    try {
        players.bgm.muted = false;
        players.bgm.volume = 0.26;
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

    if (window.orxAudioMuted) {
        window._orxWelcomePlaying = false;
        window.clearOrxAudioTimers();
        if (players.welcome) {
            players.welcome.onended = null;
            players.welcome.onerror = null;
        }
    }

    Object.keys(players).forEach(function (key) {
        const p = players[key];
        if (p) {
            p.muted = window.orxAudioMuted;
            if (window.orxAudioMuted && !p.paused) p.pause();
        }
    });

    if (!window.orxAudioMuted) {
        window.hideAudioUnlockPrompt();
        if (!window._orxWelcomePlaying) {
            window.startBgmSafely();
        }
        window.playTaskTone();
    } else {
        window.hideAudioUnlockPrompt();
    }

    window.syncAudioToggleButton();
};

window.showRoyalError = function (msg) {
    const t = window.t || function (k, f) { return f || k; };
    const text = msg || t('action_failed_error', 'Action could not be completed. Please try again.');

    const gate = document.getElementById('royalGateOverlay');
    const gateBlocking = Boolean(
        gate &&
        (!gate.style || gate.style.display !== 'none') &&
        !window.orxGateSettled &&
        !(document.body && document.body.classList && document.body.classList.contains('royal-gate-settled'))
    );
    if (gateBlocking) {
        window._orxDeferredErrorMsg = text;
        return;
    }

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
