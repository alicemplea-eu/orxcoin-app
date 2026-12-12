// =================================================================
// ORXcoin ($ORX) - TON Wallet, Sovereign Verify, Friends & Leaderboard (v4.4)
// Under 250 lines
// =================================================================

(function () {
  window.tonConnectUI = null;

  window.initOrxTonConnect = function () {
    if (window.tonConnectUI) return window.tonConnectUI;
    try {
      if (window.TON_CONNECT_UI && typeof window.TON_CONNECT_UI.TonConnectUI === 'function') {
        window.tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
          manifestUrl: window.ORX_CONFIG.WEB_URL + '/tonconnect-manifest.json',
          buttonRootId: null
        });
        window.tonConnectUI.onStatusChange(async function (wallet) {
          const addr = wallet && wallet.account && wallet.account.address ? String(wallet.account.address) : '';
          window.ORX_STATE.walletAddress = addr;
          if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
          const sb = window.initOrxSupabase();
          if (sb && window.ORX_STATE.tgId && !window.ORX_STATE.isGuest && addr) {
            await sb.from('users').update({
              wallet_address: addr,
              updated_at: new Date().toISOString()
            }).eq('tg_id', window.ORX_STATE.tgId);
          }
        });
      }
    } catch (e) {}
    return window.tonConnectUI;
  };

  window.handleConnectTonWallet = async function () {
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    const ui = window.initOrxTonConnect();
    if (!ui) return;
    if (window.ORX_STATE.walletAddress) {
      await ui.disconnect();
      window.ORX_STATE.walletAddress = '';
      if (typeof window.refreshAllUI === 'function') window.refreshAllUI();
    } else {
      await ui.openModal();
    }
  };

  window.handleSovereignVerify = async function () {
    const st = window.ORX_STATE;
    if (st.isVerified) return;
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();

    const ui = window.initOrxTonConnect();
    if (!ui || !st.walletAddress) {
      if (ui) await ui.openModal();
      return;
    }

    try {
      const tx = {
        validUntil: Math.floor(Date.now() / 1000) + 600,
        messages: [
          {
            address: window.ORX_CONFIG.TREASURY_WALLET,
            amount: window.ORX_CONFIG.SOVEREIGN_FEE_NANO
          }
        ]
      };
      const result = await ui.sendTransaction(tx);
      if (result && result.boc) {
        if (window.ORX_AUDIO) window.ORX_AUDIO.playCoinCollect();
        st.isVerified = true;
        if (typeof window.refreshAllUI === 'function') window.refreshAllUI();

        const sb = window.initOrxSupabase();
        if (sb && st.tgId && !st.isGuest) {
          await sb.from('users').update({
            is_verified: true,
            wallet_address: st.walletAddress,
            updated_at: new Date().toISOString()
          }).eq('tg_id', st.tgId);

          await sb.from('user_logs').insert({
            tg_id: st.tgId,
            action_type: 'sovereign_verify',
            amount: 0.05
          });

          if (st.referredBy) {
            window.callHyperWorker({
              action: 'notify_verified',
              referrer_id: st.referredBy,
              friend_name: window.getDisplayName(st.user || { tg_id: st.tgId })
            });
          }
        }
      }
    } catch (e) {}
  };
  window.loadFriendsAndWithdrawals = async function () {
    const sb = window.initOrxSupabase();
    const st = window.ORX_STATE;
    if (!sb || !st.tgId || st.isGuest) {
      st.invitedFriends = [];
      st.withdrawals = [];
      return;
    }

    try {
      const { data: friends } = await sb
        .from('users')
        .select('tg_id, username, nickname, is_verified, completed_sessions, created_at')
        .eq('referred_by', st.tgId)
        .neq('tg_id', 'guest_preview');
      st.invitedFriends = friends || [];
    } catch (e) {
      st.invitedFriends = [];
    }

    try {
      const { data: wds } = await sb
        .from('withdrawals')
        .select('*')
        .eq('tg_id', st.tgId)
        .order('created_at', { ascending: false })
        .limit(10);
      st.withdrawals = wds || [];
    } catch (e) {
      st.withdrawals = [];
    }
  };

  window.renderInvitedFriendsSection = function () {
    const st = window.ORX_STATE;
    const friends = st.invitedFriends || [];
    const countEl = document.getElementById('invitedFriendsCount');
    const qualifiedEl = document.getElementById('qualifiedFriendsCount');
    const listEl = document.getElementById('invitedFriendsList');

    const qualifiedCount = friends.filter(function (f) {
      return Boolean(f.is_verified) && Number(f.completed_sessions || 0) >= 1;
    }).length;

    if (countEl) countEl.textContent = String(friends.length);
    if (qualifiedEl) qualifiedEl.textContent = String(qualifiedCount);

    if (!listEl) return;
    if (friends.length === 0) {
      listEl.innerHTML = '<div class="empty-friends-note">' + window.t('no_friends_yet', 'No allies invited yet. Share your royal link to build your legion.') + '</div>';
      return;
    }

    listEl.innerHTML = friends.map(function (f) {
      const verified = Boolean(f.is_verified);
      const dotClass = verified ? 'status-dot-green' : 'status-dot-red';
      const statusText = verified
        ? window.t('status_verified', 'Verified')
        : window.t('status_pending', 'Pending');
      const name = window.getDisplayName(f);
      return [
        '<div class="friend-ally-row">',
        '  <div class="friend-ally-left">',
        '    <span class="friend-status-dot ' + dotClass + '"></span>',
        '    <span class="friend-ally-name">' + name + '</span>',
        '  </div>',
        '  <div class="friend-ally-right">',
        '    <span class="friend-status-pill ' + (verified ? 'verified' : 'pending') + '">' + statusText + '</span>',
        '    <span class="friend-id-badge">ID: ' + String(f.tg_id) + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');
  };
  window.getInviteLink = function () {
    const id = window.ORX_STATE && window.ORX_STATE.tgId ? window.ORX_STATE.tgId : '';
    if (!id || id === 'guest_preview') return window.ORX_CONFIG.APP_LINK;
    return window.ORX_CONFIG.APP_LINK + '?startapp=ref_' + id;
  };

  window.handleCopyInviteLink = function () {
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    const link = window.getInviteLink();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).catch(function () {});
    }
    const btn = document.getElementById('copyInviteBtn');
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = '✓ ' + orig;
      setTimeout(function () { btn.textContent = orig; }, 1600);
    }
  };

  window.handleShareInviteLink = function () {
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    const link = window.getInviteLink();
    const shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('👑 Join ORXcoin ($ORX) on TON and claim your early Royal Pioneer position!');
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  window.openRoyalLeaderboardModal = function () {
    if (window.ORX_AUDIO) window.ORX_AUDIO.playTaskClick();
    let modal = document.getElementById('royalLeaderboardModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'royalLeaderboardModal';
      modal.className = 'royal-modal-backdrop';
      modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
      modal.innerHTML = [
        '<div class="royal-modal-card leaderboard-glass-card">',
        '  <div class="leaderboard-header">',
        '    <h3 id="lbModalTitle" class="royal-modal-title">🏆 Royal Leaderboard</h3>',
        '    <button type="button" class="modal-close-x" onclick="document.getElementById(\'royalLeaderboardModal\').style.display=\'none\'">✕</button>',
        '  </div>',
        '  <div id="lbModalBody" class="leaderboard-body-box"></div>',
        '</div>'
      ].join('');
      document.body.appendChild(modal);
    }
    const titleEl = document.getElementById('lbModalTitle');
    const bodyEl = document.getElementById('lbModalBody');
    if (titleEl) titleEl.textContent = '🏆 ' + window.t('leaderboard_title', 'Royal Leaderboard');
    if (bodyEl) {
      if (!window.ORX_CONFIG.LEADERBOARD_OPEN) {
        bodyEl.innerHTML = '<div class="lb-coming-soon-box">' + window.t('coming_soon', 'Coming soon...') + '</div>';
      }
    }
    modal.style.display = 'flex';
  };
})();
