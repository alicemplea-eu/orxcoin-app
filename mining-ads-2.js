// =========================================================================
// ORXcoin ($ORX) - AdsGram (64453), Server-Verified Tasks & Audio Init (v5.2)
// Royal Vision Reward (6h Cooldown) + Boost Mining Speed (30/24h)
// =========================================================================

window.ORX_VISION_REWARD_AMOUNT = 0.01;
window.ORX_VISION_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours (21600000 ms)
window.ORX_BOOST_DAILY_LIMIT = 30;
window.ORX_BOOST_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

window._orxServerClockOffsetMs = 0;
window._orxLastServerClockSyncAt = 0;
window._orxBoostAdInFlight = false;
window._orxVisionAdInFlight = false;
window._orxConsumedWatchTokens = new Set();

window.getOrxServerNowMs = function () {
    return Date.now() + (window._orxServerClockOffsetMs || 0);
};

window.syncOrxServerClock = async function (force) {
    try {
        if (!force && (Date.now() - (window._orxLastServerClockSyncAt || 0)) < 25000) {
            return window.getOrxServerNowMs();
        }
        const baseUrl = window.SUPABASE_URL || (window.ORX_CONFIG && window.ORX_CONFIG.SUPABASE_URL);
        const apiKey = window.SUPABASE_ANON_KEY || (window.ORX_CONFIG && window.ORX_CONFIG.SUPABASE_KEY);
        if (!baseUrl || !apiKey) return window.getOrxServerNowMs();

        const res = await fetch(baseUrl + '/rest/v1/', {
            method: 'HEAD',
            headers: { apikey: apiKey },
            cache: 'no-store'
        });
        const dateHeader = res && res.headers ? res.headers.get('date') : null;
        if (dateHeader) {
            const parsed = Date.parse(dateHeader);
            if (!isNaN(parsed) && parsed > 1700000000000) {
                window._orxServerClockOffsetMs = parsed - Date.now();
                window._orxLastServerClockSyncAt = Date.now();
            }
        }
    } catch (e) {}
    return window.getOrxServerNowMs();
};

window.fetchServerAdTaskState = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            return null;
        }
        const serverNow = await window.syncOrxServerClock(true);
        const tgId = window.currentUser.tg_id;

        const [{ data: freshUser }, { data: logs }] = await Promise.all([
            window.sbClient
                .from('users')
                .select('balance, ad_reward_reset, boost_count, boost_reset')
                .eq('tg_id', tgId)
                .maybeSingle(),
            window.sbClient
                .from('user_logs')
                .select('action_type, created_at')
                .eq('tg_id', tgId)
                .in('action_type', ['royal_vision', 'boost_speed'])
                .order('created_at', { ascending: false })
                .limit(60)
        ]);

        if (freshUser) {
            window.currentUser.balance = freshUser.balance;
            window.currentUser.ad_reward_reset = freshUser.ad_reward_reset;
            window.currentUser.boost_count = freshUser.boost_count;
            window.currentUser.boost_reset = freshUser.boost_reset;
        }

        let latestVisionLogMs = 0;
        const recentBoostTimestamps = [];
        const cutoff24h = serverNow - window.ORX_BOOST_WINDOW_MS;

        if (Array.isArray(logs)) {
            logs.forEach(function (row) {
                const ts = row && row.created_at ? new Date(row.created_at).getTime() : 0;
                if (!ts || isNaN(ts)) return;
                if (row.action_type === 'royal_vision' && ts > latestVisionLogMs) {
                    latestVisionLogMs = ts;
                } else if (row.action_type === 'boost_speed' && ts > cutoff24h) {
                    recentBoostTimestamps.push(ts);
                }
            });
        }

        const dbVisionReset = parseInt(window.currentUser.ad_reward_reset || 0, 10);
        const logVisionReset = latestVisionLogMs > 0 ? (latestVisionLogMs + window.ORX_VISION_COOLDOWN_MS) : 0;
        const visionResetAt = Math.max(dbVisionReset, logVisionReset);

        let dbBoostCount = parseInt(window.currentUser.boost_count || 0, 10);
        let dbBoostReset = parseInt(window.currentUser.boost_reset || 0, 10);
        let activeBoostCount = 0;
        let activeBoostReset = 0;

        if (dbBoostReset > serverNow) {
            const windowStart = dbBoostReset - window.ORX_BOOST_WINDOW_MS;
            const logsInWindow = recentBoostTimestamps.filter(function (ts) {
                return ts >= (windowStart - 5000);
            }).length;
            activeBoostCount = Math.min(window.ORX_BOOST_DAILY_LIMIT, Math.max(dbBoostCount, logsInWindow));
            activeBoostReset = dbBoostReset;
        } else if (recentBoostTimestamps.length > 0) {
            recentBoostTimestamps.sort(function (a, b) { return a - b; });
            activeBoostCount = Math.min(window.ORX_BOOST_DAILY_LIMIT, recentBoostTimestamps.length);
            activeBoostReset = recentBoostTimestamps[0] + window.ORX_BOOST_WINDOW_MS;
        }

        // Sync local user view with server-verified values
        window.currentUser.ad_reward_reset = visionResetAt;
        window.currentUser.boost_count = activeBoostCount;
        window.currentUser.boost_reset = activeBoostReset;

        return {
            serverNow: serverNow,
            visionResetAt: visionResetAt,
            visionRemainingMs: Math.max(0, visionResetAt - serverNow),
            boostCount: activeBoostCount,
            boostLimit: window.ORX_BOOST_DAILY_LIMIT,
            boostResetAt: activeBoostReset,
            boostRemainingMs: activeBoostReset > serverNow ? (activeBoostReset - serverNow) : 0
        };
    } catch (e) {
        return null;
    }
};

window.triggerBoostAd = async function () {
    const t = window.t || ((k, f) => f || k);
    if (window._orxBoostAdInFlight) return;
    window._orxBoostAdInFlight = true;

    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            window.showRoyalError(t('boost_failed', 'Boost ad failed to load. Please try again.'));
            return;
        }

        const preState = await window.fetchServerAdTaskState();
        const serverNow = preState ? preState.serverNow : window.getOrxServerNowMs();
        let boostCount = preState ? preState.boostCount : 0;
        let boostReset = preState ? preState.boostResetAt : 0;

        if (boostReset <= serverNow) {
            boostCount = 0;
            boostReset = serverNow + window.ORX_BOOST_WINDOW_MS;
        }
        if (boostCount >= window.ORX_BOOST_DAILY_LIMIT) {
            window.showRoyalError(t('boost_limit_reached', 'Maximum 30 daily boosts reached.'));
            if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const watchNonce = 'boost_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
        const AdController = window.Adsgram.init({ blockId: window.ORX_ADSGRAM_BLOCK_ID });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('boost_failed', 'Boost ad was not completed. No speed added.'));
            return;
        }
        if (window._orxConsumedWatchTokens.has(watchNonce)) {
            return;
        }
        window._orxConsumedWatchTokens.add(watchNonce);

        // Re-verify server state after ad completion to prevent duplicate/bypass claims
        const postState = await window.fetchServerAdTaskState();
        const verifiedNow = postState ? postState.serverNow : window.getOrxServerNowMs();
        let verifiedCount = postState ? postState.boostCount : boostCount;
        let verifiedReset = postState ? postState.boostResetAt : boostReset;

        if (verifiedReset <= verifiedNow) {
            verifiedCount = 0;
            verifiedReset = verifiedNow + window.ORX_BOOST_WINDOW_MS;
        }
        if (verifiedCount >= window.ORX_BOOST_DAILY_LIMIT) {
            window.showRoyalError(t('boost_limit_reached', 'Maximum 30 daily boosts reached.'));
            return;
        }

        const nextCount = verifiedCount + 1;
        const { error } = await window.sbClient
            .from('users')
            .update({ boost_count: nextCount, boost_reset: verifiedReset })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'boost_speed',
            amount: 1.5
        });

        window.currentUser.boost_count = nextCount;
        window.currentUser.boost_reset = verifiedReset;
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
    const t = window.t || ((k, f) => f || k);
    if (window._orxVisionAdInFlight) return;
    window._orxVisionAdInFlight = true;

    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            window.showRoyalError(t('vision_failed', 'Sponsor message failed to load.'));
            return;
        }

        const preState = await window.fetchServerAdTaskState();
        const serverNow = preState ? preState.serverNow : window.getOrxServerNowMs();
        const visionResetAt = preState ? preState.visionResetAt : parseInt(window.currentUser.ad_reward_reset || 0, 10);

        if (visionResetAt > serverNow) {
            window.showRoyalError(t('vision_cooldown', 'Royal Vision reward is on cooldown.'));
            if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
            return;
        }
        if (!window.Adsgram) {
            window.showRoyalError(t('ad_unavailable', 'Sponsor ad service unavailable right now.'));
            return;
        }

        const watchNonce = 'vision_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
        const AdController = window.Adsgram.init({ blockId: window.ORX_ADSGRAM_BLOCK_ID });
        const result = await AdController.show();

        if (!result || !result.done) {
            window.showRoyalError(t('vision_failed', 'Sponsor message was skipped. Reward not granted.'));
            return;
        }
        if (window._orxConsumedWatchTokens.has(watchNonce)) {
            return;
        }
        window._orxConsumedWatchTokens.add(watchNonce);

        if (typeof window.guardRoyalAction === 'function') {
            const allowed = await window.guardRoyalAction('claim_reward');
            if (!allowed) return;
        }

        // Re-verify server state before crediting reward
        const postState = await window.fetchServerAdTaskState();
        const verifiedNow = postState ? postState.serverNow : window.getOrxServerNowMs();
        const verifiedResetAt = postState ? postState.visionResetAt : visionResetAt;
        if (verifiedResetAt > verifiedNow) {
            window.showRoyalError(t('vision_cooldown', 'Royal Vision reward is on cooldown.'));
            if (typeof window.renderVideoBoostTasks === 'function') window.renderVideoBoostTasks();
            return;
        }

        const reward = window.ORX_VISION_REWARD_AMOUNT; // Preserved 0.01 $ORX
        const nextReset = verifiedNow + window.ORX_VISION_COOLDOWN_MS; // 6 hours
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
    if (window.orxAudioMuted) return;
    if (!window.orxWelcomeFinished) {
        const sinceGateMs = window.orxGateStartedAt ? (Date.now() - window.orxGateStartedAt) : 0;
        if (sinceGateMs <= 7000 && typeof window.playRoyalGateDoorSound === 'function') {
            window.playRoyalGateDoorSound();
        }
        if (typeof window.playWelcomeSound === 'function') {
            window.playWelcomeSound();
        }
    } else if (typeof window.startBgmSafely === 'function') {
        window.startBgmSafely();
    }
};

function handleAudioAutoUnlock() {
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
    window.startSmartRoyalAudio();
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
});
