// =========================================================================
// ORXcoin ($ORX) - Core Mining Engine, LIVE/OFF State & Server Sync (v4.5)
// Supabase Single Source of Truth + Instant End Notification Trigger
// =========================================================================

window.SUPABASE_URL = 'https://ijsempvvoalvngmutjzf.supabase.co';
window.SUPABASE_ANON_KEY = 'sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ';
window.ORX_HYPER_WORKER_URL = 'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker';

window.ORX_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
window.ORX_BASE_HOURLY_RATE = 0.0100;

window.sbClient = null;
window.currentUser = null;
window.miningTickerInterval = null;
window.endNotificationTriggered = false;

window.initSupabaseClient = function () {
    if (!window.sbClient && window.supabase && typeof window.supabase.createClient === 'function') {
        window.sbClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
    return window.sbClient;
};

window.getTelegramUserPayload = function () {
    try {
        const tgUser = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe
            ? window.Telegram.WebApp.initDataUnsafe.user
            : null;
        if (tgUser && tgUser.id) {
            const startParam = window.Telegram.WebApp.initDataUnsafe.start_param || '';
            let refId = null;
            if (startParam.startsWith('ref_')) {
                const parsed = parseInt(startParam.replace('ref_', ''), 10);
                if (!isNaN(parsed) && parsed !== tgUser.id) refId = parsed;
            }
            return {
                tg_id: tgUser.id,
                username: tgUser.username || '',
                nickname: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || ('Miner #' + tgUser.id),
                avatar_url: tgUser.photo_url || '',
                referred_by: refId
            };
        }
    } catch (e) {}
    return null;
};

window.getHodlMultiplierPercent = function (user) {
    const bal = parseFloat((user && user.balance) || 0);
    if (bal >= 100) return 25;
    if (bal >= 50) return 15;
    if (bal >= 25) return 10;
    if (bal >= 10) return 5;
    if (bal >= 1) return 2;
    return 0;
};

window.calculateHourlyMiningRate = function (user) {
    if (!user) return window.ORX_BASE_HOURLY_RATE;
    const hodlPct = window.getHodlMultiplierPercent(user);
    const now = Date.now();
    const boostReset = parseInt(user.boost_reset || 0, 10);
    const activeBoosts = boostReset > now ? Math.min(30, parseInt(user.boost_count || 0, 10)) : 0;
    const totalMult = 1 + ((hodlPct + (activeBoosts * 1.5)) / 100);
    return parseFloat((window.ORX_BASE_HOURLY_RATE * totalMult).toFixed(6));
};

window.updateMiningStageVisuals = function (isLive, isReadyToClaim) {
    const stage = document.getElementById('miningStageWrapper');
    const badge = document.getElementById('miningLiveBadge');
    const t = window.t || ((k, f) => f || k);

    if (stage) {
        stage.classList.toggle('mining-active', isLive);
        stage.classList.toggle('mining-off', !isLive);
        stage.classList.toggle('mining-ready', isReadyToClaim);
    }

    if (badge) {
        badge.className = isLive ? 'royal-live-badge is-live' : 'royal-live-badge is-off';
        badge.innerHTML = isLive ? '<span class="live-dot"></span> LIVE' : '<span class="off-dot"></span> OFF';
    }

    const actionBtn = document.getElementById('mainMiningBtn');
    if (actionBtn) {
        if (isLive) {
            actionBtn.className = 'royal-pill-btn active-state';
            actionBtn.textContent = t('mining_active_now', 'Mining Active Now');
        } else if (isReadyToClaim) {
            actionBtn.className = 'royal-pill-btn claim-state';
            actionBtn.textContent = t('claim_mined_orx', 'CLAIM MINED $ORX');
        } else {
            actionBtn.className = 'royal-pill-btn start-state';
            actionBtn.textContent = t('start_mining', 'START MINING');
        }
    }
};

window.triggerServerMiningNotification = async function () {
    if (window.endNotificationTriggered) return;
    window.endNotificationTriggered = true;
    try {
        await fetch(window.ORX_HYPER_WORKER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': window.SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + window.SUPABASE_ANON_KEY
            },
            body: JSON.stringify({
                source: 'client_mining_completed',
                tg_id: window.currentUser ? window.currentUser.tg_id : null
            })
        });
    } catch (e) {}
};
window.formatCountdownMs = function (ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return [String(hrs).padStart(2, '0'), String(mins).padStart(2, '0'), String(secs).padStart(2, '0')].join(':');
};

window.startMiningTickerLoop = function () {
    if (window.miningTickerInterval) clearInterval(window.miningTickerInterval);

    const tick = function () {
        if (!window.currentUser) return;
        const now = Date.now();
        const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
        const hourlyRate = window.calculateHourlyMiningRate(window.currentUser);
        const sessionTotal = parseFloat((hourlyRate * 8).toFixed(6));

        const rateEl = document.getElementById('hourlyRateDisplay');
        if (rateEl) rateEl.textContent = hourlyRate.toFixed(4) + ' $ORX/h';

        const outputEl = document.getElementById('sessionOutputDisplay');
        const timerEl = document.getElementById('miningTimerDisplay');

        if (miningEnd > now) {
            window.endNotificationTriggered = false;
            const remainingMs = miningEnd - now;
            const elapsedMs = Math.max(0, window.ORX_SESSION_DURATION_MS - remainingMs);
            const minedSoFar = (elapsedMs / window.ORX_SESSION_DURATION_MS) * sessionTotal;

            if (outputEl) outputEl.textContent = minedSoFar.toFixed(6);
            if (timerEl) timerEl.textContent = window.formatCountdownMs(remainingMs);
            window.updateMiningStageVisuals(true, false);
        } else if (miningEnd > 0 && miningEnd <= now) {
            if (outputEl) outputEl.textContent = sessionTotal.toFixed(6);
            if (timerEl) timerEl.textContent = '00:00:00';
            window.updateMiningStageVisuals(false, true);
            if (window.currentUser.notified === false) {
                window.triggerServerMiningNotification();
            }
        } else {
            if (outputEl) outputEl.textContent = '0.000000';
            if (timerEl) timerEl.textContent = '08:00:00';
            window.updateMiningStageVisuals(false, false);
        }
    };

    tick();
    window.miningTickerInterval = setInterval(tick, 1000);
};

window.handleMainMiningAction = async function () {
    if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError('Connection error. Reload in Telegram.');
        return;
    }
    const now = Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) return;
    if (miningEnd > 0 && miningEnd <= now) {
        await window.claimCompletedMiningSession();
    } else {
        await window.startNewMiningSession();
    }
};

window.startNewMiningSession = async function () {
    try {
        const newEnd = Date.now() + window.ORX_SESSION_DURATION_MS;
        const { error } = await window.sbClient
            .from('users')
            .update({ mining_end: newEnd, notified: false })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'mining_start',
            amount: 0
        });

        window.currentUser.mining_end = newEnd;
        window.currentUser.notified = false;
        window.endNotificationTriggered = false;
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        window.updateMiningStageVisuals(true, false);
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError('Failed to start mining session.');
    }
};

window.claimCompletedMiningSession = async function () {
    try {
        const hourlyRate = window.calculateHourlyMiningRate(window.currentUser);
        const minedReward = parseFloat((hourlyRate * 8).toFixed(6));
        const newBal = parseFloat((parseFloat(window.currentUser.balance || 0) + minedReward).toFixed(6));
        const nextSessions = parseInt(window.currentUser.completed_sessions || 0, 10) + 1;

        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal, mining_end: 0, notified: true, completed_sessions: nextSessions })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'mining_claim',
            amount: minedReward
        });

        window.currentUser.balance = newBal;
        window.currentUser.mining_end = 0;
        window.currentUser.notified = true;
        window.currentUser.completed_sessions = nextSessions;
        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        window.updateMiningStageVisuals(false, false);
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderDailyHodlTasks === 'function') window.renderDailyHodlTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError('Failed to claim mined $ORX.');
    }
};
