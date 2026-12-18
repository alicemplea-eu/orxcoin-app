// =========================================================================
// ORXcoin ($ORX) - Core Mining Engine, LIVE/OFF & Edge Session Boot (v6.3)
// Part 1: hyper-worker Bridge, User Session Boot, Rate Calc & Ticker Loop
// =========================================================================

window.SUPABASE_URL = window.SUPABASE_URL || 'https://ijsempvvoalvngmutjzf.supabase.co';
window.SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || 'sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ';
window.ORX_HYPER_WORKER_URL = window.ORX_HYPER_WORKER_URL || 'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker';

window.ORX_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
window.ORX_BASE_HOURLY_RATE = 0.0100;

window.currentUser = window.currentUser || null;
window.miningTickerInterval = window.miningTickerInterval || null;
window.endNotificationTriggered = false;

if (typeof window.orxInvokeWorker !== 'function') {
    window.orxInvokeWorker = async function (action, payload) {
        try {
            const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
            const headers = {
                'Content-Type': 'application/json',
                apikey: window.SUPABASE_ANON_KEY,
                Authorization: 'Bearer ' + window.SUPABASE_ANON_KEY
            };
            const bodyObj = Object.assign({}, payload || {}, {
                action: action,
                initData: initData
            });
            const resp = await fetch(window.ORX_HYPER_WORKER_URL, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(bodyObj)
            });
            const data = await resp.json().catch(function () { return {}; });
            if (data && Number.isFinite(Number(data.server_now_ms)) && Number(data.server_now_ms) > 1700000000000) {
                window._orxServerClockOffsetMs = Number(data.server_now_ms) - Date.now();
                window._orxLastServerClockSyncAt = Date.now();
            }
            return {
                ok: Boolean(resp.ok && data && data.ok !== false),
                status: resp.status,
                data: data || {}
            };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                data: { ok: false, error: String(err && err.message ? err.message : err) }
            };
        }
    };
}

window.getTelegramUserPayload = function () {
    try {
        const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
        const tgUser = tg && tg.initDataUnsafe ? tg.initDataUnsafe.user : null;
        if (tgUser && tgUser.id) {
            let queryRef = '';
            try {
                if (typeof window.location !== 'undefined' && window.location.search) {
                    const qs = new URLSearchParams(window.location.search);
                    queryRef = qs.get('tgWebAppStartParam') || qs.get('startapp') || qs.get('ref') || '';
                }
            } catch (e) {}
            const startParam = (tg.initDataUnsafe && tg.initDataUnsafe.start_param) || queryRef || '';
            let refId = null;
            const refMatch = String(startParam).trim().match(/^(?:ref_)?(\d+)$/);
            if (refMatch) {
                const parsed = parseInt(refMatch[1], 10);
                if (!isNaN(parsed) && parsed > 0 && parsed !== tgUser.id) refId = parsed;
            }
            return {
                tg_id: tgUser.id,
                username: tgUser.username || '',
                nickname: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || ('Miner #' + tgUser.id),
                avatar_url: tgUser.photo_url || '',
                start_param: startParam ? (String(startParam).startsWith('ref_') ? String(startParam) : (refId ? 'ref_' + refId : String(startParam))) : '',
                referred_by: refId
            };
        }
    } catch (e) {}
    return null;
};

window.bootOrxUserSession = async function () {
    const tgPayload = window.getTelegramUserPayload();
    const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
    if (!tgPayload || !tgPayload.tg_id || !initData) {
        window.updateMiningStageVisuals(false, false);
        if (typeof window.renderDailySevenDaysGrid === 'function') window.renderDailySevenDaysGrid();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
        if (typeof window.renderWalletStatusUI === 'function') window.renderWalletStatusUI();
        if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();
        return;
    }

    try {
        const deviceHash = (typeof window.computeRoyalDeviceHash === 'function')
            ? await window.computeRoyalDeviceHash()
            : '';
        const chosenLang = localStorage.getItem('orx_lang_chosen') || 'en';

        const res = await window.orxInvokeWorker('boot_user', {
            device_hash: deviceHash,
            start_param: tgPayload.start_param || '',
            lang: chosenLang
        });

        if (!res.ok || !res.data || !res.data.user) {
            if (res.data && typeof res.data.notified_mining !== 'undefined') {
                window._orxBootErrorCode = 'BACKEND_UPGRADE_REQUIRED';
            } else {
                window._orxBootErrorCode = 'BOOT_FAILED';
            }
            throw new Error((res.data && res.data.error) || 'Failed to boot session');
        }

        window._orxBootErrorCode = null;
        window.currentUser = res.data.user;
        window.ORX_HODL_CONTRACT_PENDING = !Boolean(res.data.hodl_contract_active);

        if (typeof window.syncSavedUserLanguage === 'function') await window.syncSavedUserLanguage(window.currentUser);
        if (typeof window.checkMultiAccountSecurity === 'function') await window.checkMultiAccountSecurity(window.currentUser);
        if (typeof window.syncWalletFromServer === 'function') await window.syncWalletFromServer(window.currentUser);
        if (typeof window.syncOnChainOrxHodlBalance === 'function') await window.syncOnChainOrxHodlBalance();

        window.startMiningTickerLoop();
        if (typeof window.renderDailySevenDaysGrid === 'function') window.renderDailySevenDaysGrid();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
        if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();
        if (typeof window.initRoyalNotifications === 'function') window.initRoyalNotifications();
    } catch (err) {
        console.error('bootOrxUserSession error:', err, window._orxBootErrorCode || '');
        window.updateMiningStageVisuals(false, false);
        if (typeof window.renderDailySevenDaysGrid === 'function') window.renderDailySevenDaysGrid();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
        if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();
        if (typeof window.showRoyalError === 'function') {
            const msg = typeof window.t === 'function'
                ? window.t('conn_error', 'Connection error. Please reload inside Telegram.')
                : 'Connection error. Please reload inside Telegram.';
            window.showRoyalError(msg);
        }
    }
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
    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const boostReset = parseInt(user.boost_reset || 0, 10);
    const activeBoosts = boostReset > now ? Math.min(30, parseInt(user.boost_count || 0, 10)) : 0;
    const totalMult = 1 + ((hodlPct + (activeBoosts * 1.5)) / 100);
    return parseFloat((window.ORX_BASE_HOURLY_RATE * totalMult).toFixed(6));
};

window.updateMiningStageVisuals = function (isLive, isReadyToClaim) {
    const stage = document.getElementById('miningStageWrapper');
    const badge = document.getElementById('miningLiveBadge');
    const t = window.t || function (k, f) { return f || k; };

    document.body.classList.toggle('mining-active', Boolean(isLive));
    document.body.classList.toggle('mining-off', !isLive);

    if (stage) {
        stage.classList.toggle('mining-active', Boolean(isLive));
        stage.classList.toggle('mining-off', !isLive);
        stage.classList.toggle('mining-ready', Boolean(isReadyToClaim));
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
    if (!window.currentUser || !window.currentUser.tg_id) return;
    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (!miningEnd || miningEnd > now || window.currentUser.notified === true) return;
    window.endNotificationTriggered = true;
    try {
        const res = await window.orxInvokeWorker('notify_mining_completed', {
            source: 'client_mining_completed',
            tg_id: Number(window.currentUser.tg_id)
        });
        if (res.ok && res.data && !res.data.too_early) {
            window.currentUser.notified = true;
        } else {
            window.endNotificationTriggered = false;
        }
    } catch (e) {
        window.endNotificationTriggered = false;
    }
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
        const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
        const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
        const hourlyRate = window.calculateHourlyMiningRate(window.currentUser);
        const sessionTotal = parseFloat((hourlyRate * 8).toFixed(6));

        const rateEl = document.getElementById('hourlyRateDisplay');
        if (rateEl) {
            rateEl.setAttribute('dir', 'ltr');
            rateEl.textContent = hourlyRate.toFixed(4) + ' $ORX/h';
        }

        const outputEl = document.getElementById('sessionOutputDisplay');
        const timerEl = document.getElementById('miningTimerDisplay');
        if (outputEl) outputEl.setAttribute('dir', 'ltr');
        if (timerEl) timerEl.setAttribute('dir', 'ltr');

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
            if (window.currentUser.notified === false) window.triggerServerMiningNotification();
        } else {
            if (outputEl) outputEl.textContent = '0.000000';
            if (timerEl) timerEl.textContent = '08:00:00';
            window.updateMiningStageVisuals(false, false);
        }
    };
    tick();
    window.miningTickerInterval = setInterval(tick, 1000);
};

document.addEventListener('DOMContentLoaded', function () {
    window.bootOrxUserSession();
});
