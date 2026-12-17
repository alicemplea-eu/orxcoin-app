// =========================================================================
// ORXcoin ($ORX) - Royal Tasks & Quests Engine (v6.2)
// 5-Tier Daily HODL System (10 / 25 / 50 / 100 / 250 ORX)
// Independent 24h Rolling Cooldown per Tier + Server TON Verification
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

    // Royal Vision Reward (+0.01 $ORX, 6h cooldown)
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
    `;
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
        const initData = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;
        const workerUrl = window.ORX_HYPER_WORKER_URL;
        if (!initData || !workerUrl || typeof fetch !== 'function') return null;

        const resp = await fetch(workerUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                apikey: window.SUPABASE_ANON_KEY || '',
                Authorization: 'Bearer ' + (window.SUPABASE_ANON_KEY || '')
            },
            body: JSON.stringify({
                action: 'get_hodl_state',
                initData: initData
            })
        });
        if (!resp.ok) return null;
        const json = await resp.json().catch(function () { return null; });
        if (!json || !json.ok) return null;
        return json;
    } catch (e) {
        return null;
    }
};

window.loadCompletedTasksFromDB = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        if (typeof window.syncOrxServerClock === 'function') {
            await window.syncOrxServerClock();
        }

        const [{ data, error }, , serverHodl] = await Promise.all([
            window.sbClient
                .from('user_logs')
                .select('action_type, created_at')
                .eq('tg_id', window.currentUser.tg_id)
                .order('created_at', { ascending: false })
                .limit(120),
            typeof window.fetchServerAdTaskState === 'function'
                ? window.fetchServerAdTaskState()
                : Promise.resolve(null),
            window.fetchServerHodlState()
        ]);

        window.orxHodlClaimedAtMap.clear();
        window.orxClaimedHodlToday.clear();

        const serverNow = window.getOrxTasksServerNowMs();
        const cutoffMs = serverNow - window.ORX_HODL_COOLDOWN_MS;

        if (!error && Array.isArray(data)) {
            window.orxCompletedTaskIds.clear();
            data.forEach(function (row) {
                if (!row || !row.action_type) return;
                if (row.action_type.startsWith('task_')) {
                    window.orxCompletedTaskIds.add(row.action_type.replace('task_', ''));
                } else if (window.ORX_CANONICAL_HODL_IDS.has(row.action_type)) {
                    const ts = row.created_at ? new Date(row.created_at).getTime() : 0;
                    if (Number.isFinite(ts) && ts > cutoffMs) {
                        window.recordHodlTierClaimState(row.action_type, ts);
                    }
                }
            });
        }

        if (serverHodl && serverHodl.cooldowns && typeof serverHodl.cooldowns === 'object') {
            Object.keys(serverHodl.cooldowns).forEach(function (tierId) {
                if (window.ORX_CANONICAL_HODL_IDS.has(tierId)) {
                    const ts = Number(serverHodl.cooldowns[tierId] || 0);
                    if (Number.isFinite(ts) && ts > cutoffMs) {
                        window.recordHodlTierClaimState(tierId, ts);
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
    const rawOnChain = Number(window.ORX_ONCHAIN_BALANCE || 0);
    const walletOrxBal = (hasConnectedWallet && Number.isFinite(rawOnChain) && rawOnChain > 0) ? rawOnChain : 0;
    return {
        hasConnectedWallet: hasConnectedWallet,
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
    const serverNow = window.getOrxTasksServerNowMs();

    const walletBalLbl = window.orxTasksTr('hodl_wallet_bal_lbl', 'Connected TON Wallet $ORX');
    const connectPrompt = window.orxTasksTr('hodl_connect_prompt', 'Connect your TON wallet to verify on-chain $ORX holdings.');
    const connectBtnTxt = window.orxTasksTr('connect_wallet', 'Connect TON Wallet');

    let html = `
        <div class="hodl-wallet-banner ${isConnected ? 'is-connected' : 'is-disconnected'}">
            <div class="hodl-wallet-banner-top">
                <span class="hodl-wallet-lbl">${window.orxFormatTokenDir(walletBalLbl)}</span>
                <strong class="hodl-wallet-val ltr-num" dir="ltr">${bal.toFixed(2)} $ORX</strong>
            </div>
            ${isConnected ? '' : `
            <div class="hodl-wallet-alert-row">
                <span class="hodl-wallet-alert-txt">${window.orxFormatTokenDir(connectPrompt)}</span>
                <button class="hodl-quick-connect-btn" type="button" onclick="window.connectSovereignWallet()">${connectBtnTxt}</button>
            </div>`}
        </div>
    `;

    window.ORX_HODL_TIERS.forEach(function (tier) {
        const claimedAt = window.orxHodlClaimedAtMap.get(tier.id) || 0;
        let remainingMs = claimedAt > 0 ? Math.max(0, (claimedAt + window.ORX_HODL_COOLDOWN_MS) - serverNow) : 0;
        if (claimedAt > 0 && remainingMs <= 0) {
            window.orxHodlClaimedAtMap.delete(tier.id);
            window.orxClaimedHodlToday.delete(tier.id);
            remainingMs = 0;
        }
        const isOnCooldown = remainingMs > 0;
        const isEligible = isConnected && (bal >= tier.req);
        const rawTitle = window.orxTasksTr(tier.titleKey, tier.fallback);
        const title = window.orxFormatTokenDir(rawTitle);

        let btnHtml = '';
        let cooldownMetaHtml = '';

        if (isOnCooldown) {
            btnHtml = `<button class="royal-task-btn claimed" type="button" disabled>✓ ${window.orxTasksTr('claimed', 'Claimed')}</button>`;
            cooldownMetaHtml = `<div class="royal-task-meta-row"><span class="royal-task-timer-pill" data-hodl-countdown="${tier.id}" dir="ltr">⏱ ${window.orxFormatTaskCountdown(remainingMs)}</span></div>`;
        } else if (isEligible) {
            btnHtml = `<button class="royal-task-btn ready" type="button" onclick="window.claimSingleHodlTask('${tier.id}', ${tier.req}, ${tier.reward})">${window.orxTasksTr('claim', 'CLAIM')} <span dir="ltr">+${tier.reward.toFixed(3)}</span></button>`;
        } else {
            btnHtml = `<button class="royal-task-btn locked" type="button" disabled dir="ltr">${bal.toFixed(2)} / ${tier.req} $ORX</button>`;
        }

        html += `
        <div class="royal-task-card" data-hodl-tier="${tier.id}">
            <div class="royal-task-info">
                <span class="royal-task-icon">🪙</span>
                <div class="royal-task-text-wrap">
                    <div class="royal-task-title">${title}</div>
                    <div class="royal-task-sub"><span dir="ltr">+${tier.reward.toFixed(3)} $ORX</span> • ${window.orxTasksTr('daily_bonus', 'Daily Bonus')}</div>
                    ${cooldownMetaHtml}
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

window.claimSingleHodlTask = async function (tierId) {
    const tier = window.ORX_HODL_TIERS.find(function (t) { return t.id === tierId; });
    if (!tier) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
        return;
    }
    if (window._orxHodlClaimPending.has(tier.id)) return;

    try {
        window._orxHodlClaimPending.add(tier.id);

        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_conn_err', 'Connection error. Unable to verify task.'));
            return;
        }
        const hodlState = window.getOrxConnectedWalletHodlState();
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

        const initData = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;
        const workerUrl = window.ORX_HYPER_WORKER_URL;
        let useClientFallback = !initData || !workerUrl || typeof fetch !== 'function';

        if (!useClientFallback) {
            const resp = await fetch(workerUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    apikey: window.SUPABASE_ANON_KEY || '',
                    Authorization: 'Bearer ' + (window.SUPABASE_ANON_KEY || '')
                },
                body: JSON.stringify({
                    action: 'claim_hodl_task',
                    initData: initData,
                    tier_id: tier.id,
                    wallet_address: hodlState.walletAddr
                })
            });
            const json = await resp.json().catch(function () { return {}; });

            if (resp.ok && json && json.ok) {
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

            if (resp.status === 400 && /Unsupported action/i.test(String(json.error || ''))) {
                useClientFallback = true;
            } else {
                if (json && json.last_claimed_at_ms) {
                    window.recordHodlTierClaimState(tier.id, Number(json.last_claimed_at_ms));
                    window.renderDailyHodlTasks();
                }
                let errMsg = window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.');
                if (json.code === 'WALLET_NOT_CONNECTED') {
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
                return;
            }
        }

        if (useClientFallback) {
            const logsTable = window.sbClient.from('user_logs');
            if (logsTable && typeof logsTable.select === 'function') {
                const cutoffIso = new Date(serverNow - window.ORX_HODL_COOLDOWN_MS).toISOString();
                const { data: recentRows } = await logsTable
                    .select('created_at')
                    .eq('tg_id', window.currentUser.tg_id)
                    .eq('action_type', tier.id)
                    .gte('created_at', cutoffIso)
                    .order('created_at', { ascending: false })
                    .limit(1);

                if (Array.isArray(recentRows) && recentRows.length > 0 && recentRows[0].created_at) {
                    const existingTs = new Date(recentRows[0].created_at).getTime();
                    if (Number.isFinite(existingTs) && (existingTs + window.ORX_HODL_COOLDOWN_MS) > serverNow) {
                        window.recordHodlTierClaimState(tier.id, existingTs);
                        window.renderDailyHodlTasks();
                        if (typeof window.showRoyalError === 'function') {
                            window.showRoyalError(window.orxTasksTr('task_already_claimed_err', 'This daily task was already claimed within the last 24 hours.'));
                        }
                        return;
                    }
                }
            }

            const currentBotBal = parseFloat(window.currentUser.balance || 0);
            const newBal = parseFloat((currentBotBal + tier.reward).toFixed(6));

            const { error } = await window.sbClient
                .from('users')
                .update({ balance: newBal })
                .eq('tg_id', window.currentUser.tg_id);
            if (error) throw error;

            await window.sbClient.from('user_logs').insert({
                tg_id: window.currentUser.tg_id,
                action_type: tier.id,
                amount: tier.reward
            });

            window.currentUser.balance = newBal;
            window.recordHodlTierClaimState(tier.id, serverNow);

            if (typeof window.playRewardSound === 'function') window.playRewardSound();
            if (typeof window.updateUI === 'function') window.updateUI();
            window.renderDailyHodlTasks();
        }
    } catch (err) {
        if (typeof window.showRoyalError === 'function') window.showRoyalError(window.orxTasksTr('task_failed_err', 'Failed to complete task. Please try again.'));
    } finally {
        window._orxHodlClaimPending.delete(tier.id);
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
