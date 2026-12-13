// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) & Royal Audio Controller (v4.5)
// Synchronized welcome.mp3 -> bgm.mp3, reward.mp3, WebAudio Task Tone & Error Banner
// =========================================================================

window.ORX_ADSGRAM_BLOCK_ID = '64453';
window.orxAudioMuted = false;
window.orxWelcomePlaying = false;
window.orxWelcomeFinished = false;

window.orxAudioPlayers = {
    welcome: null,
    bgm: null,
    reward: null
};

window.initRoyalAudio = function () {
    try {
        if (!window.orxAudioPlayers.welcome) {
            window.orxAudioPlayers.welcome = new Audio('welcome.mp3');
            window.orxAudioPlayers.welcome.preload = 'auto';
            window.orxAudioPlayers.welcome.volume = 0.85;
            window.orxAudioPlayers.welcome.addEventListener('ended', function () {
                window.orxWelcomePlaying = false;
                window.orxWelcomeFinished = true;
                window.startBgmSafely();
            });
        }
        if (!window.orxAudioPlayers.bgm) {
            window.orxAudioPlayers.bgm = new Audio('bgm.mp3');
            window.orxAudioPlayers.bgm.preload = 'auto';
            window.orxAudioPlayers.bgm.loop = true;
            window.orxAudioPlayers.bgm.volume = 0.35;
        }
        if (!window.orxAudioPlayers.reward) {
            window.orxAudioPlayers.reward = new Audio('reward.mp3');
            window.orxAudioPlayers.reward.preload = 'auto';
            window.orxAudioPlayers.reward.volume = 0.90;
        }
    } catch (e) {
        console.warn('Audio init warning:', e);
    }
};

window.playWelcomeSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    try {
        if (window.orxAudioPlayers.bgm && !window.orxAudioPlayers.bgm.paused) {
            window.orxAudioPlayers.bgm.pause();
        }
        window.orxWelcomePlaying = true;
        window.orxWelcomeFinished = false;
        window.orxAudioPlayers.welcome.currentTime = 0;
        const p = window.orxAudioPlayers.welcome.play();
        if (p && typeof p.catch === 'function') {
            p.catch(function () {
                window.orxWelcomePlaying = false;
            });
        }
    } catch (e) {
        window.orxWelcomePlaying = false;
    }
};

window.startBgmSafely = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    if (window.orxWelcomePlaying) return;
    try {
        if (window.orxAudioPlayers.bgm && window.orxAudioPlayers.bgm.paused) {
            const p = window.orxAudioPlayers.bgm.play();
            if (p && typeof p.catch === 'function') {
                p.catch(function () {});
            }
        }
    } catch (e) {}
};

window.playRewardSound = function () {
    window.initRoyalAudio();
    if (window.orxAudioMuted) return;
    try {
        window.orxAudioPlayers.reward.currentTime = 0;
        const p = window.orxAudioPlayers.reward.play();
        if (p && typeof p.catch === 'function') {
            p.catch(function () {});
        }
    } catch (e) {}
};

window.playTaskTone = function () {
    if (window.orxAudioMuted) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const notes = [587.33, 880.00];
        notes.forEach(function (freq, idx) {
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

    Object.keys(window.orxAudioPlayers).forEach(function (key) {
        const player = window.orxAudioPlayers[key];
        if (player) {
            player.muted = window.orxAudioMuted;
            if (window.orxAudioMuted && !player.paused) {
                player.pause();
            }
        }
    });

    if (!window.orxAudioMuted) {
        if (window.orxWelcomePlaying && window.orxAudioPlayers.welcome) {
            window.orxAudioPlayers.welcome.play().catch(function () {});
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

window.bindTaskErrorGuards = function () {
    if (typeof window.claimSingleHodlTask === 'function' && !window.claimSingleHodlTask._guarded) {
        const origHodl = window.claimSingleHodlTask;
        window.claimSingleHodlTask = async function (tierId, reqAmount, rewardAmount) {
            try {
                if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
                    window.showRoyalError('Connection error. Unable to complete daily task.');
                    return;
                }
                const bal = parseFloat(window.currentUser.balance || 0);
                if (bal < reqAmount) {
                    window.showRoyalError('Insufficient $ORX balance to complete this task.');
                    return;
                }
                const resetTs = parseInt(window.currentUser.hodl_claim_reset || 0, 10);
                if (resetTs > Date.now()) {
                    window.showRoyalError('Daily HODL task already claimed today.');
                    return;
                }
                await origHodl(tierId, reqAmount, rewardAmount);
            } catch (err) {
                window.showRoyalError('Failed to claim task reward. Please retry.');
            }
        };
        window.claimSingleHodlTask._guarded = true;
    }

    if (typeof window.executeSocialOrPartnerTask === 'function' && !window.executeSocialOrPartnerTask._guarded) {
        const origSocial = window.executeSocialOrPartnerTask;
        window.executeSocialOrPartnerTask = async function (taskId, rewardAmount, url, action) {
            try {
                if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
                    window.showRoyalError('Connection error. Unable to verify task.');
                    return;
                }
                if (window.orxCompletedTaskIds && window.orxCompletedTaskIds.has(taskId)) {
                    window.showRoyalError('This task has already been completed.');
                    return;
                }
                await origSocial(taskId, rewardAmount, url, action);
            } catch (err) {
                window.showRoyalError('Task verification failed. Please try again.');
            }
        };
        window.executeSocialOrPartnerTask._guarded = true;
    }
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
        console.error('triggerBoostAd error:', err);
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
        console.error('triggerVisionAd error:', err);
        window.showRoyalError(t('vision_failed', 'Royal Vision ad failed to load. Please try again.'));
    }
};

document.addEventListener('DOMContentLoaded', function () {
    window.initRoyalAudio();
    window.bindTaskErrorGuards();
    const audioBtn = document.getElementById('audioToggleBtn');
    if (audioBtn) {
        audioBtn.onclick = window.toggleRoyalAudio;
    }
});
