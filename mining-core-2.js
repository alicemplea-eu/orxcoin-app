// =========================================================================
// ORXcoin ($ORX) - Atomic Mining Actions & 7-Day Check-In (v6.4 - Part 2)
// Sub-module for mining-core.js
// =========================================================================

window.ORX_SEVEN_DAY_REWARDS = [0.005, 0.008, 0.012, 0.016, 0.022, 0.030, 0.050];
window._orxMiningActionInFlight = false;
window._orxCheckInInFlight = false;

window.orxCore2Tr = function (key, fallbackEn) {
    const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N.en) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.syncOrxLivingStage = function (isActive) {
    const stageBox = document.getElementById('miningStageWrapper') || document.getElementById('miningStageBox') || document.querySelector('.mining-stage-wrapper');
    if (isActive) {
        document.body.classList.add('mining-active');
        if (stageBox) stageBox.classList.add('mining-active');
    } else {
        document.body.classList.remove('mining-active');
        if (stageBox) stageBox.classList.remove('mining-active');
    }
};

window.dispatchMiningFinishedNotification = async function () {
    if (typeof window.triggerServerMiningNotification === 'function') {
        await window.triggerServerMiningNotification();
    }
};

window.handleMainMiningAction = async function () {
    if (window._orxMiningActionInFlight) return;
    if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('conn_error', 'Connection error. Please reload inside Telegram.'));
        }
        return;
    }

    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) return;

    window._orxMiningActionInFlight = true;
    try {
        const isReadyToClaim = (miningEnd > 0 && miningEnd <= now);
        const actionType = isReadyToClaim ? 'claim_mining' : 'start_mining';

        if (typeof window.guardRoyalAction === 'function') {
            await window.guardRoyalAction(actionType, async function (proof) {
                const consumedProof = (typeof window.orxConsumeCaptchaProof === 'function')
                    ? (window.orxConsumeCaptchaProof() || proof)
                    : proof;
                if (isReadyToClaim) {
                    await window.claimCompletedMiningSession(consumedProof);
                } else {
                    await window.startNewMiningSession(consumedProof);
                }
            });
        } else {
            if (isReadyToClaim) {
                await window.claimCompletedMiningSession(null);
            } else {
                await window.startNewMiningSession(null);
            }
        }
    } finally {
        window._orxMiningActionInFlight = false;
    }
};

window.startNewMiningSession = async function (captchaProof) {
    try {
        const res = await window.orxInvokeWorker('start_mining', {
            captcha_proof: captchaProof
        });
        if (!res.ok || !res.data) {
            throw new Error((res.data && (res.data.error || res.data.code)) || 'start_failed');
        }

        window.currentUser.mining_end = parseInt(res.data.mining_end || 0, 10);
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

window.claimCompletedMiningSession = async function (captchaProof) {
    try {
        const res = await window.orxInvokeWorker('claim_mining', {
            captcha_proof: captchaProof
        });
        if (!res.ok || !res.data) {
            throw new Error((res.data && (res.data.error || res.data.code)) || 'claim_failed');
        }

        if (Number.isFinite(Number(res.data.new_balance))) {
            window.currentUser.balance = parseFloat(Number(res.data.new_balance).toFixed(6));
        }
        window.currentUser.mining_end = 0;
        window.currentUser.notified = true;
        if (Number.isFinite(Number(res.data.completed_sessions))) {
            window.currentUser.completed_sessions = parseInt(res.data.completed_sessions, 10);
        }

        window.syncOrxLivingStage(false);
        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateMiningStageVisuals === 'function') window.updateMiningStageVisuals(false, false);
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('mining_claim_failed', 'Failed to claim mined $ORX. Please retry.'));
        }
    }
};
window.formatDailyCheckInCountdown = function (ms) {
    if (typeof window.formatCountdownMs === 'function') {
        return window.formatCountdownMs(ms);
    }
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return [String(hrs).padStart(2, '0'), String(mins).padStart(2, '0'), String(secs).padStart(2, '0')].join(':');
};

window.updateDailyCheckInCountdownUI = function () {
    const claimBtn = document.getElementById('dailyCheckInClaimBtn');
    if (!claimBtn) return;

    let cdWrap = document.getElementById('dailyCheckInCountdownWrap');
    if (!cdWrap) {
        cdWrap = document.createElement('div');
        cdWrap.id = 'dailyCheckInCountdownWrap';
        cdWrap.style.cssText = 'text-align:center;margin-top:8px;font-size:12px;font-weight:700;color:#ffd970;display:none;';
        if (claimBtn.parentNode) {
            claimBtn.parentNode.insertBefore(cdWrap, claimBtn.nextSibling);
        }
    }

    const user = window.currentUser || {};
    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const lastClaim = parseInt(user.last_claim || 0, 10);
    const remainingMs = lastClaim > 0 ? Math.max(0, (lastClaim + dayMs) - now) : 0;

    if (remainingMs > 0) {
        cdWrap.style.display = 'block';
        cdWrap.innerHTML = '<span class="royal-task-timer-pill ltr-num" dir="ltr">⏱ ' + window.formatDailyCheckInCountdown(remainingMs) + '</span>';
    } else {
        cdWrap.style.display = 'none';
        if (claimBtn.disabled && typeof window.renderDailySevenDaysGrid === 'function') {
            window.renderDailySevenDaysGrid();
        }
    }
};

window.renderDailySevenDaysGrid = function () {
    const grid = document.getElementById('dailySevenDaysGrid');
    const claimBtn = document.getElementById('dailyCheckInClaimBtn');
    if (!grid) return;

    const user = window.currentUser || {};
    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const lastClaim = parseInt(user.last_claim || 0, 10);
    const claimedToday = lastClaim > 0 && (now - lastClaim) < dayMs;
    const streak = parseInt(user.daily_streak || 0, 10);
    // Cycle starts with all 7 lit; claiming Day 1 dims D1, claiming D2 dims D1-D2, ..., resets cleanly after D7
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
            ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
                  '<rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" stroke-width="2"/>' +
                  '<rect x="3" y="7" width="18" height="3.5" rx="1" stroke="currentColor" stroke-width="1.8"/>' +
                  '<path d="M12 7V20" stroke="currentColor" stroke-width="1.8"/>' +
                  '<path d="M12 7C10.5 4.5 7.5 4.5 7.5 6.5C7.5 7 9.5 7 12 7ZM12 7C13.5 4.5 16.5 4.5 16.5 6.5C16.5 7 14.5 7 12 7Z" stroke="currentColor" stroke-width="1.5"/>' +
              '</svg>'
            : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
                  '<path d="M6.5 12.5L10.2 16.2L17.8 8.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
              '</svg>';

        html += '<div class="' + cls + '">' +
            '<div class="day-circle-node">' + nodeIconSvg + '</div>' +
            '<div class="day-lbl" dir="ltr">D' + (idx + 1) + '</div>' +
            '<div class="day-val" dir="ltr">+' + rew.toFixed(3) + '</div>' +
            '</div>';
    });
    grid.innerHTML = html;

    if (claimBtn) {
        claimBtn.disabled = claimedToday;
        claimBtn.textContent = claimedToday ? ('✓ ' + window.orxCore2Tr('claimed', 'Claimed')) : window.orxCore2Tr('claim', 'CLAIM');
    }
    window.updateDailyCheckInCountdownUI();
};

window.claimDailyCheckIn = async function () {
    if (window._orxCheckInInFlight) return;
    window._orxCheckInInFlight = true;
    try {
        if (!window.currentUser || !window.currentUser.tg_id || typeof window.orxInvokeWorker !== 'function') {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxCore2Tr('conn_error', 'Connection error. Please reload inside Telegram.'));
            }
            return;
        }

        const res = await window.orxInvokeWorker('claim_daily_checkin', {});
        if (!res.ok || !res.data) {
            const code = res.data && res.data.code;
            if (code === 'CHECKIN_ALREADY_CLAIMED') {
                if (res.data.last_claim) window.currentUser.last_claim = parseInt(res.data.last_claim, 10);
                window.renderDailySevenDaysGrid();
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(window.orxCore2Tr('checkin_already_done', 'Daily check-in already claimed today.'));
                }
            } else {
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(window.orxCore2Tr('checkin_failed', 'Daily check-in failed. Please retry.'));
                }
            }
            return;
        }

        if (Number.isFinite(Number(res.data.new_balance))) {
            window.currentUser.balance = parseFloat(Number(res.data.new_balance).toFixed(6));
        }
        window.currentUser.daily_streak = parseInt(res.data.daily_streak || 1, 10);
        window.currentUser.last_claim = parseInt(res.data.last_claim || Date.now(), 10);

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        window.renderDailySevenDaysGrid();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.renderAllRoyalTasks === 'function') window.renderAllRoyalTasks();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxCore2Tr('checkin_failed', 'Daily check-in failed. Please retry.'));
        }
    } finally {
        window._orxCheckInInFlight = false;
    }
};

setInterval(function () {
    if (!window.currentUser) return;
    const now = (typeof window.getOrxServerNowMs === 'function') ? window.getOrxServerNowMs() : Date.now();
    const miningEnd = parseInt(window.currentUser.mining_end || 0, 10);
    if (miningEnd > now) {
        window.syncOrxLivingStage(true);
    } else {
        window.syncOrxLivingStage(false);
        if (miningEnd > 0 && miningEnd <= now && !window.currentUser.notified) {
            window.dispatchMiningFinishedNotification();
        }
    }
    window.updateDailyCheckInCountdownUI();
}, 1000);
