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

window.loadCompletedTasksFromDB = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const { data, error } = await window.sbClient
            .from('user_logs')
            .select('action_type, created_at')
            .eq('tg_id', window.currentUser.tg_id)
            .order('created_at', { ascending: false })
            .limit(100);

        if (!error && Array.isArray(data)) {
            window.orxCompletedTaskIds.clear();
            window.orxClaimedHodlToday.clear();
            const cutoffMs = Date.now() - (24 * 60 * 60 * 1000);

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
    await window.loadCompletedTasksFromDB();
    window.renderDailyHodlTasks();
    window.renderPartnerTasks();
    window.renderCommunityTasks();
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
