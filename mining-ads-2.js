// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453) Server-Ticket Claims & Clock Sync (v6.3)
// Royal Vision Reward (6h Cooldown) + Boost Mining Speed (30/24h)
// =========================================================================

window.ORX_VISION_REWARD_AMOUNT = 0.01;
window.ORX_VISION_COOLDOWN_MS = 6 * 60 * 60 * 1000;
window.ORX_BOOST_DAILY_LIMIT = 30;
window.ORX_BOOST_WINDOW_MS = 24 * 60 * 60 * 1000;

window._orxServerClockOffsetMs = 0;
window._orxLastServerClockSyncAt = 0;
window._orxBoostAdInFlight = false;
window._orxVisionAdInFlight = false;

window.getOrxServerNowMs = function () {
    return Date.now() + (window._orxServerClockOffsetMs || 0);
};

window.syncOrxServerClock = async function (force) {
    try {
        if (!force && (Date.now() - (window._orxLastServerClockSyncAt || 0)) < 25000) {
            return window.getOrxServerNowMs();
        }
        const initData = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;
        if (!initData || typeof window.orxInvokeWorker !== 'function') {
            return window.getOrxServerNowMs();
        }
        const res = await window.orxInvokeWorker('get_tasks_state', {});
        if (res.ok && res.data && Number.isFinite(Number(res.data.server_now_ms))) {
            window._orxServerClockOffsetMs = Number(res.data.server_now_ms) - Date.now();
            window._orxLastServerClockSyncAt = Date.now();
        }
    } catch (e) {}
    return window.getOrxServerNowMs();
};

window.fetchServerAdTaskState = async function () {
    try {
        if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
            return null;
        }
        const res = await window.orxInvokeWorker('get_tasks_state', {});
        if (!res.ok || !res.data) return null;

        const d = res.data;
        const serverNow = Number(d.server_now_ms || window.getOrxServerNowMs());
        const visionResetAt = parseInt(d.ad_reward_reset || 0, 10);
        const boostResetAt = parseInt(d.boost_reset || 0, 10);
        const activeBoostCount = boostResetAt > serverNow
            ? Math.min(window.ORX_BOOST_DAILY_LIMIT, parseInt(d.boost_count || 0, 10))
            : 0;

        window.currentUser.ad_reward_reset = visionResetAt;
        window.currentUser.boost_count = activeBoostCount;
        window.currentUser.boost_reset = boostResetAt > serverNow ? boostResetAt : 0;
        window.ORX_HODL_CONTRACT_PENDING = Boolean(d.contract_pending);
        if (Number.isFinite(Number(d.onchain_balance))) {
            window.ORX_ONCHAIN_BALANCE = Number(d.onchain_balance);
        }

        return {
            serverNow: serverNow,
            visionResetAt: visionResetAt,
            visionRemainingMs: Math.max(0, visionResetAt - serverNow),
            boostCount: activeBoostCount,
            boostLimit: window.ORX_BOOST_DAILY_LIMIT,
            boostResetAt: window.currentUser.boost_reset,
            boostRemainingMs: window.currentUser.boost_reset > serverNow ? (window.currentUser.boost_reset - serverNow) : 0
        };
    } catch (e) {
        return null;
    }
};

window.triggerBoostAd = async function () {
    const t = window.t || function (k, f) { return f || k; };
    if (window._orxBoostAdInFlight) return;
    window._orxBoostAdInFlight = true;

    try {
        if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
            window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const ticketRes = await window.orxInvokeWorker('create_ad_ticket', {
            ad_type: 'boost_speed'
        });

        if (!ticketRes.ok || !ticketRes.data || !ticketRes.data.ticket_id) {
            const code = ticketRes.data && ticketRes.data.code;
            if (code === 'BOOST_LIMIT_REACHED') {
                window.showRoyalError(t('boost_limit_reached', 'Maximum 30 daily boosts reached.'));
                if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
            } else {
                window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
            }
            return;
        }

        const ticketId = ticketRes.data.ticket_id;
        const blockId = String(ticketRes.data.block_id || window.ORX_ADSGRAM_BLOCK_ID);
        const AdController = window.Adsgram.init({ blockId: blockId });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('boost_failed', 'Boost ad was not completed. No speed added.'));
            return;
        }

        const claimRes = await window.orxInvokeWorker('claim_boost_ad', {
            ticket_id: ticketId
        });

        if (!claimRes.ok || !claimRes.data) {
            const errCode = claimRes.data && claimRes.data.code;
            if (errCode === 'BOOST_LIMIT_REACHED') {
                window.showRoyalError(t('boost_limit_reached', 'Maximum 30 daily boosts reached.'));
            } else {
                window.showRoyalError((claimRes.data && claimRes.data.error) || t('boost_failed', 'Boost ad failed to load. Please try again.'));
            }
            return;
        }

        window.currentUser.boost_count = parseInt(claimRes.data.boost_count || 0, 10);
        window.currentUser.boost_reset = parseInt(claimRes.data.boost_reset || 0, 10);

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
    } catch (err) {
        window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
    } finally {
        window._orxBoostAdInFlight = false;
    }
};

window.triggerVisionAd = async function () {
    const t = window.t || function (k, f) { return f || k; };
    if (window._orxVisionAdInFlight) return;
    window._orxVisionAdInFlight = true;

    try {
        if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
            window.showRoyalError(t('vision_failed', 'Sponsor message failed to load.'));
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const ticketRes = await window.orxInvokeWorker('create_ad_ticket', {
            ad_type: 'royal_vision'
        });

        if (!ticketRes.ok || !ticketRes.data || !ticketRes.data.ticket_id) {
            const code = ticketRes.data && ticketRes.data.code;
            if (code === 'VISION_COOLDOWN_ACTIVE') {
                if (ticketRes.data.ad_reward_reset) {
                    window.currentUser.ad_reward_reset = parseInt(ticketRes.data.ad_reward_reset, 10);
                }
                window.showRoyalError(t('vision_cooldown', 'Royal Vision reward is on cooldown.'));
                if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
            } else {
                window.showRoyalError(t('vision_failed', 'Royal Vision ad failed to load. Please try again.'));
            }
            return;
        }

        const ticketId = ticketRes.data.ticket_id;
        const blockId = String(ticketRes.data.block_id || window.ORX_ADSGRAM_BLOCK_ID);
        const AdController = window.Adsgram.init({ blockId: blockId });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('vision_failed', 'Sponsor message was skipped. Reward not granted.'));
            return;
        }

        if (typeof window.guardRoyalAction === 'function') {
            const allowed = await window.guardRoyalAction('claim_reward');
            if (!allowed) return;
        }

        const captchaProof = typeof window.orxConsumeCaptchaProof === 'function'
            ? window.orxConsumeCaptchaProof()
            : null;

        const claimRes = await window.orxInvokeWorker('claim_vision_ad', {
            ticket_id: ticketId,
            captcha_proof: captchaProof
        });

        if (!claimRes.ok || !claimRes.data) {
            const errCode = claimRes.data && claimRes.data.code;
            if (errCode === 'VISION_COOLDOWN_ACTIVE') {
                window.showRoyalError(t('vision_cooldown', 'Royal Vision reward is on cooldown.'));
            } else {
                window.showRoyalError((claimRes.data && claimRes.data.error) || t('vision_failed', 'Royal Vision ad failed to load. Please try again.'));
            }
            return;
        }

        if (Number.isFinite(Number(claimRes.data.new_balance))) {
            window.currentUser.balance = parseFloat(Number(claimRes.data.new_balance).toFixed(6));
        }
        window.currentUser.ad_reward_reset = parseInt(claimRes.data.ad_reward_reset || 0, 10);

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
    } catch (err) {
        window.showRoyalError(t('vision_failed', 'Royal Vision ad failed to load. Please try again.'));
    } finally {
        window._orxVisionAdInFlight = false;
    }
};

window.startSmartRoyalAudio = function () {
    if (window.orxAudioMuted || !window.orxGateOpened || window._orxWelcomePlaying) return;
    if (typeof window.startBgmSafely === 'function') {
        window.startBgmSafely();
    }
};

function handleAudioAutoUnlock() {
    if (!window.orxGateOpened || window._orxWelcomePlaying) return;
    if (window.orxAudioUnlocked) {
        ['click', 'touchend', 'touchstart', 'pointerdown', 'keydown'].forEach(function (evtName) {
            window.removeEventListener(evtName, handleAudioAutoUnlock, true);
        });
        return;
    }
    if (!window.orxAudioMuted) {
        window.startSmartRoyalAudio();
    }
}

['click', 'touchend', 'touchstart', 'pointerdown', 'keydown'].forEach(function (evtName) {
    window.addEventListener(evtName, handleAudioAutoUnlock, { capture: true, passive: true });
});

document.addEventListener('DOMContentLoaded', function () {
    window.orxAudioMuted = false;
    if (typeof window.initRoyalAudio === 'function') window.initRoyalAudio();
    if (typeof window.syncOrxServerClock === 'function') window.syncOrxServerClock(true);
    const audioBtn = document.getElementById('audioToggleBtn');
    if (audioBtn) audioBtn.onclick = window.toggleRoyalAudio;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg) {
        const supports = function (ver) {
            return typeof tg.isVersionAtLeast === 'function' && tg.isVersionAtLeast(ver);
        };
        if (typeof tg.ready === 'function') tg.ready();
        if (supports('6.2') && typeof tg.enableClosingConfirmation === 'function') {
            tg.enableClosingConfirmation();
        }
        if (supports('7.7') && typeof tg.disableVerticalSwipes === 'function') {
            tg.disableVerticalSwipes();
        }
        if (typeof tg.onEvent === 'function') {
            tg.onEvent('activated', function () {
                if (window.orxGateOpened && !window.orxAudioMuted) window.startSmartRoyalAudio();
            });
        }
    }
});
