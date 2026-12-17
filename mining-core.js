// =========================================================================
// ORXcoin ($ORX) - Core Mining Engine, LIVE/OFF & Server Sync (v4.8 - Part 1)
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
        const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
        const tgUser = tg && tg.initDataUnsafe ? tg.initDataUnsafe.user : null;
        if (tgUser && tgUser.id) {
            const startParam = tg.initDataUnsafe.start_param || '';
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

window.bootOrxUserSession = async function () {
    window.initSupabaseClient();
    if (!window.sbClient) return;

    const tgPayload = window.getTelegramUserPayload();
    if (!tgPayload || !tgPayload.tg_id) {
        window.updateMiningStageVisuals(false, false);
        if (typeof window.renderDailySevenDaysGrid === 'function') window.renderDailySevenDaysGrid();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
        if (typeof window.renderWalletStatusUI === 'function') window.renderWalletStatusUI();
        return;
    }

    try {
        const { data: existing, error: fetchErr } = await window.sbClient
            .from('users')
            .select('*')
            .eq('tg_id', tgPayload.tg_id)
            .maybeSingle();

        if (fetchErr) throw fetchErr;

        if (existing) {
            const cachedNick = localStorage.getItem('orx_custom_nick_' + tgPayload.tg_id) || '';
            const cachedAvatar = localStorage.getItem('orx_custom_avatar_' + tgPayload.tg_id) || '';
            const updates = {};
            if (tgPayload.username && tgPayload.username !== existing.username) updates.username = tgPayload.username;

            // Preserve user-customized nickname & avatar; only populate from Telegram when empty
            if (!existing.nickname || !String(existing.nickname).trim()) {
                if (cachedNick) {
                    updates.nickname = cachedNick;
                } else if (tgPayload.nickname) {
                    updates.nickname = tgPayload.nickname;
                }
            }
            if (!existing.avatar_url || !String(existing.avatar_url).trim()) {
                if (cachedAvatar) {
                    updates.avatar_url = cachedAvatar;
                } else if (tgPayload.avatar_url) {
                    updates.avatar_url = tgPayload.avatar_url;
                }
            }

            if (Object.keys(updates).length > 0) {
                await window.sbClient.from('users').update(updates).eq('tg_id', tgPayload.tg_id);
                Object.assign(existing, updates);
            }
            if (existing.nickname) {
                try { localStorage.setItem('orx_custom_nick_' + tgPayload.tg_id, existing.nickname); } catch (e) {}
            }
            if (existing.avatar_url) {
                try { localStorage.setItem('orx_custom_avatar_' + tgPayload.tg_id, existing.avatar_url); } catch (e) {}
            }
            window.currentUser = existing;
        } else {
            const newUser = {
                tg_id: tgPayload.tg_id,
                username: tgPayload.username,
                nickname: tgPayload.nickname,
                avatar_url: tgPayload.avatar_url,
                balance: 0,
                mining_end: 0,
                notified: true,
                is_verified: false,
                wallet_address: null,
                referred_by: tgPayload.referred_by,
                boost_count: 0,
                boost_reset: 0,
                daily_streak: 0,
                last_claim: 0,
                ad_reward_reset: 0,
                hodl_claim_reset: 0,
                completed_sessions: 0,
                lang: localStorage.getItem('orx_lang_chosen') || 'en'
            };

            const { data: inserted, error: insErr } = await window.sbClient
                .from('users')
                .insert(newUser)
                .select()
                .single();

            if (insErr) throw insErr;
            window.currentUser = inserted;
        }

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
        console.error('bootOrxUserSession error:', err);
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

window.handleMainMiningAction = async function () {
    if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
    const now = Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) return;

    const isReadyToClaim = (miningEnd > 0 && miningEnd <= now);
    const guardAction = isReadyToClaim ? 'claim_mining' : 'start_mining';
    if (typeof window.guardRoyalAction === 'function') {
        const allowed = await window.guardRoyalAction(guardAction);
        if (!allowed) return;
    }

    if (isReadyToClaim) {
        const hourlyRate = window.calculateHourlyMiningRate(window.currentUser);
        const sessionTotal = parseFloat((hourlyRate * 8).toFixed(6));
        const newBalance = parseFloat((parseFloat(window.currentUser.balance || 0) + sessionTotal).toFixed(6));
        const newSessions = parseInt(window.currentUser.completed_sessions || 0, 10) + 1;
        const { error } = await window.sbClient
            .from('users')
            .update({
                balance: newBalance,
                mining_end: 0,
                notified: true,
                completed_sessions: newSessions
            })
            .eq('tg_id', window.currentUser.tg_id);
        if (!error) {
            window.currentUser.balance = newBalance;
            window.currentUser.mining_end = 0;
            window.currentUser.notified = true;
            window.currentUser.completed_sessions = newSessions;
            if (typeof window.updateUI === 'function') window.updateUI();
        }
    } else {
        const nextEnd = now + window.ORX_SESSION_DURATION_MS;
        const { error } = await window.sbClient
            .from('users')
            .update({
                mining_end: nextEnd,
                notified: false
            })
            .eq('tg_id', window.currentUser.tg_id);
        if (!error) {
            window.currentUser.mining_end = nextEnd;
            window.currentUser.notified = false;
            window.endNotificationTriggered = false;
        }
    }
};
window.triggerServerMiningNotification = async function () {
    if (window.endNotificationTriggered) return;
    if (!window.currentUser || !window.currentUser.tg_id) return;
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (!miningEnd || miningEnd > Date.now() || window.currentUser.notified === true) return;
    window.endNotificationTriggered = true;
    try {
        const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
        const res = await fetch(window.ORX_HYPER_WORKER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': window.SUPABASE_ANON_KEY,
                'Authorization': 'Bearer ' + window.SUPABASE_ANON_KEY
            },
            body: JSON.stringify({
                action: 'notify_mining_completed',
                source: 'client_mining_completed',
                tg_id: Number(window.currentUser.tg_id),
                initData: initData
            })
        });
        if (!res.ok) {
            window.endNotificationTriggered = false;
            return;
        }
        const payload = await res.json().catch(function () { return null; });
        if (payload && payload.ok && !payload.too_early) {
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
        const now = Date.now();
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
    const actionBtn = document.getElementById('mainMiningBtn');
    if (actionBtn) {
        actionBtn.addEventListener('click', function () {
            window.handleMainMiningAction();
        });
    }
    window.bootOrxUserSession();
});
