// =========================================================================
// ORXcoin ($ORX) - Mining Session Actions & 7-Day Check-In (v4.6 - Part 2)
// Sub-module for mining-core.js
// =========================================================================

window.ORX_SEVEN_DAY_REWARDS = [0.005, 0.008, 0.012, 0.016, 0.022, 0.030, 0.050];

window.handleMainMiningAction = async function () {
    const t = window.t || ((k, f) => f || k);
    if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(t('conn_error', 'Connection error. Please reload inside Telegram.'));
        }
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
    const t = window.t || ((k, f) => f || k);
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
        if (typeof window.updateMiningStageVisuals === 'function') window.updateMiningStageVisuals(true, false);
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(t('mining_start_failed', 'Failed to start mining session. Try again.'));
        }
    }
};

window.claimCompletedMiningSession = async function () {
    const t = window.t || ((k, f) => f || k);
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
        if (typeof window.updateMiningStageVisuals === 'function') window.updateMiningStageVisuals(false, false);
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(t('mining_claim_failed', 'Failed to claim mined $ORX. Please retry.'));
        }
    }
};
window.renderDailySevenDaysGrid = function () {
    const grid = document.getElementById('dailySevenDaysGrid');
    const claimBtn = document.getElementById('dailyCheckInClaimBtn');
    if (!grid) return;

    const t = window.t || ((k, f) => f || k);
    const user = window.currentUser || {};
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const lastClaim = parseInt(user.last_claim || 0, 10);
    const claimedToday = lastClaim > 0 && (now - lastClaim) < dayMs;
    const streak = parseInt(user.daily_streak || 0, 10);
    const activeDayIdx = claimedToday ? ((streak - 1) % 7) : (streak % 7);

    let html = '';
    window.ORX_SEVEN_DAY_REWARDS.forEach(function (rew, idx) {
        const isDone = claimedToday ? (idx <= activeDayIdx) : (idx < activeDayIdx);
        const isCurrent = !claimedToday && (idx === activeDayIdx);
        const cls = isDone ? 'day-box done' : (isCurrent ? 'day-box current' : 'day-box');
        html += `<div class="${cls}"><div class="day-lbl">${t('day_word', 'Day')} ${idx + 1}</div><div class="day-val" dir="ltr">+${rew.toFixed(3)}</div></div>`;
    });
    grid.innerHTML = html;

    if (claimBtn) {
        claimBtn.disabled = claimedToday;
        claimBtn.textContent = claimedToday ? ('✓ ' + t('claimed', 'Claimed')) : t('claim', 'CLAIM');
    }
};

window.claimDailyCheckIn = async function () {
    const t = window.t || ((k, f) => f || k);
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(t('conn_error', 'Connection error. Reload in Telegram.'));
            return;
        }
        const now = Date.now();
        const lastClaim = parseInt(window.currentUser.last_claim || 0, 10);
        const dayMs = 24 * 60 * 60 * 1000;

        if (lastClaim > 0 && (now - lastClaim) < dayMs) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(t('checkin_already_done', 'Daily check-in already claimed today.'));
            return;
        }

        const prevStreak = parseInt(window.currentUser.daily_streak || 0, 10);
        const isConsecutive = lastClaim > 0 && (now - lastClaim) < (dayMs * 2);
        const newStreak = isConsecutive ? (prevStreak + 1) : 1;
        const dayIndex = (newStreak - 1) % 7;
        const reward = window.ORX_SEVEN_DAY_REWARDS[dayIndex];
        const newBal = parseFloat((parseFloat(window.currentUser.balance || 0) + reward).toFixed(6));

        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal, daily_streak: newStreak, last_claim: now })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'daily_checkin_day_' + (dayIndex + 1),
            amount: reward
        });

        window.currentUser.balance = newBal;
        window.currentUser.daily_streak = newStreak;
        window.currentUser.last_claim = now;

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        window.renderDailySevenDaysGrid();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(t('checkin_failed', 'Daily check-in failed. Please retry.'));
    }
};
