// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) & Instant Auto-Audio Engine (v4.8)
// Part 2: AdsGram Handlers & Telegram WebApp Auto-Init
// =========================================================================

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

        if (typeof window.guardRoyalAction === 'function') {
            const allowed = await window.guardRoyalAction('claim_reward');
            if (!allowed) return;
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
window.startSmartRoyalAudio = function () {
    if (window.orxAudioMuted) return;
    if (typeof window.startBgmSafely === 'function') {
        window.startBgmSafely();
    }
};

['pointerdown', 'touchstart', 'mousemove', 'keydown'].forEach(function (evtName) {
    window.addEventListener(evtName, function () {
        if (!window.orxAudioUnlocked && !window.orxAudioMuted) {
            window.startSmartRoyalAudio();
        }
    }, { once: true, passive: true });
});

document.addEventListener('DOMContentLoaded', function () {
    window.orxAudioMuted = false;
    window.initRoyalAudio();
    const audioBtn = document.getElementById('audioToggleBtn');
    if (audioBtn) audioBtn.onclick = window.toggleRoyalAudio;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg) {
        if (typeof tg.ready === 'function') tg.ready();
        if (typeof tg.enableClosingConfirmation === 'function') tg.enableClosingConfirmation();
        if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
        if (typeof tg.onEvent === 'function') {
            tg.onEvent('activated', function () {
                if (!window.orxAudioMuted) window.startSmartRoyalAudio();
            });
            tg.onEvent('viewportChanged', function () {
                if (!window.orxAudioMuted) window.startSmartRoyalAudio();
            });
        }
    }
    window.startSmartRoyalAudio();
});
