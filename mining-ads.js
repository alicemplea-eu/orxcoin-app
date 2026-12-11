window.ORX_STATE = {
  user: null,
  baseRate: 0.0100,
  totalMiners: 1,
  networkMined: 0,
  sessionStartBal: 0,
  timerId: null
};

function showToast(msg) {
  let el = document.getElementById('orxToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3000);
}

function getEffectiveRate() {
  const u = window.ORX_STATE.user;
  const boosts = u ? Number(u.boost_count || 0) : 0;
  return window.ORX_STATE.baseRate * (1 + boosts * window.ORX_CONFIG.BOOST_PER_AD);
}

function updateCoinMotion(isMining) {
  const stage = document.getElementById('miningStageBox');
  const coin = document.getElementById('coin3dOverlay');
  if (stage) stage.classList.toggle('is-mining', Boolean(isMining));
  if (coin) coin.classList.toggle('is-spinning', Boolean(isMining));
}

function formatHMS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${r}`;
}

function updateHomeUI() {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const now = Math.floor(Date.now() / 1000);
  const end = Number(u.mining_end || 0);
  const rate = getEffectiveRate();
  const baseBal = Number(u.balance || 0);

  let liveBalance = baseBal;
  let remaining = 0;
  let status = 'idle';

  if (end > now) {
    remaining = end - now;
    const elapsed = Math.max(0, window.ORX_CONFIG.SESSION_SECONDS - remaining);
    liveBalance = baseBal + (elapsed / 3600) * rate;
    status = 'mining';
  } else if (end > 0 && end <= now) {
    remaining = 0;
    liveBalance = baseBal + (window.ORX_CONFIG.SESSION_SECONDS / 3600) * rate;
    status = 'claim';
  }

  updateCoinMotion(status === 'mining');

  const balEl = document.getElementById('mainBalance');
  const rateEl = document.getElementById('mainRate');
  const timerEl = document.getElementById('miningTimer');
  const btnEl = document.getElementById('mainMiningBtn');
  const boostBtn = document.getElementById('speedBoostBtn');
  const boostLabel = document.getElementById('boostCountLabel');
  const walletBalEl = document.getElementById('walletStackedBalance');

  if (balEl) balEl.textContent = liveBalance.toFixed(6);
  if (walletBalEl) walletBalEl.textContent = `${baseBal.toFixed(6)} $ORX`;
  if (rateEl) rateEl.textContent = `${rate.toFixed(4)} $ORX/h`;
  if (timerEl) timerEl.textContent = status === 'mining' ? formatHMS(remaining) : '08:00:00';
  if (boostLabel) boostLabel.textContent = `[${u.boost_count || 0}/${window.ORX_CONFIG.MAX_DAILY_BOOSTS}]`;
  if (boostBtn) boostBtn.style.display = status === 'claim' ? 'none' : 'flex';

  if (btnEl) {
    btnEl.classList.remove('btn-mining-active', 'btn-mining-stopped');
    if (status === 'mining') {
      btnEl.innerHTML = `<span class="live-dot"></span><span>LIVE • ${window.t('mining_active')}</span>`;
      btnEl.classList.add('btn-mining-active');
    } else if (status === 'claim') {
      btnEl.textContent = window.t('claim_mining');
    } else {
      btnEl.textContent = window.t('start_mining');
      btnEl.classList.add('btn-mining-stopped');
    }
  }
}

window.handleMiningAction = async function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  if (window.ORX_STATE.networkMined >= window.ORX_CONFIG.MINING_POOL_CAP) {
    showToast('Network Mining Cap (69.3M $ORX) Reached');
    return;
  }
  const now = Math.floor(Date.now() / 1000);
  const end = Number(u.mining_end || 0);

  if (end > now) return;
  if (end > 0 && end <= now) {
    const earned = (window.ORX_CONFIG.SESSION_SECONDS / 3600) * getEffectiveRate();
    const newBal = Number(u.balance || 0) + earned;
    const res = await window.ORX_DB.updateUser(u.tg_id, {
      balance: newBal,
      mining_end: 0,
      notified: false
    });
    if (!res || !res.ok) {
      showToast('Server sync failed. Please try again.');
      return;
    }
    window.ORX_STATE.user = res.data;
    await window.ORX_DB.logAction(u.tg_id, 'mining_claim', earned);
    if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
    showToast(`+${earned.toFixed(6)} $ORX`);
  } else {
    const nextEnd = now + window.ORX_CONFIG.SESSION_SECONDS;
    const res = await window.ORX_DB.updateUser(u.tg_id, {
      mining_end: nextEnd,
      notified: false
    });
    if (!res || !res.ok) {
      showToast('Server sync failed. Please try again.');
      return;
    }
    window.ORX_STATE.user = res.data;
    await window.ORX_DB.logAction(u.tg_id, 'mining_start', 0);
  }
  updateHomeUI();
  if (typeof window.renderDynamicViews === 'function') window.renderDynamicViews();
};

const DAILY_REWARDS = [0.005, 0.010, 0.015, 0.020, 0.030, 0.040, 0.060];

function runAdsGram(onReward) {
  const tg = window.Telegram && window.Telegram.WebApp;
  const hasTgUser = Boolean(tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id);
  if (!hasTgUser || !window.Adsgram || typeof window.Adsgram.init !== 'function') {
    showToast('Ad unavailable outside Telegram Mini App');
    return;
  }
  try {
    const AdController = window.Adsgram.init({ blockId: window.ORX_CONFIG.ADSGRAM_BLOCK_ID });
    AdController.show()
      .then(() => {
        if (typeof onReward === 'function') onReward();
      })
      .catch(() => {
        showToast('Ad closed before completion');
      });
  } catch (e) {
    showToast('Ad failed to load');
  }
}

window.triggerSpeedBoost = function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const now = Math.floor(Date.now() / 1000);
  let count = Number(u.boost_count || 0);
  let reset = Number(u.boost_reset || 0);

  if (now > reset) {
    count = 0;
    reset = now + 86400;
  }
  if (count >= window.ORX_CONFIG.MAX_DAILY_BOOSTS) {
    showToast(window.t('boost_maxed'));
    return;
  }

  runAdsGram(async () => {
    const nextCount = count + 1;
    const res = await window.ORX_DB.updateUser(u.tg_id, {
      boost_count: nextCount,
      boost_reset: reset
    });
    if (!res || !res.ok) {
      showToast('Server sync failed. Boost not saved.');
      return;
    }
    window.ORX_STATE.user = res.data;
    await window.ORX_DB.logAction(u.tg_id, 'speed_boost', nextCount);
    if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
    showToast(window.t('boost_applied'));
    updateHomeUI();
  });
};

window.claimDailyReward = async function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const now = Math.floor(Date.now() / 1000);
  const last = Number(u.last_claim || 0);
  if (now - last < 86400) return;

  const streak = (Number(u.daily_streak || 0) % 7) + 1;
  const reward = DAILY_REWARDS[streak - 1] || 0.005;
  const newBal = Number(u.balance || 0) + reward;
  const res = await window.ORX_DB.updateUser(u.tg_id, {
    balance: newBal,
    daily_streak: streak,
    last_claim: now
  });
  if (!res || !res.ok) {
    showToast('Server sync failed. Reward not saved.');
    return;
  }
  window.ORX_STATE.user = res.data;
  await window.ORX_DB.logAction(u.tg_id, 'daily_claim_d' + streak, reward);
  if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
  showToast(`+${reward.toFixed(3)} $ORX`);
  updateHomeUI();
  window.renderEarnView();
};

window.triggerWatchEarn = function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const now = Math.floor(Date.now() / 1000);
  if (now < Number(u.ad_reward_reset || 0)) return;

  runAdsGram(async () => {
    const reward = window.ORX_CONFIG.WATCH_AD_REWARD;
    const newBal = Number(u.balance || 0) + reward;
    const nextReset = now + window.ORX_CONFIG.WATCH_AD_COOLDOWN;
    const res = await window.ORX_DB.updateUser(u.tg_id, {
      balance: newBal,
      ad_reward_reset: nextReset
    });
    if (!res || !res.ok) {
      showToast('Server sync failed. Reward not saved.');
      return;
    }
    window.ORX_STATE.user = res.data;
    await window.ORX_DB.logAction(u.tg_id, 'watch_earn_ad', reward);
    if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
    showToast(`+${reward.toFixed(3)} $ORX`);
    updateHomeUI();
    window.renderEarnView();
  });
};

window.renderEarnView = function () {
  const u = window.ORX_STATE.user || {};
  const grid = document.getElementById('dailyDaysGrid');
  const claimBtn = document.getElementById('dailyClaimBtn');
  const streakEl = document.getElementById('dailyStreakText');
  const watchBtn = document.getElementById('watchEarnBtn');
  const now = Math.floor(Date.now() / 1000);
  const canClaim = (now - Number(u.last_claim || 0)) >= 86400;
  const streak = Number(u.daily_streak || 0);
  const currentDay = (streak % 7) + 1;

  if (streakEl) {
    streakEl.textContent = `${streak} ${window.t('streak_days')}`;
  }
  if (grid) {
    grid.innerHTML = DAILY_REWARDS.map((val, idx) => {
      const d = idx + 1;
      const active = d === currentDay && canClaim ? 'is-active' : '';
      const done = d <= streak ? 'is-done' : '';
      const badge = d === 7 ? '🎁 ' + val.toFixed(3) : val.toFixed(3);
      return `<div class="day-cell ${active} ${done}">
        <span class="day-num">${window.t('day_short')}${d}</span>
        <img src="logo.png.jpg" alt="ORX" class="day-orx-icon">
        <span class="day-val">${badge}</span>
      </div>`;
    }).join('');
  }
  if (claimBtn) {
    claimBtn.disabled = !canClaim;
    claimBtn.textContent = canClaim ? window.t('claim_btn') : window.t('claimed_btn');
  }
  if (watchBtn) {
    const wait = Number(u.ad_reward_reset || 0) - now;
    watchBtn.disabled = wait > 0;
    watchBtn.textContent = wait > 0 ? formatHMS(wait) : window.t('watch_btn');
  }
};
