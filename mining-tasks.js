// =========================================================================
// ORXcoin ($ORX) - Royal Tasks & Quests Engine (v4.5)
// Unlocked for all miners | Daily HODL, Partner & Community Tasks
// =========================================================================

window.ORX_HODL_TIERS = [
    { id: 'hodl_1', req: 1, reward: 0.005, titleKey: 'hodl_t1', fallback: 'Hold 1.00 $ORX' },
    { id: 'hodl_2', req: 5, reward: 0.015, titleKey: 'hodl_t2', fallback: 'Hold 5.00 $ORX' },
    { id: 'hodl_3', req: 10, reward: 0.035, titleKey: 'hodl_t3', fallback: 'Hold 10.00 $ORX' },
    { id: 'hodl_4', req: 25, reward: 0.080, titleKey: 'hodl_t4', fallback: 'Hold 25.00 $ORX' },
    { id: 'hodl_5', req: 50, reward: 0.180, titleKey: 'hodl_t5', fallback: 'Hold 50.00 $ORX' }
];

window.ORX_PARTNER_TASKS = [
    {
        id: 'partner_ton_ecosystem',
        reward: 0.025,
        titleKey: 'task_partner_ton',
        fallback: 'Explore TON Ecosystem Portal',
        url: 'https://ton.org/en/ecosystem',
        icon: '💎'
    },
    {
        id: 'partner_tonkeeper',
        reward: 0.020,
        titleKey: 'task_partner_wallet',
        fallback: 'Discover Tonkeeper Web3 Wallet',
        url: 'https://tonkeeper.com',
        icon: '🛡️'
    },
    {
        id: 'partner_getgems',
        reward: 0.020,
        titleKey: 'task_partner_nft',
        fallback: 'Visit Getgems TON Marketplace',
        url: 'https://getgems.io',
        icon: '👑'
    }
];

window.ORX_COMMUNITY_TASKS = [
    {
        id: 'comm_official_channel',
        reward: 0.030,
        titleKey: 'task_comm_channel',
        fallback: 'Join Official ORXcoin Channel',
        url: 'https://t.me/ORXcoin_mine_bot',
        icon: '📢'
    },
    {
        id: 'comm_share_bot',
        reward: 0.025,
        titleKey: 'task_comm_share',
        fallback: 'Share ORXcoin Bot with Allies',
        action: 'share',
        icon: '🤝'
    },
    {
        id: 'comm_daily_vision',
        reward: 0.015,
        titleKey: 'task_comm_protocol',
        fallback: 'Read ORX Transparency Vision',
        action: 'vision',
        icon: '📜'
    }
];

window.orxCompletedTaskIds = new Set();

window.loadCompletedTasksFromDB = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const { data, error } = await window.sbClient
            .from('user_logs')
            .select('action_type')
            .eq('tg_id', window.currentUser.tg_id);

        if (!error && Array.isArray(data)) {
            window.orxCompletedTaskIds.clear();
            data.forEach(row => {
                if (row.action_type && row.action_type.startsWith('task_')) {
                    window.orxCompletedTaskIds.add(row.action_type.replace('task_', ''));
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
    const now = Date.now();
    const resetTs = parseInt(user.hodl_claim_reset || 0, 10);
    const claimedToday = resetTs > now;
    const t = window.t || ((k, f) => f || k);

    let html = '';
    window.ORX_HODL_TIERS.forEach(tier => {
        const isEligible = bal >= tier.req;
        const title = t(tier.titleKey, tier.fallback);
        let btnHtml = '';

        if (claimedToday && isEligible) {
            btnHtml = `<button class="royal-task-btn claimed" disabled>✓ ${t('claimed', 'Claimed')}</button>`;
        } else if (isEligible) {
            btnHtml = `<button class="royal-task-btn ready" onclick="window.claimSingleHodlTask('${tier.id}', ${tier.req}, ${tier.reward})">${t('claim', 'CLAIM')} +${tier.reward.toFixed(3)}</button>`;
        } else {
            btnHtml = `<button class="royal-task-btn locked" disabled>${bal.toFixed(2)} / ${tier.req} $ORX</button>`;
        }

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">🪙</span>
                <div>
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub">+${tier.reward.toFixed(3)} $ORX • ${t('daily_bonus', 'Daily Bonus')}</div>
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

    const t = window.t || ((k, f) => f || k);
    let html = '';

    window.ORX_PARTNER_TASKS.forEach(task => {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = t(task.titleKey, task.fallback);
        const btnHtml = done
            ? `<button class="royal-task-btn claimed" disabled>✓ ${t('completed', 'Done')}</button>`
            : `<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask('${task.id}', ${task.reward}, '${task.url}', '')">${t('start_task', 'GO')} +${task.reward.toFixed(3)}</button>`;

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">${task.icon}</span>
                <div>
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub">+${task.reward.toFixed(3)} $ORX • ${t('partner_verified', 'Partner Task')}</div>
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

    const t = window.t || ((k, f) => f || k);
    let html = '';

    window.ORX_COMMUNITY_TASKS.forEach(task => {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = t(task.titleKey, task.fallback);
        const safeUrl = task.url || '';
        const safeAction = task.action || '';
        const btnHtml = done
            ? `<button class="royal-task-btn claimed" disabled>✓ ${t('completed', 'Done')}</button>`
            : `<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask('${task.id}', ${task.reward}, '${safeUrl}', '${safeAction}')">${t('start_task', 'GO')} +${task.reward.toFixed(3)}</button>`;

        html += `
        <div class="royal-task-card">
            <div class="royal-task-info">
                <span class="royal-task-icon">${task.icon}</span>
                <div>
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub">+${task.reward.toFixed(3)} $ORX • ${t('community_task', 'Community')}</div>
                </div>
            </div>
            <div class="royal-task-action">${btnHtml}</div>
        </div>`;
    });

    container.innerHTML = html;
};

window.claimSingleHodlTask = async function (tierId, reqAmount, rewardAmount) {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const bal = parseFloat(window.currentUser.balance || 0);
        if (bal < reqAmount) return;

        const now = Date.now();
        const resetTs = parseInt(window.currentUser.hodl_claim_reset || 0, 10);
        if (resetTs > now) return;

        if (typeof window.playTaskTone === 'function') window.playTaskTone();

        const nextReset = now + (24 * 60 * 60 * 1000);
        const newBal = parseFloat((bal + rewardAmount).toFixed(6));

        const { error } = await window.sbClient
            .from('users')
            .update({ balance: newBal, hodl_claim_reset: nextReset })
            .eq('tg_id', window.currentUser.tg_id);

        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'hodl_' + tierId,
            amount: rewardAmount
        });

        window.currentUser.balance = newBal;
        window.currentUser.hodl_claim_reset = nextReset;

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        window.renderDailyHodlTasks();
    } catch (err) {
        console.error('claimSingleHodlTask error:', err);
    }
};

window.executeSocialOrPartnerTask = async function (taskId, rewardAmount, url, action) {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        if (window.orxCompletedTaskIds.has(taskId)) return;

        if (typeof window.playTaskTone === 'function') window.playTaskTone();

        if (action === 'share' && typeof window.shareOnTelegram === 'function') {
            window.shareOnTelegram();
        } else if (action === 'vision' && typeof window.switchTab === 'function') {
            window.switchTab('economyTab');
        } else if (url) {
            if (window.Telegram && window.Telegram.WebApp && url.includes('t.me')) {
                window.Telegram.WebApp.openTelegramLink(url);
            } else {
                window.open(url, '_blank');
            }
        }

        const currentBal = parseFloat(window.currentUser.balance || 0);
        const newBal = parseFloat((currentBal + rewardAmount).toFixed(6));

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
        console.error('executeSocialOrPartnerTask error:', err);
    }
};
