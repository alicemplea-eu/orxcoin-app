// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) & Instant Auto-Audio Engine (v4.6)
// Zero-Touch Telegram Autoplay + Synchronized welcome.mp3 -> bgm.mp3 + i18n Errors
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

window.initRoyalAudio = function () {
    try {
        const players = window.getOrxAudioElements();
        players.welcome.volume = 0.85;
        players.bgm.loop = true;
        players.bgm.volume = 0.35;
        players.reward.volume = 0.90;

        if (!players.welcome._orxBound) {
            players.welcome.addEventListener('ended', function () {
                window.orxWelcomePlaying = false;
                window.orxWelcomeFinished = true;
                window.startBgmSafely();
            });
            players.welcome._orxBound = true;
        }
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
            players.bgm.play().catch(function () {});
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
        if (!window.orxWelcomeFinished && !window.orxGateOpened) {
            window.playWelcomeSound();
        } else {
            window.startBgmSafely();
        }
        window.playTaskTone();
    }

    const btn = document.getElementById('audioToggleBtn');
    if (btn) {
        btn.innerHTML = window.orxAudioMuted ? '🔇' : '🔊';
        btn.classList.toggle('muted', window.orxAudioMuted);
    }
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

window.triggerBoostAd = async function () {
    const t = window.t || ((k, f) => f || k);
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
            return;
        }
        const now = Date.now();
        let boostCount = parseInt(window.currentUser.boost_count || 0, 10);
        let boostReset = parseInt(window.currentUser.boost_reset || 0, 10);

        if (boostReset <= now) {
            boostCount = 0;
            boostReset = now + (24 * 60 * 60 * 1000);
        }
        if (boostCount >= 30) {
            window.showRoyalError(t('boost_limit_reached', 'Maximum 30 daily boosts reached.'));
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const AdController = window.Adsgram.init({ blockId: window.ORX_ADSGRAM_BLOCK_ID });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('boost_failed', 'Boost ad was not completed. No speed added.'));
            return;
        }

        const nextCount = boostCount + 1;
        const { error } = await window.sbClient
            .from('users')
            .update({ boost_count: nextCount, boost_reset: boostReset })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'boost_speed',
            amount: 1.5
        });

        window.currentUser.boost_count = nextCount;
        window.currentUser.boost_reset = boostReset;
        window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
    }
};

window.triggerVisionAd = async function () {
    const t = window.t || ((k, f) => f || k);
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            window.showRoyalError(t('vision_failed', 'Sponsor message failed to load.'));
            return;
        }
        const now = Date.now();
        const adReset = parseInt(window.currentUser.ad_reward_reset || 0, 10);
        if (adReset > now) {
            window.showRoyalError(t('vision_cooldown', 'Royal Vision reward is on cooldown.'));
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const AdController = window.Adsgram.init({ blockId: window.ORX_ADSGRAM_BLOCK_ID });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('vision_failed', 'Sponsor message was skipped. Reward not granted.'));
            return;
        }

        const reward = 0.01;
        const nextReset = now + (60 * 60 * 1000);
        const newBal = parseFloat((parseFloat(window.currentUser.balance || 0) + reward).toFixed(6));

        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal, ad_reward_reset: nextReset })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'royal_vision',
            amount: reward
        });

        window.currentUser.balance = newBal;
        window.currentUser.ad_reward_reset = nextReset;
        window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        window.showRoyalError(t('vision_failed', 'Royal Vision ad failed to load. Please try again.'));
    }
};

['pointerdown', 'touchstart', 'mousemove', 'keydown'].forEach(function (evtName) {
    window.addEventListener(evtName, function () {
        if (!window.orxAudioUnlocked && !window.orxAudioMuted) {
            if (!window.orxWelcomeFinished && !window.orxGateOpened) {
                window.playWelcomeSound();
            } else {
                window.startBgmSafely();
            }
        }
    }, { once: true, passive: true });
});

document.addEventListener('DOMContentLoaded', function () {
    window.initRoyalAudio();
    const audioBtn = document.getElementById('audioToggleBtn');
    if (audioBtn) audioBtn.onclick = window.toggleRoyalAudio;
});
