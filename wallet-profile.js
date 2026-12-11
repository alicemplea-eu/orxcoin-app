let tonConnectUI = null;

function initTonConnect() {
  if (window.TON_CONNECT_UI && !tonConnectUI) {
    try {
      tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
        manifestUrl: window.ORX_CONFIG.MANIFEST_URL
      });
      tonConnectUI.onStatusChange(async (wallet) => {
        const u = window.ORX_STATE.user;
        if (!u || !wallet || !wallet.account) return;
        const addr = wallet.account.address;
        if (window.supabaseClient) {
          const { data: existing } = await window.supabaseClient
            .from('users')
            .select('tg_id')
            .eq('wallet_address', addr)
            .neq('tg_id', String(u.tg_id))
            .maybeSingle();
          if (existing) {
            showToast('One Wallet = One Account');
            tonConnectUI.disconnect();
            return;
          }
        }
        const res = await window.ORX_DB.updateUser(u.tg_id, { wallet_address: addr });
        if (res && res.ok) {
          window.ORX_STATE.user = res.data;
          window.renderDynamicViews();
        } else {
          showToast('Server sync failed. Wallet not saved.');
        }
      });
    } catch (e) {}
  }
}

window.connectTonWallet = async function () {
  initTonConnect();
  if (tonConnectUI) {
    await tonConnectUI.openModal();
  }
};

window.verifyAccountTON = async function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  if (!u.wallet_address) {
    await window.connectTonWallet();
    return;
  }
  if (!tonConnectUI) initTonConnect();
  try {
    const tx = {
      validUntil: Math.floor(Date.now() / 1000) + 600,
      messages: [{
        address: window.ORX_CONFIG.TREASURY_WALLET,
        amount: window.ORX_CONFIG.VERIFY_TON_NANO
      }]
    };
    await tonConnectUI.sendTransaction(tx);
    const res = await window.ORX_DB.updateUser(u.tg_id, { is_verified: true });
    if (!res || !res.ok) {
      showToast('Server sync failed. Please contact support.');
      return;
    }
    window.ORX_STATE.user = res.data;
    await window.ORX_DB.logAction(u.tg_id, 'sovereign_verify', 0.05);
    if (u.referred_by) {
      window.ORX_DB.sendPushNotify(u.referred_by, 'notify_verified', {
        friend_name: u.nickname || u.username
      });
    }
    if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
    window.renderDynamicViews();
  } catch (e) {}
};

window.selectPresetAvatar = function (url) {
  const preview = document.getElementById('profileAvatarPreview');
  const topAvatar = document.getElementById('topAvatarImg');
  if (preview) {
    preview.src = url;
    preview.dataset.selectedUrl = url;
  }
  if (topAvatar) topAvatar.src = url;
};

window.handleAvatarUpload = function (input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 160, 160);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      window.selectPresetAvatar(dataUrl);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
};
window.saveCustomProfile = async function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const nickInput = document.getElementById('nicknameInput');
  const preview = document.getElementById('profileAvatarPreview');
  const nickname = nickInput ? nickInput.value.trim().slice(0, 24) : '';
  const avatarUrl = preview && preview.dataset.selectedUrl ? preview.dataset.selectedUrl : u.avatar_url;
  const finalNick = nickname || u.nickname || u.username;

  const res = await window.ORX_DB.updateUser(u.tg_id, {
    nickname: finalNick,
    avatar_url: avatarUrl || null
  });
  if (!res || !res.ok) {
    showToast('Server sync failed. Profile not saved.');
    return;
  }
  window.ORX_STATE.user = res.data;
  if (preview) delete preview.dataset.selectedUrl;
  if (window.ORX_AUDIO) window.ORX_AUDIO.playReward();
  showToast(window.t('profile_saved'));
  window.renderDynamicViews();
};

window.getInviteUrl = function () {
  const u = window.ORX_STATE.user;
  const id = u && u.tg_id ? u.tg_id : '0';
  return `${window.ORX_CONFIG.APP_URL}?startapp=${id}`;
};

window.shareInviteLink = function () {
  const url = window.getInviteUrl();
  const text = 'Mine $ORX on TON with me in ORXcoin!';
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openTelegramLink) {
    window.Telegram.WebApp.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, '_blank');
  }
};

window.copyInviteLink = async function () {
  const url = window.getInviteUrl();
  try {
    await navigator.clipboard.writeText(url);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  showToast(window.t('link_copied'));
};

window.openLeaderboard = async function () {
  const modal = document.getElementById('leaderboardModal');
  const list = document.getElementById('leaderboardList');
  if (!modal || !list) return;
  modal.classList.add('open');
  list.innerHTML = `<div class="lb-loading">${window.t('loading')}</div>`;
  if (!window.supabaseClient) return;

  const { data } = await window.supabaseClient
    .from('users')
    .select('tg_id, username, nickname, balance, is_verified')
    .order('balance', { ascending: false })
    .limit(20);

  if (!Array.isArray(data) || data.length === 0) {
    list.innerHTML = `<div class="lb-loading">0 Miners</div>`;
    return;
  }

  list.innerHTML = data.map((row, idx) => {
    const name = row.nickname || row.username || ('Miner #' + row.tg_id);
    const badge = row.is_verified ? '<span class="verified-star">★</span>' : '';
    return `<div class="lb-row">
      <span class="lb-rank">#${idx + 1}</span>
      <span class="lb-name">${name} ${badge}</span>
      <span class="lb-bal">${Number(row.balance || 0).toFixed(4)} $ORX</span>
    </div>`;
  }).join('');
};

window.closeLeaderboard = function () {
  const modal = document.getElementById('leaderboardModal');
  if (modal) modal.classList.remove('open');
};

window.renderDynamicViews = function () {
  const u = window.ORX_STATE.user;
  if (!u) return;
  const displayName = u.nickname || u.username || 'Miner';
  const avatarSrc = u.avatar_url || 'logo.png.jpg';

  const topName = document.getElementById('topProfileName');
  const topAvatar = document.getElementById('topAvatarImg');
  const topBadge = document.getElementById('topVerifiedBadge');
  if (topName) topName.textContent = displayName;
  if (topAvatar) topAvatar.src = avatarSrc;
  if (topBadge) topBadge.style.display = u.is_verified ? 'inline-flex' : 'none';

  const pName = document.getElementById('profileDisplayName');
  const pId = document.getElementById('profileTgId');
  const pAvatar = document.getElementById('profileAvatarPreview');
  const pStatus = document.getElementById('profileVerifyBadge');
  const pWallet = document.getElementById('profileWalletStatus');
  const pBal = document.getElementById('profileStatBalance');
  const walletBalEl = document.getElementById('walletStackedBalance');
  const nickInput = document.getElementById('nicknameInput');

  if (pName) pName.textContent = displayName;
  if (pId) pId.textContent = `ID: ${u.tg_id}`;
  if (pAvatar && !pAvatar.dataset.selectedUrl) pAvatar.src = avatarSrc;
  if (nickInput && !nickInput.value) nickInput.value = u.nickname || '';
  if (pStatus) {
    pStatus.textContent = u.is_verified ? window.t('verified_badge') : window.t('unverified_badge');
    pStatus.className = 'status-pill ' + (u.is_verified ? 'is-verified' : 'is-unverified');
  }
  if (pWallet) {
    pWallet.textContent = u.wallet_address
      ? `${u.wallet_address.slice(0, 6)}...${u.wallet_address.slice(-4)}`
      : window.t('not_connected');
  }
  if (pBal) pBal.textContent = `${Number(u.balance || 0).toFixed(4)} $ORX`;
  if (walletBalEl) walletBalEl.textContent = `${Number(u.balance || 0).toFixed(6)} $ORX`;

  const wBtn = document.getElementById('connectWalletBtn');
  const vBtn = document.getElementById('verifyAccountBtn');
  if (wBtn) {
    wBtn.textContent = u.wallet_address
      ? `${u.wallet_address.slice(0, 6)}...${u.wallet_address.slice(-4)}`
      : window.t('connect_wallet');
  }
  if (vBtn) {
    vBtn.disabled = Boolean(u.is_verified);
    vBtn.textContent = u.is_verified ? window.t('verified_badge') : window.t('verify_btn');
  }
  if (typeof window.renderEarnView === 'function') window.renderEarnView();
};

window.chooseFirstLanguage = function (code) {
  if (typeof window.setLanguage === 'function') {
    window.setLanguage(code, false);
  }
  const modal = document.getElementById('firstLangModal');
  if (modal) modal.classList.remove('open');
};

function resolveStartParam() {
  const tgParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
  if (tgParam) return tgParam;
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('tgWebAppStartParam') || urlParams.get('startapp') || urlParams.get('ref') || null;
}

(async function bootstrapORX() {
  let savedLocalLang = null;
  try {
    savedLocalLang = localStorage.getItem('orx_lang_chosen');
  } catch (e) {}

  if (savedLocalLang && window.ORX_I18N && window.ORX_I18N[savedLocalLang]) {
    window.setLanguage(savedLocalLang, true);
  } else {
    window.setLanguage('en', true);
  }

  const startParam = resolveStartParam();
  const stats = await window.ORX_DB.getNetworkStats();
  window.ORX_STATE.totalMiners = stats.totalMiners;
  window.ORX_STATE.networkMined = stats.totalMined;
  window.ORX_STATE.baseRate = window.ORX_DB.getBaseRateByMiners(stats.totalMiners);

  const user = await window.ORX_DB.fetchOrCreateUser(startParam);
  window.ORX_STATE.user = user;

  const serverLang = user && user.lang && window.ORX_I18N && window.ORX_I18N[user.lang] ? user.lang : null;
  const effectiveLang = serverLang || (savedLocalLang && window.ORX_I18N[savedLocalLang] ? savedLocalLang : null);

  if (effectiveLang) {
    window.setLanguage(effectiveLang, true);
  } else {
    window.setLanguage('en', true);
    const flModal = document.getElementById('firstLangModal');
    if (flModal) flModal.classList.add('open');
  }

  const refCount = await window.ORX_DB.getReferralCount(user.tg_id);
  const refCountEl = document.getElementById('invitedFriendsCount');
  if (refCountEl) refCountEl.textContent = String(refCount);

  window.renderDynamicViews();
  updateHomeUI();
  setInterval(updateHomeUI, 1000);
})();
