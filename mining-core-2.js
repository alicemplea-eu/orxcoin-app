// =========================================================================
// ORXcoin ($ORX) - Mining Session Actions & 7-Day Check-In (v4.9 - Part 2)
// Sub-module for mining-core.js
// =========================================================================

window.ORX_SEVEN_DAY_REWARDS = [0.005, 0.008, 0.012, 0.016, 0.022, 0.030, 0.050];

window.orxCore2Tr = function (key, fallbackEn) {
    const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N['en']) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.syncOrxLivingStage = function (isActive) {
    const stageBox = document.getElementById('miningStageBox') || document.querySelector('.mining-stage-wrapper');
    if (isActive) {
        document.body.classList.add('mining-active');
        if (stageBox) stageBox.classList.add('mining-active');
    } else {
        document.body.classList.remove('mining-active');
        if (stageBox) stageBox.classList.remove('mining-active');
    }
};

window.dispatchMiningFinishedNotification = async function () {
    try {
        if (!window.currentUser || !window.currentUser.tg_id) return;
        const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
        if (!miningEnd || miningEnd > Date.now()) return;
        if (window.currentUser.notified === true || window.endNotificationTriggered === true) return;
        window.endNotificationTriggered = true;

        const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
        const res = await fetch('https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': 'sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ',
                'Authorization': 'Bearer sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ'
            },
            body: JSON.stringify({
                action: 'notify_mining_completed',
                tg_id: Number(window.currentUser.tg_id),
                initData: initData
            })
        });

        if (!res.ok) {
            window.endNotificationTriggered = false;
            return;
        }
        const data = await res.json().catch(function () { return null; });
        if (data && data.ok && !data.too_early) {
            window.currentUser.notified = true;
        } else {
            window.endNotificationTriggered = false;
        }
    } catch (e) {
        window.endNotificationTriggered = false;
    }
};

window.handleMainMiningAction = async function () {
    if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('conn_error', 'Connection error. Please reload inside Telegram.'));
        }
        return;
    }
    const now = Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) return;
    if (miningEnd > 0 && miningEnd <= now) {
        if (typeof window.guardRoyalAction === 'function') {
            window.guardRoyalAction('claim_mining', function () {
                window.claimCompletedMiningSession();
            });
        } else {
            await window.claimCompletedMiningSession();
        }
    } else {
        if (typeof window.guardRoyalAction === 'function') {
            window.guardRoyalAction('start_mining', function () {
                window.startNewMiningSession();
            });
        } else {
            await window.startNewMiningSession();
        }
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
        window.syncOrxLivingStage(true);
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        if (typeof window.updateMiningStageVisuals === 'function') window.updateMiningStageVisuals(true, false);
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('mining_start_failed', 'Failed to start mining session. Try again.'));
        }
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
        window.syncOrxLivingStage(false);
        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateMiningStageVisuals === 'function') window.updateMiningStageVisuals(false, false);
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            const rawMsg = window.orxCore2Tr('mining_claim_failed', 'Failed to claim mined $ORX. Please retry.');
            const safeMsg = rawMsg.replace(/\$ORX/g, '<span dir="ltr">$ORX</span>');
            window.showRoyalError(safeMsg);
        }
    }
};

window.renderDailySevenDaysGrid = function () {
    const grid = document.getElementById('dailySevenDaysGrid');
    const claimBtn = document.getElementById('dailyCheckInClaimBtn');
    if (!grid) return;

    const user = window.currentUser || {};
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const lastClaim = parseInt(user.last_claim || 0, 10);
    const claimedToday = lastClaim > 0 && (now - lastClaim) < dayMs;
    const streak = parseInt(user.daily_streak || 0, 10);
    // Cycle 1 starts with all 7 lit; claiming Day 1 dims D1, claiming D2 dims D1-D2, ..., after D7 resets cleanly to D1 all lit
    const completedCount = claimedToday ? (((streak - 1) % 7) + 1) : (streak % 7);

    let html = '';
    window.ORX_SEVEN_DAY_REWARDS.forEach(function (rew, idx) {
        const isCompleted = idx < completedCount;
        const isCurrent = !claimedToday && (idx === completedCount);
        const isSeventh = idx === 6;
        const cls = isCompleted
            ? 'day-box done day-completed day-dimmed'
            : (isCurrent ? 'day-box current day-lit' : 'day-box day-lit');

        const nodeIconSvg = isSeventh
            ? `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                   <rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" stroke-width="2"/>
                   <rect x="3" y="7" width="18" height="3.5" rx="1" stroke="currentColor" stroke-width="1.8"/>
                   <path d="M12 7V20" stroke="currentColor" stroke-width="1.8"/>
                   <path d="M12 7C10.5 4.5 7.5 4.5 7.5 6.5C7.5 7 9.5 7 12 7ZM12 7C13.5 4.5 16.5 4.5 16.5 6.5C16.5 7 14.5 7 12 7Z" stroke="currentColor" stroke-width="1.5"/>
               </svg>`
            : `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                   <path d="M6.5 12.5L10.2 16.2L17.8 8.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
               </svg>`;

        html += `
        <div class="${cls}">
            <div class="day-circle-node">${nodeIconSvg}</div>
            <div class="day-lbl" dir="ltr">D${idx + 1}</div>
            <div class="day-val" dir="ltr">+${rew.toFixed(3)}</div>
        </div>`;
    });
    grid.innerHTML = html;

    if (claimBtn) {
        claimBtn.disabled = claimedToday;
        claimBtn.textContent = claimedToday ? ('✓ ' + window.orxCore2Tr('claimed', 'Claimed')) : window.orxCore2Tr('claim', 'CLAIM');
    }
};

window.claimDailyCheckIn = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxCore2Tr('conn_error', 'Connection error. Please reload inside Telegram.'));
            }
            return;
        }
        const now = Date.now();
        const lastClaim = parseInt(window.currentUser.last_claim || 0, 10);
        const dayMs = 24 * 60 * 60 * 1000;

        if (lastClaim > 0 && (now - lastClaim) < dayMs) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxCore2Tr('checkin_already_done', 'Daily check-in already claimed today.'));
            }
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
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('checkin_failed', 'Daily check-in failed. Please retry.'));
        }
    }
};

setInterval(function () {
    if (!window.currentUser) return;
    const now = Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) {
        window.syncOrxLivingStage(true);
    } else {
        window.syncOrxLivingStage(false);
        if (miningEnd > 0 && miningEnd <= now && !window.currentUser.notified) {
            window.dispatchMiningFinishedNotification();
        }
    }
}, 2000);
