// =========================================================================
// ORXcoin ($ORX) - Royal Tasks & Quests Engine (v4.6)
// Independent 24h Daily HODL Tiers + Ready "Coming Soon" Partner/Community Slots
// =========================================================================

window.ORX_HODL_TIERS = [
    { id: 'hodl_1', req: 1, reward: 0.005, titleKey: 'hodl_t1', fallback: 'Hold 1.00 $ORX' },
    { id: 'hodl_2', req: 5, reward: 0.015, titleKey: 'hodl_t2', fallback: 'Hold 5.00 $ORX' },
    { id: 'hodl_3', req: 10, reward: 0.035, titleKey: 'hodl_t3', fallback: 'Hold 10.00 $ORX' },
    { id: 'hodl_4', req: 25, reward: 0.080, titleKey: 'hodl_t4', fallback: 'Hold 25.00 $ORX' },
    { id: 'hodl_5', req: 50, reward: 0.180, titleKey: 'hodl_t5', fallback: 'Hold 50.00 $ORX' }
];

window.ORX_PARTNER_TASKS = [];
window.ORX_COMMUNITY_TASKS = [];

window.orxCompletedTaskIds = new Set();
window.orxClaimedHodlToday = new Set();

window.orxTasksTr = function (key, fallbackEn) {
    const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N['en']) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.orxFormatTokenDir = function (str) {
    return String(str || '').replace(/([+-]?\d+(?:\.\d+)?\s*)?\$ORX/g, function (match) {
        return '<span dir="ltr">' + match + '</span>';
    });
};

window.orxFormatTaskCountdown = function (ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return [
        String(hrs).padStart(2, '0'),
        String(mins).padStart(2, '0'),
        String(secs).padStart(2, '0')
    ].join(':');
};

window.renderVideoBoostTasks = function () {
    const container = document.getElementById('royalVideoTasksList');
    if (!container) return;

    const user = window.currentUser || {};
    const serverNow = (typeof window.getOrxServerNowMs === 'function')
        ? window.getOrxServerNowMs()
        : Date.now();

    // 1. Royal Vision Reward (+0.01 $ORX, 6h cooldown)
    const visionResetAt = parseInt(user.ad_reward_reset || 0, 10);
    const visionRemainingMs = Math.max(0, visionResetAt - serverNow);
    const visionOnCooldown = visionRemainingMs > 0;
    const visionStatusCls = visionOnCooldown ? 'status-cooldown' : 'status-available';
    const visionStatusTxt = visionOnCooldown
        ? window.orxTasksTr('task_status_cooldown', 'Cooldown')
        : window.orxTasksTr('task_status_available', 'Available');
    const visionSubText = window.orxFormatTokenDir(
        window.orxTasksTr('vision_sub', 'Watch a short sponsor message for +0.01 $ORX')
    );

    const visionCountdownHtml = visionOnCooldown
        ? `<div class="royal-task-meta-row"><span class="royal-task-timer-pill" id="visionTaskCountdown" dir="ltr">⏱ ${window.orxFormatTaskCountdown(visionRemainingMs)}</span></div>`
        : '';

    const visionBtnHtml = visionOnCooldown
        ? `<button class="royal-task-btn locked" type="button" disabled id="visionTaskActionBtn">${window.orxTasksTr('task_status_cooldown', 'Cooldown')}</button>`
        : `<button class="royal-task-btn ready" type="button" id="visionTaskActionBtn" onclick="window.triggerVisionAd()">${window.orxTasksTr('watch_earn', 'WATCH & EARN')}</button>`;

    // 2. Boost Mining Speed (+1.5% per video, 30 views / 24h renewal)
    const boostLimit = window.ORX_BOOST_DAILY_LIMIT || 30;
    const boostResetAt = parseInt(user.boost_reset || 0, 10);
    const boostWindowActive = boostResetAt > serverNow;
    const boostCount = boostWindowActive ? Math.min(boostLimit, parseInt(user.boost_count || 0, 10)) : 0;
    const boostLeft = Math.max(0, boostLimit - boostCount);
    const boostCompleted = boostCount >= boostLimit;
    const boostRemainingMs = boostWindowActive ? Math.max(0, boostResetAt - serverNow) : 0;
    const boostPct = Math.min(100, Math.round((boostCount / boostLimit) * 100));

    const boostStatusCls = boostCompleted ? 'status-completed' : 'status-available';
    const boostStatusTxt = boostCompleted
        ? window.orxTasksTr('task_status_completed', 'Completed')
        : window.orxTasksTr('task_status_available', 'Available');

    const boostCountdownHtml = (boostWindowActive && boostRemainingMs > 0 && boostCount > 0)
        ? `<span class="royal-task-timer-pill" id="boostTaskCountdown" dir="ltr">⏱ ${window.orxFormatTaskCountdown(boostRemainingMs)}</span>`
        : '';

    const boostBtnHtml = boostCompleted
        ? `<button class="royal-task-btn claimed" type="button" disabled>✓ ${window.orxTasksTr('completed', 'Done')}</button>`
        : `<button class="royal-task-btn ready" type="button" onclick="window.triggerBoostAd()">${window.orxTasksTr('watch_boost_btn', 'Boost +1.5%')}</button>`;

    const remainingLabel = window.orxTasksTr('remaining_views_lbl', 'Remaining');

    container.innerHTML = `
        <div class="royal-task-card royal-featured-task-card">
            <div class="royal-task-head-row">
                <div class="royal-task-info">
                    <span class="royal-task-icon royal-task-icon-badge">🎬</span>
                    <div class="royal-task-text-wrap">
                        <div class="royal-task-title">${window.orxTasksTr('vision_title', 'Royal Vision Reward')}</div>
                        <div class="royal-task-sub">${visionSubText}</div>
                    </div>
                </div>
                <span class="royal-task-status ${visionStatusCls}">${visionStatusTxt}</span>
            </div>
            <div class="royal-task-foot-row">
                <div class="royal-task-rewards-cluster">
                    <span class="royal-reward-chip" dir="ltr">+0.01 $ORX</span>
                    <span class="royal-cycle-chip" dir="ltr">6h</span>
                    ${visionCountdownHtml}
                </div>
                <div class="royal-task-action">${visionBtnHtml}</div>
            </div>
        </div>

        <div class="royal-task-card royal-featured-task-card">
            <div class="royal-task-head-row">
                <div class="royal-task-info">
                    <span class="royal-task-icon royal-task-icon-badge">⚡</span>
                    <div class="royal-task-text-wrap">
                        <div class="royal-task-title">${window.orxTasksTr('boost_task_title', 'Boost Mining Speed')}</div>
                        <div class="royal-task-sub">${window.orxTasksTr('boost_task_sub', 'Watch sponsor videos to boost mining speed (+1.5% each)')}</div>
                    </div>
                </div>
                <span class="royal-task-status ${boostStatusCls}">${boostStatusTxt}</span>
            </div>
            <div class="royal-boost-progress-wrap">
                <div class="royal-boost-progress-meta">
                    <span class="ltr-num" dir="ltr">${boostCount}/${boostLimit}</span>
                    <span>${remainingLabel}: <strong class="ltr-num" dir="ltr">${boostLeft}</strong></span>
                </div>
                <div class="royal-boost-progress-track">
                    <div class="royal-boost-progress-fill" style="width:${boostPct}%"></div>
                </div>
            </div>
            <div class="royal-task-foot-row">
                <div class="royal-task-rewards-cluster">
                    <span class="royal-reward-chip" dir="ltr">+1.5% / Ad</span>
                    <span class="royal-cycle-chip" dir="ltr">24h</span>
                    ${boostCountdownHtml}
                </div>
                <div class="royal-task-action">${boostBtnHtml}</div>
            </div>
        </div>
    `;
};

window.startTasksCountdownTicker = function () {
    if (window._orxTasksTickerId) return;
    window._orxTasksTickerId = setInterval(function () {
        const earnTab = document.getElementById('earnTab');
        if (!earnTab || !earnTab.classList.contains('active') || document.hidden) return;
        const user = window.currentUser;
        if (!user) return;

        const serverNow = (typeof window.getOrxServerNowMs === 'function')
            ? window.getOrxServerNowMs()
            : Date.now();

        const visionEl = document.getElementById('visionTaskCountdown');
        const visionResetAt = parseInt(user.ad_reward_reset || 0, 10);
        if (visionEl) {
            const rem = visionResetAt - serverNow;
            if (rem <= 0) {
                window.renderVideoBoostTasks();
                return;
            }
            visionEl.textContent = '⏱ ' + window.orxFormatTaskCountdown(rem);
        }

        const boostEl = document.getElementById('boostTaskCountdown');
        const boostResetAt = parseInt(user.boost_reset || 0, 10);
        if (boostEl) {
            const remB = boostResetAt - serverNow;
            if (remB <= 0) {
                if (typeof window.fetchServerAdTaskState === 'function') {
                    window.fetchServerAdTaskState().then(function () {
                        if (typeof window.updateUI === 'function') window.updateUI();
                    });
                } else {
                    window.renderVideoBoostTasks();
                }
                return;
            }
            boostEl.textContent = '⏱ ' + window.orxFormatTaskCountdown(remB);
        }
    }, 1000);
};

window.loadCompletedTasksFromDB = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const [{ data, error }] = await Promise.all([
            window.sbClient
                .from('user_logs')
                .select('action_type, created_at')
                .eq('tg_id', window.currentUser.tg_id)
                .order('created_at', { ascending: false })
                .limit(100),
            typeof window.fetchServerAdTaskState === 'function'
                ? window.fetchServerAdTaskState()
                : Promise.resolve(null)
        ]);

        if (!error && Array.isArray(data)) {
            window.orxCompletedTaskIds.clear();
            window.orxClaimedHodlToday.clear();
            const serverNow = (typeof window.getOrxServerNowMs === 'function')
                ? window.getOrxServerNowMs()
                : Date.now();
            const cutoffMs = serverNow - (24 * 60 * 60 * 1000);

            data.forEach(function (row) {
                if (!row.action_type) return;
                if (row.action_type.startsWith('task_')) {
                    window.orxCompletedTaskIds.add(row.action_type.replace('task_', ''));
                } else if (row.action_type.startsWith('hodl_')) {
                    const ts = row.created_at ? new Date(row.created_at).getTime() : 0;
                    if (ts > cutoffMs) {
                        window.orxClaimedHodlToday.add(row.action_type.replace('hodl_', ''));
                    }
                }
            });
        }
    } catch (err) {
        console.error('loadCompletedTasksFromDB error:', err);
    }
};

window.renderAllRoyalTasks = async function () {
    window.renderVideoBoostTasks();
    window.startTasksCountdownTicker();
    await window.loadCompletedTasksFromDB();
    window.renderVideoBoostTasks();
    window.renderDailyHodlTasks();
    window.renderPartnerTasks();
    window.renderCommunityTasks();
    if (typeof window.updateUI === 'function') {
        const bEl = document.getElementById('boostCountDisplay');
        if (bEl && window.currentUser) {
            const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
            const br = parseInt(window.currentUser.boost_reset || 0, 10);
            bEl.textContent = String(br > now ? Math.min(30, parseInt(window.currentUser.boost_count || 0, 10)) : 0);
        }
    }
};

window.renderDailyHodlTasks = function () {
    const container = document.getElementById('hodlQuestsList');
    if (!container) return;

    const user = window.currentUser || {};
    const bal = parseFloat(user.balance || 0);

    let html = '';
    window.ORX_HODL_TIERS.forEach(function (tier) {
        const isEligible = bal >= tier.req;
        const claimedThisTier = window.orxClaimedHodlToday.has(tier.id);
        const rawTitle = window.orxTasksTr(tier.titleKey, tier.fallback);
        const title = window.orxFormatTokenDir(rawTitle);
        let btnHtml = '';

        if (claimedThisTier) {
            btnHtml = `<button class="royal-task-btn claimed" disabled>✓ ${window.orxTasksTr('claimed', 'Claimed')}</button>`;
        } else if (isEligible) {
            btnHtml = `<button class="royal-task-btn ready" onclick="window.claimSingleHodlTask('${tier.id}', ${tier.req}, ${tier.reward})">${window.orxTasksTr('claim', 'CLAIM')} <span dir="ltr">+${tier.reward.toFixed(3)}</span></button>`;
        } else {
            btnHtml = `<button class="royal-task-btn locked" disabled dir="ltr">${bal.toFixed(2)} / ${tier.req} $ORX</button>`;
        }

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">🪙</span>
                <div class="royal-task-text-wrap">
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub"><span dir="ltr">+${tier.reward.toFixed(3)} $ORX</span> • ${window.orxTasksTr('daily_bonus', 'Daily Bonus')}</div>
                </div>
            </div>
            <div class="royal-task-action">${btnHtml}</div>
        </div>`;
    });

    container.innerHTML = html;
};
window.renderPartnerTasks = function () {
    const container = document.getElementById('partnerTasksList');
    if (!container) return;

    if (!Array.isArray(window.ORX_PARTNER_TASKS) || window.ORX_PARTNER_TASKS.length === 0) {
        container.innerHTML = `<div class="coming-soon-slot">${window.orxTasksTr('coming_soon_dots', 'Coming soon...')}</div>`;
        return;
    }

    let html = '';
    window.ORX_PARTNER_TASKS.forEach(function (task) {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = window.orxFormatTokenDir(window.orxTasksTr(task.titleKey, task.fallback));
        const btnHtml = done
            ? `<button class="royal-task-btn claimed" disabled>✓ ${window.orxTasksTr('completed', 'Done')}</button>`
            : `<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask('${task.id}', ${task.reward}, '${task.url || ''}', '${task.action || ''}')">${window.orxTasksTr('start_task', 'GO')} <span dir="ltr">+${task.reward.toFixed(3)}</span></button>`;

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">${task.icon || '💎'}</span>
                <div class="royal-task-text-wrap">
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub"><span dir="ltr">+${task.reward.toFixed(3)} $ORX</span> • ${window.orxTasksTr('partner_verified', 'Partner Task')}</div>
                </div>
            </div>
            <div class="royal-task-action">${btnHtml}</div>
        </div>`;
    });

    container.innerHTML = html;
};

window.renderCommunityTasks = function () {
    const container = document.getElementById('communityTasksList');
    if (!container) return;

    if (!Array.isArray(window.ORX_COMMUNITY_TASKS) || window.ORX_COMMUNITY_TASKS.length === 0) {
        container.innerHTML = `<div class="coming-soon-slot">${window.orxTasksTr('coming_soon_dots', 'Coming soon...')}</div>`;
        return;
    }

    let html = '';
    window.ORX_COMMUNITY_TASKS.forEach(function (task) {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = window.orxFormatTokenDir(window.orxTasksTr(task.titleKey, task.fallback));
        const btnHtml = done
            ? `<button class="royal-task-btn claimed" disabled>✓ ${window.orxTasksTr('completed', 'Done')}</button>`
            : `<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask('${task.id}', ${task.reward}, '${task.url || ''}', '${task.action || ''}')">${window.orxTasksTr('start_task', 'GO')} <span dir="ltr">+${task.reward.toFixed(3)}</span></button>`;

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">${task.icon || '📢'}</span>
                <div class="royal-task-text-wrap">
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub"><span dir="ltr">+${task.reward.toFixed(3)} $ORX</span> • ${window.orxTasksTr('community_task', 'Community')}</div>
                </div>
            </div>
            <div class="royal-task-action">${btnHtml}</div>
        </div>`;
    });

    container.innerHTML = html;
};

window.claimSingleHodlTask = async function (tierId, reqAmount, rewardAmount) {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.'));
            return;
        }
        const bal = parseFloat(window.currentUser.balance || 0);
        if (bal < reqAmount) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxFormatTokenDir(window.orxTasksTr('task_insufficient_err', 'Insufficient $ORX balance for this task.')));
            return;
        }
        if (window.orxClaimedHodlToday.has(tierId)) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_already_claimed_err', 'This daily task was already claimed today.'));
            return;
        }

        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        const newBal = parseFloat((bal + rewardAmount).toFixed(6));

        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'hodl_' + tierId,
            amount: rewardAmount
        });

        window.currentUser.balance = newBal;
        window.orxClaimedHodlToday.add(tierId);

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        window.renderDailyHodlTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
    }
};

window.executeSocialOrPartnerTask = async function (taskId, rewardAmount, url, action) {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.'));
            return;
        }
        if (window.orxCompletedTaskIds.has(taskId)) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_already_done_err', 'This task has already been completed.'));
            return;
        }

        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        if (url) {
            if (window.Telegram && window.Telegram.WebApp && url.includes('t.me')) {
                window.Telegram.WebApp.openTelegramLink(url);
            } else {
                window.open(url, '_blank');
            }
        }

        const newBal = parseFloat((parseFloat(window.currentUser.balance || 0) + rewardAmount).toFixed(6));
        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'task_' + taskId,
            amount: rewardAmount
        });

        window.currentUser.balance = newBal;
        window.orxCompletedTaskIds.add(taskId);

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        window.renderPartnerTasks();
        window.renderCommunityTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
    }
};
