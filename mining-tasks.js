// =========================================================================
// ORXcoin ($ORX) - Royal Tasks & Quests Engine (v6.3)
// 5-Tier Daily HODL System (10 / 25 / 50 / 100 / 250 ORX)
// Strict Pre-Launch Contract Gate + Independent 24h Rolling Cooldowns
// =========================================================================

window.ORX_HODL_COOLDOWN_MS = 24 * 60 * 60 * 1000;

window.ORX_HODL_TIERS = [
    { id: 'hodl_10', req: 10, reward: 0.035, titleKey: 'hodl_t1', fallback: 'Hold 10.00 $ORX' },
    { id: 'hodl_25', req: 25, reward: 0.088, titleKey: 'hodl_t2', fallback: 'Hold 25.00 $ORX' },
    { id: 'hodl_50', req: 50, reward: 0.175, titleKey: 'hodl_t3', fallback: 'Hold 50.00 $ORX' },
    { id: 'hodl_100', req: 100, reward: 0.350, titleKey: 'hodl_t4', fallback: 'Hold 100.00 $ORX' },
    { id: 'hodl_250', req: 250, reward: 0.875, titleKey: 'hodl_t5', fallback: 'Hold 250.00 $ORX' }
];

window.ORX_CANONICAL_HODL_IDS = new Set(
    window.ORX_HODL_TIERS.map(function (t) { return t.id; })
);

window.ORX_PARTNER_TASKS = [];
window.ORX_COMMUNITY_TASKS = [];

window.orxCompletedTaskIds = new Set();
window.orxClaimedHodlToday = new Set();
window.orxHodlClaimedAtMap = new Map();
window._orxHodlClaimPending = new Set();
window.ORX_HODL_CONTRACT_PENDING = typeof window.ORX_HODL_CONTRACT_PENDING === 'boolean' ? window.ORX_HODL_CONTRACT_PENDING : true;

window.orxTasksTr = function (key, fallbackEn) {
    const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N.en) || {};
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

window.getOrxTasksServerNowMs = function () {
    return (typeof window.getOrxServerNowMs === 'function')
        ? window.getOrxServerNowMs()
        : Date.now();
};

window.recordHodlTierClaimState = function (tierId, claimedAtMs) {
    if (!window.ORX_CANONICAL_HODL_IDS.has(tierId)) return;
    const ts = Number(claimedAtMs || 0);
    if (!Number.isFinite(ts) || ts <= 0) return;
    const prev = window.orxHodlClaimedAtMap.get(tierId) || 0;
    const best = Math.max(prev, ts);
    window.orxHodlClaimedAtMap.set(tierId, best);
    const now = window.getOrxTasksServerNowMs();
    if ((best + window.ORX_HODL_COOLDOWN_MS) > now) {
        window.orxClaimedHodlToday.add(tierId);
    } else {
        window.orxHodlClaimedAtMap.delete(tierId);
        window.orxClaimedHodlToday.delete(tierId);
    }
};

window.renderVideoBoostTasks = function () {
    const container = document.getElementById('royalVideoTasksList');
    if (!container) return;

    const user = window.currentUser || {};
    const serverNow = window.getOrxTasksServerNowMs();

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
        ? '<div class="royal-task-meta-row"><span class="royal-task-timer-pill" id="visionTaskCountdown" dir="ltr">⏱ ' + window.orxFormatTaskCountdown(visionRemainingMs) + '</span></div>'
        : '';

    const visionBtnHtml = visionOnCooldown
        ? '<button class="royal-task-btn locked" type="button" disabled id="visionTaskActionBtn">' + window.orxTasksTr('task_status_cooldown', 'Cooldown') + '</button>'
        : '<button class="royal-task-btn ready" type="button" id="visionTaskActionBtn" onclick="window.triggerVisionAd()">' + window.orxTasksTr('watch_earn', 'WATCH & EARN') + '</button>';

    container.innerHTML =
        '<div class="royal-task-card royal-featured-task-card">' +
            '<div class="royal-task-head-row">' +
                '<div class="royal-task-info">' +
                    '<span class="royal-task-icon royal-task-icon-badge">🎬</span>' +
                    '<div class="royal-task-text-wrap">' +
                        '<div class="royal-task-title">' + window.orxTasksTr('vision_title', 'Royal Vision Reward') + '</div>' +
                        '<div class="royal-task-sub">' + visionSubText + '</div>' +
                    '</div>' +
                '</div>' +
                '<span class="royal-task-status ' + visionStatusCls + '">' + visionStatusTxt + '</span>' +
            '</div>' +
            '<div class="royal-task-foot-row">' +
                '<div class="royal-task-rewards-cluster">' +
                    '<span class="royal-reward-chip" dir="ltr">+0.01 $ORX</span>' +
                    '<span class="royal-cycle-chip" dir="ltr">6h</span>' +
                    visionCountdownHtml +
                '</div>' +
                '<div class="royal-task-action">' + visionBtnHtml + '</div>' +
            '</div>' +
        '</div>';
};

window.startTasksCountdownTicker = function () {
    if (window._orxTasksTickerId) return;
    window._orxTasksTickerId = setInterval(function () {
        const earnTab = document.getElementById('earnTab');
        if (!earnTab || !earnTab.classList.contains('active') || document.hidden) return;
        const user = window.currentUser;
        if (!user) return;

        const serverNow = window.getOrxTasksServerNowMs();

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

        if (typeof document.querySelectorAll === 'function') {
            const hodlCdEls = document.querySelectorAll('[data-hodl-countdown]');
            let needsHodlRefresh = false;
            hodlCdEls.forEach(function (el) {
                const tid = el.getAttribute('data-hodl-countdown');
                if (!tid) return;
                const claimedAt = window.orxHodlClaimedAtMap.get(tid) || 0;
                if (!claimedAt) return;
                const remH = (claimedAt + window.ORX_HODL_COOLDOWN_MS) - serverNow;
                if (remH <= 0) {
                    window.orxHodlClaimedAtMap.delete(tid);
                    window.orxClaimedHodlToday.delete(tid);
                    needsHodlRefresh = true;
                } else {
                    el.textContent = '⏱ ' + window.orxFormatTaskCountdown(remH);
                }
            });
            if (needsHodlRefresh && typeof window.renderDailyHodlTasks === 'function') {
                window.renderDailyHodlTasks();
            }
        }
    }, 1000);
};

window.fetchServerHodlState = async function () {
    try {
        if (typeof window.orxInvokeWorker !== 'function') return null;
        const res = await window.orxInvokeWorker('get_tasks_state', {});
        if (!res.ok || !res.data) return null;
        return res.data;
    } catch (e) {
        return null;
    }
};

window.loadCompletedTasksFromDB = async function () {
    try {
        if (!window.currentUser || !window.currentUser.tg_id) return;
        const serverTasks = await window.fetchServerHodlState();
        if (!serverTasks) return;

        window.orxHodlClaimedAtMap.clear();
        window.orxClaimedHodlToday.clear();
        window.orxCompletedTaskIds.clear();

        const serverNow = Number(serverTasks.server_now_ms || window.getOrxTasksServerNowMs());
        const cutoffMs = serverNow - window.ORX_HODL_COOLDOWN_MS;

        if (Array.isArray(serverTasks.completed_tasks)) {
            serverTasks.completed_tasks.forEach(function (id) {
                if (id) window.orxCompletedTaskIds.add(String(id));
            });
        }

        if (serverTasks.cooldowns && typeof serverTasks.cooldowns === 'object') {
            Object.keys(serverTasks.cooldowns).forEach(function (tierId) {
                if (window.ORX_CANONICAL_HODL_IDS.has(tierId)) {
                    const ts = Number(serverTasks.cooldowns[tierId] || 0);
                    if (Number.isFinite(ts) && ts > cutoffMs) {
                        window.recordHodlTierClaimState(tierId, ts);
                    }
                }
            });
        }

        window.currentUser.ad_reward_reset = parseInt(serverTasks.ad_reward_reset || 0, 10);
        window.currentUser.boost_count = parseInt(serverTasks.boost_count || 0, 10);
        window.currentUser.boost_reset = parseInt(serverTasks.boost_reset || 0, 10);
        window.ORX_HODL_CONTRACT_PENDING = Boolean(serverTasks.contract_pending);
        if (Number.isFinite(Number(serverTasks.onchain_balance))) {
            window.ORX_ONCHAIN_BALANCE = Number(serverTasks.onchain_balance);
        }
    } catch (err) {
        console.error('loadCompletedTasksFromDB error:', err);
    }
};

window.renderAllRoyalTasks = async function () {
    window.renderVideoBoostTasks();
    window.renderDailyHodlTasks();
    window.renderPartnerTasks();
    window.renderCommunityTasks();
    window.startTasksCountdownTicker();
    await window.loadCompletedTasksFromDB();
    window.renderVideoBoostTasks();
    window.renderDailyHodlTasks();
    window.renderPartnerTasks();
    window.renderCommunityTasks();
    if (typeof window.updateUI === 'function') {
        const bEl = document.getElementById('boostCountDisplay');
        if (bEl && window.currentUser) {
            const now = window.getOrxTasksServerNowMs();
            const br = parseInt(window.currentUser.boost_reset || 0, 10);
            bEl.textContent = String(br > now ? Math.min(30, parseInt(window.currentUser.boost_count || 0, 10)) : 0);
        }
    }
};

window.getOrxConnectedWalletHodlState = function () {
    const user = window.currentUser || {};
    const walletAddr = String(user.wallet_address || window.connectedWalletAddress || '').trim();
    const hasConnectedWallet = walletAddr.length > 20;
    const contractPending = Boolean(window.ORX_HODL_CONTRACT_PENDING);
    const rawOnChain = contractPending ? 0 : Number(window.ORX_ONCHAIN_BALANCE || 0);
    const walletOrxBal = (hasConnectedWallet && Number.isFinite(rawOnChain) && rawOnChain > 0) ? rawOnChain : 0;
    return {
        hasConnectedWallet: hasConnectedWallet,
        contractPending: contractPending,
        walletAddr: walletAddr,
        walletOrxBal: walletOrxBal
    };
};

window.renderDailyHodlTasks = function () {
    const container = document.getElementById('hodlQuestsList');
    if (!container) return;

    const hodlState = window.getOrxConnectedWalletHodlState();
    const bal = hodlState.walletOrxBal;
    const isConnected = hodlState.hasConnectedWallet;
    const contractPending = hodlState.contractPending;
    const serverNow = window.getOrxTasksServerNowMs();

    const walletBalLbl = window.orxTasksTr('hodl_wallet_bal_lbl', 'Connected TON Wallet $ORX');
    const connectPrompt = window.orxTasksTr('hodl_connect_prompt', 'Connect your TON wallet to verify on-chain $ORX holdings.');
    const pendingNotice = window.orxTasksTr('hodl_contract_pending_notice', 'Pre-Launch: On-chain $ORX contract pending deployment.');
    const connectBtnTxt = window.orxTasksTr('connect_wallet', 'Connect TON Wallet');

    let alertBlock = '';
    if (!isConnected) {
        alertBlock = '<div class="hodl-wallet-alert-row">' +
            '<span class="hodl-wallet-alert-txt">' + window.orxFormatTokenDir(connectPrompt) + '</span>' +
            '<button class="hodl-quick-connect-btn" type="button" onclick="window.connectSovereignWallet()">' + connectBtnTxt + '</button>' +
            '</div>';
    } else if (contractPending) {
        alertBlock = '<div class="hodl-wallet-alert-row">' +
            '<span class="hodl-wallet-alert-txt">' + window.orxFormatTokenDir(pendingNotice) + '</span>' +
            '</div>';
    }

    let html = '<div class="hodl-wallet-banner ' + (isConnected ? 'is-connected' : 'is-disconnected') + '">' +
        '<div class="hodl-wallet-banner-top">' +
            '<span class="hodl-wallet-lbl">' + window.orxFormatTokenDir(walletBalLbl) + '</span>' +
            '<strong class="hodl-wallet-val ltr-num" dir="ltr">' + bal.toFixed(2) + ' $ORX</strong>' +
        '</div>' +
        alertBlock +
    '</div>';

    window.ORX_HODL_TIERS.forEach(function (tier) {
        const claimedAt = window.orxHodlClaimedAtMap.get(tier.id) || 0;
        let remainingMs = claimedAt > 0 ? Math.max(0, (claimedAt + window.ORX_HODL_COOLDOWN_MS) - serverNow) : 0;
        if (claimedAt > 0 && remainingMs <= 0) {
            window.orxHodlClaimedAtMap.delete(tier.id);
            window.orxClaimedHodlToday.delete(tier.id);
            remainingMs = 0;
        }
        const isOnCooldown = remainingMs > 0;
        const isEligible = !contractPending && isConnected && (bal >= tier.req);
        const rawTitle = window.orxTasksTr(tier.titleKey, tier.fallback);
        const title = window.orxFormatTokenDir(rawTitle);

        let btnHtml = '';
        let cooldownMetaHtml = '';

        if (isOnCooldown) {
            btnHtml = '<button class="royal-task-btn claimed" type="button" disabled>✓ ' + window.orxTasksTr('claimed', 'Claimed') + '</button>';
            cooldownMetaHtml = '<div class="royal-task-meta-row"><span class="royal-task-timer-pill" data-hodl-countdown="' + tier.id + '" dir="ltr">⏱ ' + window.orxFormatTaskCountdown(remainingMs) + '</span></div>';
        } else if (isEligible) {
            btnHtml = '<button class="royal-task-btn ready" type="button" onclick="window.claimSingleHodlTask(\'' + tier.id + '\')">' + window.orxTasksTr('claim', 'CLAIM') + ' <span dir="ltr">+' + tier.reward.toFixed(3) + '</span></button>';
        } else {
            btnHtml = '<button class="royal-task-btn locked" type="button" disabled dir="ltr">' + bal.toFixed(2) + ' / ' + tier.req + ' $ORX</button>';
        }

        html += '<div class="royal-task-card" data-hodl-tier="' + tier.id + '">' +
            '<div class="royal-task-info">' +
                '<span class="royal-task-icon">🪙</span>' +
                '<div class="royal-task-text-wrap">' +
                    '<div class="royal-task-title">' + title + '</div>' +
                    '<div class="royal-task-sub"><span dir="ltr">+' + tier.reward.toFixed(3) + ' $ORX</span> • ' + window.orxTasksTr('daily_bonus', 'Daily Bonus') + '</div>' +
                    cooldownMetaHtml +
                '</div>' +
            '</div>' +
            '<div class="royal-task-action">' + btnHtml + '</div>' +
        '</div>';
    });

    container.innerHTML = html;
};

window.renderPartnerTasks = function () {
    const container = document.getElementById('partnerTasksList');
    if (!container) return;

    if (!Array.isArray(window.ORX_PARTNER_TASKS) || window.ORX_PARTNER_TASKS.length === 0) {
        container.innerHTML = '<div class="coming-soon-slot">' + window.orxTasksTr('coming_soon_dots', 'Coming soon...') + '</div>';
        return;
    }

    let html = '';
    window.ORX_PARTNER_TASKS.forEach(function (task) {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = window.orxFormatTokenDir(window.orxTasksTr(task.titleKey, task.fallback));
        const btnHtml = done
            ? '<button class="royal-task-btn claimed" disabled>✓ ' + window.orxTasksTr('completed', 'Done') + '</button>'
            : '<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask(\'' + task.id + '\', ' + task.reward + ', \'' + (task.url || '') + '\', \'' + (task.action || '') + '\')">' + window.orxTasksTr('start_task', 'GO') + ' <span dir="ltr">+' + task.reward.toFixed(3) + '</span></button>';

        html += '<div class="royal-task-card">' +
            '<div class="royal-task-info">' +
                '<span class="royal-task-icon">' + (task.icon || '💎') + '</span>' +
                '<div class="royal-task-text-wrap">' +
                    '<div class="royal-task-title">' + title + '</div>' +
                    '<div class="royal-task-sub"><span dir="ltr">+' + task.reward.toFixed(3) + ' $ORX</span> • ' + window.orxTasksTr('partner_verified', 'Partner Task') + '</div>' +
                '</div>' +
            '</div>' +
            '<div class="royal-task-action">' + btnHtml + '</div>' +
        '</div>';
    });

    container.innerHTML = html;
};

window.renderCommunityTasks = function () {
    const container = document.getElementById('communityTasksList');
    if (!container) return;

    if (!Array.isArray(window.ORX_COMMUNITY_TASKS) || window.ORX_COMMUNITY_TASKS.length === 0) {
        container.innerHTML = '<div class="coming-soon-slot">' + window.orxTasksTr('coming_soon_dots', 'Coming soon...') + '</div>';
        return;
    }

    let html = '';
    window.ORX_COMMUNITY_TASKS.forEach(function (task) {
        const done = window.orxCompletedTaskIds.has(task.id);
        const title = window.orxFormatTokenDir(window.orxTasksTr(task.titleKey, task.fallback));
        const btnHtml = done
            ? '<button class="royal-task-btn claimed" disabled>✓ ' + window.orxTasksTr('completed', 'Done') + '</button>'
            : '<button class="royal-task-btn ready" onclick="window.executeSocialOrPartnerTask(\'' + task.id + '\', ' + task.reward + ', \'' + (task.url || '') + '\', \'' + (task.action || '') + '\')">' + window.orxTasksTr('start_task', 'GO') + ' <span dir="ltr">+' + task.reward.toFixed(3) + '</span></button>';

        html += '<div class="royal-task-card">' +
            '<div class="royal-task-info">' +
                '<span class="royal-task-icon">' + (task.icon || '📢') + '</span>' +
                '<div class="royal-task-text-wrap">' +
                    '<div class="royal-task-title">' + title + '</div>' +
                    '<div class="royal-task-sub"><span dir="ltr">+' + task.reward.toFixed(3) + ' $ORX</span> • ' + window.orxTasksTr('community_task', 'Community') + '</div>' +
                '</div>' +
            '</div>' +
            '<div class="royal-task-action">' + btnHtml + '</div>' +
        '</div>';
    });

    container.innerHTML = html;
};

window.claimSingleHodlTask = async function (tierId) {
    const tier = window.ORX_HODL_TIERS.find(function (t) { return t.id === tierId; });
    if (!tier) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
        return;
    }
    if (window._orxHodlClaimPending.has(tier.id)) return;

    try {
        window._orxHodlClaimPending.add(tier.id);

        if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.'));
            return;
        }
        const hodlState = window.getOrxConnectedWalletHodlState();
        if (hodlState.contractPending) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxFormatTokenDir(window.orxTasksTr('hodl_contract_pending_notice', 'Pre-Launch: On-chain $ORX contract pending deployment.')));
            }
            window.renderDailyHodlTasks();
            return;
        }
        if (!hodlState.hasConnectedWallet) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxFormatTokenDir(window.orxTasksTr('hodl_connect_prompt', 'Connect your TON wallet to verify on-chain $ORX holdings.')));
            return;
        }
        if (hodlState.walletOrxBal < tier.req) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxFormatTokenDir(window.orxTasksTr('hodl_wallet_req_err', 'Your connected TON wallet must hold the required $ORX balance.')));
            return;
        }

        const serverNow = window.getOrxTasksServerNowMs();
        const claimedAt = window.orxHodlClaimedAtMap.get(tier.id) || 0;
        if (claimedAt > 0 && (claimedAt + window.ORX_HODL_COOLDOWN_MS) > serverNow) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_already_claimed_err', 'This daily task was already claimed within the last 24 hours.'));
            window.renderDailyHodlTasks();
            return;
        }

        if (typeof window.playTaskTone === 'function') window.playTaskTone();

        const res = await window.orxInvokeWorker('claim_hodl_task', {
            tier_id: tier.id,
            wallet_address: hodlState.walletAddr
        });
        const json = res.data || {};

        if (res.ok && json.ok) {
            const currentBotBal = parseFloat(window.currentUser.balance || 0);
            const serverBal = Number(json.new_balance);
            window.currentUser.balance = Number.isFinite(serverBal)
                ? parseFloat(serverBal.toFixed(6))
                : parseFloat((currentBotBal + tier.reward).toFixed(6));
            if (Number.isFinite(Number(json.onchain_balance))) {
                window.ORX_ONCHAIN_BALANCE = Number(json.onchain_balance);
            }
            const claimedMs = Number(json.claimed_at_ms || serverNow);
            window.recordHodlTierClaimState(tier.id, claimedMs);
            if (typeof window.playRewardSound === 'function') window.playRewardSound();
            if (typeof window.updateUI === 'function') window.updateUI();
            window.renderDailyHodlTasks();
            return;
        }

        if (json.last_claimed_at_ms) {
            window.recordHodlTierClaimState(tier.id, Number(json.last_claimed_at_ms));
            window.renderDailyHodlTasks();
        }

        let errMsg = window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.');
        if (res.status === 412 || json.code === 'ORX_CONTRACT_PENDING') {
            window.ORX_HODL_CONTRACT_PENDING = true;
            window.ORX_ONCHAIN_BALANCE = 0;
            window.renderDailyHodlTasks();
            errMsg = window.orxFormatTokenDir(window.orxTasksTr('hodl_contract_pending_notice', 'Pre-Launch: On-chain $ORX contract pending deployment.'));
        } else if (json.code === 'WALLET_NOT_CONNECTED') {
            errMsg = window.orxFormatTokenDir(window.orxTasksTr('hodl_connect_prompt', 'Connect your TON wallet to verify on-chain $ORX holdings.'));
        } else if (json.code === 'INSUFFICIENT_HODL_BALANCE') {
            if (Number.isFinite(Number(json.onchain_balance))) {
                window.ORX_ONCHAIN_BALANCE = Number(json.onchain_balance);
                window.renderDailyHodlTasks();
            }
            errMsg = window.orxFormatTokenDir(window.orxTasksTr('hodl_wallet_req_err', 'Your connected TON wallet must hold the required $ORX balance.'));
        } else if (json.code === 'HODL_COOLDOWN_ACTIVE') {
            errMsg = window.orxTasksTr('task_already_claimed_err', 'This daily task was already claimed within the last 24 hours.');
        } else if (json.code === 'TON_VERIFICATION_UNAVAILABLE') {
            errMsg = window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.');
        }
        if (typeof window.showRoyalError === 'function') window.showRoyalError(errMsg);
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
    } finally {
        window._orxHodlClaimPending.delete(tier.id);
    }
};

window.executeSocialOrPartnerTask = async function (taskId, rewardAmount, url) {
    try {
        if (!window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.'));
            return;
        }
        if (window.orxCompletedTaskIds.has(taskId)) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_already_done_err', 'This task has already been completed.'));
            return;
        }
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        if (url) {
            if (window.Telegram && window.Telegram.WebApp && url.includes('t.me') && typeof window.Telegram.WebApp.openTelegramLink === 'function') {
                window.Telegram.WebApp.openTelegramLink(url);
            } else if (window.Telegram && window.Telegram.WebApp && typeof window.Telegram.WebApp.openLink === 'function') {
                window.Telegram.WebApp.openLink(url);
            } else {
                const a = document.createElement('a');
                a.href = url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            }
        }
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
    }
};
