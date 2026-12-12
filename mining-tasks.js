// =================================================================
// ORXcoin ($ORX) - Daily Check-In, Ad Quests & HODL Quests (v4.4)
// Under 250 lines
// =================================================================

(function () {
  window.renderDailyCheckInCards = function () {
    const grid = document.getElementById('dailyStreakGrid') || document.getElementById('dailyCheckinGrid');
    const claimBtn = document.getElementById('claimDailyBtn');
    if (!grid) return;

    const st = window.ORX_STATE;
    const rewards = window.ORX_CONFIG.DAILY_REWARDS;
    const now = Date.now();
    const elapsedSinceLast = now - Number(st.lastClaim || 0);
    const canClaimToday = Number(st.lastClaim || 0) <= 0 || elapsedSinceLast >= 86400000;
    const currentStreak = elapsedSinceLast >= 172800000 ? 0 : Number(st.dailyStreak || 0);

    grid.innerHTML = '';
    for (let d = 1; d <= 7; d++) {
      const isDone = d <= currentStreak;
      const isCurrent = d === currentStreak + 1 && canClaimToday;
      const card = document.createElement('div');
      card.className = 'daily-day-card' + (isDone ? ' claimed' : '') + (isCurrent ? ' active-day' : '');
      card.innerHTML = [
        '<div class="day-label">D' + d + '</div>',
        '<img src="logo.png.jpg" alt="ORX" class="daily-orx-icon">',
        '<div class="day-reward">+' + rewards[d - 1].toFixed(3) + '</div>'
      ].join('');
      grid.appendChild(card);
    }

    if (claimBtn) {
      claimBtn.disabled = !canClaimToday;
      claimBtn.textContent = canClaimToday
        ? window.t('claim_btn', 'CLAIM')
        : window.t('claimed_btn', 'CLAIMED');
    }
  };

  window.handleClaimDailyCheckIn = function () {
    const st = window.ORX_STATE;
    const now = Date.now();
    const elapsedSinceLast = now - Number(st.lastClaim || 0);
    if (Number(st.lastClaim || 0) > 0 && elapsedSinceLast < 86400000) return;

    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();

    window.verifyRoyalCaptcha(async function () {
      const baseStreak = elapsedSinceLast >= 172800000 ? 0 : Number(st.dailyStreak || 0);
      const nextStreak = baseStreak >= 7 ? 1 : baseStreak + 1;
      const reward = window.ORX_CONFIG.DAILY_REWARDS[nextStreak - 1] || 0.005;
      const newBalance = Number((Number(st.balance || 0) + reward).toFixed(6));

      if (window.ORX_AUDIO) window.ORX_AUDIO.playCoinCollect();

      st.dailyStreak = nextStreak;
      st.lastClaim = now;
      st.balance = newBalance;

      window.renderDailyCheckInCards();
      if (typeof window.refreshAllUI === 'function') window.refreshAllUI();

      const sb = window.initOrxSupabase();
      if (sb && st.tgId && !st.isGuest) {
        await sb.from('users').update({
          daily_streak: nextStreak,
          last_claim: now,
          balance: newBalance,
          updated_at: new Date().toISOString()
        }).eq('tg_id', st.tgId);

        await sb.from('user_logs').insert({
          tg_id: st.tgId,
          action_type: 'daily_checkin',
          amount: reward
        });
      }
    });
  };
  window.showTaskErrorMessage = function (elementId, show) {
    let errEl = document.getElementById(elementId);
    if (!errEl) {
      const parent = document.getElementById('watchAdTaskCard') || document.getElementById('earnSection');
      if (!parent) return;
      errEl = document.createElement('div');
      errEl.id = elementId;
      errEl.className = 'task-fail-alert';
      errEl.style.cssText = 'color:#FF4D4F;font-size:12.5px;font-weight:700;margin-top:8px;text-align:center;';
      parent.appendChild(errEl);
    }
    if (show) {
      errEl.textContent = window.t('task_failed_retry', 'Failed, please try again');
      errEl.style.display = 'block';
    } else {
      errEl.style.display = 'none';
    }
  };

  window.handleWatchAdReward = async function () {
    const st = window.ORX_STATE;
    const now = Date.now();
    const btn = document.getElementById('watchAdRewardBtn');

    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    window.showTaskErrorMessage('adTaskErrorAlert', false);

    if (Number(st.adRewardReset || 0) > now) return;
    if (btn) btn.disabled = true;

    const watched = typeof window.showAdsGramRewarded === 'function'
      ? await window.showAdsGramRewarded()
      : false;

    if (!watched) {
      if (btn) btn.disabled = false;
      window.showTaskErrorMessage('adTaskErrorAlert', true);
      return;
    }

    if (window.ORX_AUDIO) window.ORX_AUDIO.playCoinCollect();

    const reward = window.ORX_CONFIG.AD_REWARD_AMOUNT;
    const newBalance = Number((Number(st.balance || 0) + reward).toFixed(6));
    const nextReset = now + window.ORX_CONFIG.AD_REWARD_COOLDOWN_MS;

    st.balance = newBalance;
    st.adRewardReset = nextReset;

    if (typeof window.refreshAllUI === 'function') window.refreshAllUI();

    const sb = window.initOrxSupabase();
    if (sb && st.tgId && !st.isGuest) {
      await sb.from('users').update({
        balance: newBalance,
        ad_reward_reset: nextReset,
        updated_at: new Date().toISOString()
      }).eq('tg_id', st.tgId);

      await sb.from('user_logs').insert({
        tg_id: st.tgId,
        action_type: 'ad_reward',
        amount: reward
      });
    }
  };
  window.renderHodlDailyQuests = function () {
    const container = document.getElementById('hodlQuestsContainer');
    if (!container) return;

    const st = window.ORX_STATE;
    const isUnlocked = Boolean(st.isVerified && st.walletAddress);
    const now = Date.now();
    const claimedToday = Number(st.hodlClaimReset || 0) > now;
    const bal = Number(st.balance || 0);

    if (!isUnlocked) {
      container.innerHTML = '<div class="hodl-locked-banner">🔒 ' + window.t('hodl_locked_msg', 'Complete TON Wallet connection & Sovereign Verification (0.05 TON) to unlock HODL Quests.') + '</div>';
      return;
    }

    let html = '';
    window.ORX_CONFIG.HODL_TIERS.forEach(function (tier) {
      const eligible = bal >= tier.minBalance;
      const label = window.t('hodl_hold_req', 'Hold {amount} $ORX').replace('{amount}', String(tier.minBalance));
      let btnText = window.t('claim_btn', 'CLAIM');
      let disabled = false;

      if (claimedToday) {
        btnText = window.t('claimed_btn', 'CLAIMED');
        disabled = true;
      } else if (!eligible) {
        btnText = bal.toFixed(2) + ' / ' + tier.minBalance;
        disabled = true;
      }

      html += [
        '<div class="hodl-quest-row' + (eligible ? ' eligible' : '') + '">',
        '  <div class="hodl-quest-info">',
        '    <div class="hodl-quest-title">👑 LV ' + tier.level + ' — ' + label + '</div>',
        '    <div class="hodl-quest-reward">+' + tier.taskReward.toFixed(3) + ' $ORX</div>',
        '  </div>',
        '  <button type="button" class="royal-small-btn" ' + (disabled ? 'disabled' : '') + ' onclick="window.handleClaimHodlQuest(' + tier.level + ')">' + btnText + '</button>',
        '</div>'
      ].join('');
    });
    container.innerHTML = html;
  };

  window.handleClaimHodlQuest = async function (level) {
    const st = window.ORX_STATE;
    if (!st.isVerified || !st.walletAddress) return;
    const now = Date.now();
    if (Number(st.hodlClaimReset || 0) > now) return;

    const tier = window.ORX_CONFIG.HODL_TIERS.find(function (t) { return t.level === Number(level); });
    if (!tier || Number(st.balance || 0) < tier.minBalance) return;

    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();

    const newBalance = Number((Number(st.balance || 0) + tier.taskReward).toFixed(6));
    const nextReset = now + 86400000;

    if (window.ORX_AUDIO) window.ORX_AUDIO.playCoinCollect();

    st.balance = newBalance;
    st.hodlClaimReset = nextReset;

    window.renderHodlDailyQuests();
    if (typeof window.refreshAllUI === 'function') window.refreshAllUI();

    const sb = window.initOrxSupabase();
    if (sb && st.tgId && !st.isGuest) {
      await sb.from('users').update({
        balance: newBalance,
        hodl_claim_reset: nextReset,
        updated_at: new Date().toISOString()
      }).eq('tg_id', st.tgId);

      await sb.from('user_logs').insert({
        tg_id: st.tgId,
        action_type: 'hodl_quest_lv' + tier.level,
        amount: tier.taskReward
      });
    }
  };
})();
