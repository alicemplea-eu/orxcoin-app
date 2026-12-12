// =================================================================
// ORXcoin ($ORX) - Sovereign Withdrawal, HODL Multiplier & UI Sync (v4.4)
// Under 250 lines
// =================================================================

(function () {
  window.renderHodlMultiplierCard = function () {
    const box = document.getElementById('hodlMultiplierList');
    if (!box) return;
    const bal = Number((window.ORX_STATE && window.ORX_STATE.balance) || 0);
    const activeBonus = window.getHodlSpeedBonus(bal);

    box.innerHTML = window.ORX_CONFIG.HODL_TIERS.map(function (tier) {
      const unlocked = bal >= tier.minBalance;
      const pct = Math.round(tier.speedBonus * 100);
      return [
        '<div class="hodl-tier-pill' + (unlocked ? ' active' : '') + '">',
        '  <span class="tier-min">' + tier.minBalance + ' $ORX</span>',
        '  <span class="tier-pct">+' + pct + '%</span>',
        '</div>'
      ].join('');
    }).join('');

    const badge = document.getElementById('activeHodlBonusBadge');
    if (badge) {
      badge.textContent = '+' + Math.round(activeBonus * 100) + '%';
    }
  };

  window.renderWithdrawSection = function () {
    const st = window.ORX_STATE;
    const isUnlocked = Boolean(st.isVerified && st.walletAddress);
    const lockedBox = document.getElementById('withdrawLockedBox');
    const formBox = document.getElementById('withdrawFormBox');
    const walletLabel = document.getElementById('connectedWalletShort');
    const verifyBtn = document.getElementById('sovereignVerifyBtn');
    const connectBtn = document.getElementById('connectWalletBtn');
    const statusBadge = document.getElementById('sovereignStatusBadge');

    if (connectBtn) {
      connectBtn.textContent = st.walletAddress
        ? st.walletAddress.slice(0, 6) + '...' + st.walletAddress.slice(-6)
        : window.t('connect_wallet', 'Connect TON Wallet');
    }

    if (walletLabel) {
      walletLabel.textContent = st.walletAddress
        ? st.walletAddress.slice(0, 8) + '...' + st.walletAddress.slice(-8)
        : '—';
    }

    if (statusBadge) {
      statusBadge.textContent = st.isVerified
        ? '✓ ' + window.t('verified_badge', 'Sovereign Verified')
        : window.t('unverified_badge', 'Unverified Pioneer');
      statusBadge.className = 'sovereign-pill ' + (st.isVerified ? 'verified' : 'unverified');
    }

    if (verifyBtn) {
      verifyBtn.style.display = st.isVerified ? 'none' : '';
      verifyBtn.disabled = !st.walletAddress;
    }

    if (lockedBox) lockedBox.style.display = isUnlocked ? 'none' : 'block';
    if (formBox) formBox.style.display = isUnlocked ? 'block' : 'none';
  };
  window.handleRequestWithdrawal = async function () {
    const st = window.ORX_STATE;
    const cfg = window.ORX_CONFIG;
    if (!st.isVerified || !st.walletAddress) return;

    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();

    const input = document.getElementById('withdrawAmountInput');
    const msgEl = document.getElementById('withdrawFeedbackMsg');
    const rawVal = Number(input ? input.value : 0);

    if (!Number.isFinite(rawVal) || rawVal < cfg.WITHDRAW_MIN || rawVal > cfg.WITHDRAW_MAX) {
      if (msgEl) {
        msgEl.style.color = '#FF4D4F';
        msgEl.textContent = 'Invalid amount (' + cfg.WITHDRAW_MIN.toFixed(2) + ' - ' + cfg.WITHDRAW_MAX.toFixed(2) + ' $ORX)';
      }
      return;
    }

    if (rawVal > Number(st.balance || 0)) {
      if (msgEl) {
        msgEl.style.color = '#FF4D4F';
        msgEl.textContent = 'Insufficient confirmed balance';
      }
      return;
    }

    window.verifyRoyalCaptcha(async function () {
      const feeAmount = Number((rawVal * cfg.WITHDRAW_FEE_RATE).toFixed(6));
      const netAmount = Number((rawVal - feeAmount).toFixed(6));
      const newBalance = Number((Number(st.balance || 0) - rawVal).toFixed(6));

      st.balance = newBalance;
      if (input) input.value = '';
      if (window.ORX_AUDIO) window.ORX_AUDIO.playCoinCollect();

      if (msgEl) {
        msgEl.style.color = '#22C55E';
        msgEl.textContent = '✓ Request submitted! Net: ' + netAmount.toFixed(4) + ' $ORX (Processing up to 24h)';
      }

      if (typeof window.refreshAllUI === 'function') window.refreshAllUI();

      const sb = window.initOrxSupabase();
      if (sb && st.tgId && !st.isGuest) {
        await sb.from('users').update({
          balance: newBalance,
          updated_at: new Date().toISOString()
        }).eq('tg_id', st.tgId);

        await sb.from('withdrawals').insert({
          tg_id: st.tgId,
          wallet_address: st.walletAddress,
          gross_amount: rawVal,
          fee_amount: feeAmount,
          net_amount: netAmount,
          status: 'pending',
          notified: false
        });

        await sb.from('user_logs').insert({
          tg_id: st.tgId,
          action_type: 'withdraw_request',
          amount: rawVal
        });

        await window.callHyperWorker({
          action: 'notify_withdraw_request',
          tg_id: st.tgId,
          amount: rawVal,
          net_amount: netAmount,
          wallet_address: st.walletAddress
        });
      }
    });
  };
  window.switchOrxTab = function (tabName) {
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    const target = String(tabName || 'home');
    document.querySelectorAll('.tab-view').forEach(function (sec) {
      sec.style.display = sec.getAttribute('data-tab') === target ? 'block' : 'none';
    });
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-target') === target);
    });
    if (target === 'earn') {
      if (typeof window.renderDailyCheckInCards === 'function') window.renderDailyCheckInCards();
      if (typeof window.renderHodlDailyQuests === 'function') window.renderHodlDailyQuests();
    }
    if (target === 'friends') {
      if (typeof window.renderInvitedFriendsSection === 'function') window.renderInvitedFriendsSection();
    }
    if (target === 'wallet') {
      window.renderHodlMultiplierCard();
      window.renderWithdrawSection();
    }
  };

  window.refreshAllUI = function () {
    const st = window.ORX_STATE;
    const balStr = Number(st.balance || 0).toFixed(6);

    const walletBalEl = document.getElementById('walletStackedBalance');
    const profileBalEl = document.getElementById('profileTotalBalance');
    const userNameEl = document.getElementById('headerUserName');
    const profileNameEl = document.getElementById('profileUserName');
    const profileIdEl = document.getElementById('profileTgId');
    const antiFarmEl = document.getElementById('antiFarmNoticeBox');

    const dispName = window.getDisplayName(st.user || (st.tgUser ? { nickname: st.tgUser.first_name, username: st.tgUser.username, tg_id: st.tgId } : null));
    if (userNameEl) userNameEl.textContent = dispName;
    if (profileNameEl) profileNameEl.textContent = dispName;
    if (profileIdEl) profileIdEl.textContent = 'ID: ' + String(st.tgId || '—');

    if (walletBalEl) walletBalEl.textContent = balStr + ' $ORX';
    if (profileBalEl) profileBalEl.textContent = balStr + ' $ORX';

    if (antiFarmEl) {
      antiFarmEl.style.display = st.antiFarmBlocked ? 'block' : 'none';
    }

    if (typeof window.updateMiningDisplay === 'function') window.updateMiningDisplay();
    if (typeof window.renderDailyCheckInCards === 'function') window.renderDailyCheckInCards();
    if (typeof window.renderHodlDailyQuests === 'function') window.renderHodlDailyQuests();
    if (typeof window.renderInvitedFriendsSection === 'function') window.renderInvitedFriendsSection();
    window.renderHodlMultiplierCard();
    window.renderWithdrawSection();
  };
})();
