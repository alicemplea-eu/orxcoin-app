// =========================================================================
// ORXcoin ($ORX) - Sovereign Wallet, Disconnect Sync & Invite Utils (v4.8)
// Persistent Disconnect in Supabase + Logo Badges + 7-Day Cycle Grid
// =========================================================================

window.ORX_TREASURY_WALLET = 'UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx';
window.ORX_VERIFY_FEE_NANO = '50000000';
window.tonConnectUI = null;
window.orxManualDisconnectLock = false;

window.orxWalletTr = function (key, fallbackEn) {
    const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N['en']) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.orxWalletTokenDir = function (str) {
    return String(str || '').replace(/([+-]?\d+(?:\.\d+)?\s*)?\$ORX/g, function (match) {
        return '<span dir="ltr">' + match + '</span>';
    });
};

window.initRoyalTonConnect = function () {
    try {
        if (window.tonConnectUI) return window.tonConnectUI;
        if (window.TON_CONNECT_UI && typeof window.TON_CONNECT_UI.TonConnectUI === 'function') {
            window.tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
                manifestUrl: window.location.origin + '/tonconnect-manifest.json'
            });
            window.tonConnectUI.onStatusChange(async function (walletInfo) {
                if (window.orxManualDisconnectLock) return;
                if (walletInfo && walletInfo.account && walletInfo.account.address) {
                    await window.saveConnectedWalletToDB(walletInfo.account.address);
                }
            });
        }
    } catch (e) {}
    return window.tonConnectUI;
};

window.syncWalletFromServer = async function (userRecord) {
    if (!userRecord) return;
    if (!userRecord.wallet_address) {
        window.orxManualDisconnectLock = true;
        try {
            const ui = window.initRoyalTonConnect();
            if (ui && ui.connected) await ui.disconnect();
        } catch (e) {}
        setTimeout(function () { window.orxManualDisconnectLock = false; }, 800);
    }
    window.renderWalletStatusUI();
    if (typeof window.syncProfileInputsFromUser === 'function') {
        window.syncProfileInputsFromUser();
    }
};

window.connectSovereignWallet = async function () {
    try {
        window.orxManualDisconnectLock = false;
        const ui = window.initRoyalTonConnect();
        if (!ui) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxWalletTr('wallet_unavailable', 'TON Wallet connector unavailable.'));
            }
            return;
        }
        await ui.openModal();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxWalletTr('wallet_connect_failed', 'Wallet connection cancelled or failed.'));
        }
    }
};

window.disconnectSovereignWallet = async function () {
    try {
        window.orxManualDisconnectLock = true;
        if (window.tonConnectUI && window.tonConnectUI.connected) {
            await window.tonConnectUI.disconnect();
        }
        if (window.sbClient && window.currentUser && window.currentUser.tg_id) {
            const { error } = await window.sbClient
                .from('users')
                .update({ wallet_address: null })
                .eq('tg_id', window.currentUser.tg_id);
            if (error) throw error;

            await window.sbClient.from('user_logs').insert({
                tg_id: window.currentUser.tg_id,
                action_type: 'wallet_disconnected',
                amount: 0
            });
            window.currentUser.wallet_address = null;
        }
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        window.renderWalletStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxWalletTr('disconnect_failed', 'Failed to disconnect wallet.'));
        }
    } finally {
        setTimeout(function () { window.orxManualDisconnectLock = false; }, 1000);
    }
};

window.saveConnectedWalletToDB = async function (address) {
    try {
        if (!address || !window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        if (window.currentUser.wallet_address === address) {
            window.renderWalletStatusUI();
            return;
        }
        const { error } = await window.sbClient
            .from('users')
            .update({ wallet_address: address })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;
        window.currentUser.wallet_address = address;
        window.renderWalletStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {}
};
window.applyRoyalLogoBadges = function () {
    const selectors = [
        '#topBarLogoBadge',
        '#profileAvatarFallback',
        '.top-brand-logo',
        '.profile-avatar-ring',
        '.orx-letter-badge'
    ];
    selectors.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) {
            const existingImg = el.querySelector('img');
            const customAvatar = (window.currentUser && window.currentUser.avatar_url && sel === '#profileAvatarFallback')
                ? window.currentUser.avatar_url
                : 'logo.png.jpg';
            if (existingImg) {
                if (existingImg.getAttribute('src') !== customAvatar) {
                    existingImg.setAttribute('src', customAvatar);
                }
                return;
            }
            if (el.textContent.trim().toUpperCase() === 'O' || el.children.length === 0) {
                el.innerHTML = '<img src="' + customAvatar + '" alt="ORX" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" />';
            }
        });
    });
};

window.renderDailySevenDaysGrid = function () {
    const grid = document.getElementById('dailySevenDaysGrid') || document.querySelector('.daily-seven-grid');
    if (!grid) return;
    const user = window.currentUser || {};
    const rawStreak = parseInt(user.daily_streak || 0, 10);
    const completedInCycle = rawStreak > 0 ? (rawStreak % 7 === 0 ? 7 : (rawStreak % 7)) : 0;
    const rewards = ['0.01', '0.02', '0.03', '0.04', '0.05', '0.06', '0.10'];
    const dayWord = window.orxWalletTr('day_word', 'Day');

    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(7, minmax(0, 1fr))';
    grid.innerHTML = '';

    for (let i = 1; i <= 7; i++) {
        const isDone = i <= completedInCycle;
        const cell = document.createElement('div');
        cell.className = isDone ? 'daily-day-card day-completed day-dimmed' : 'daily-day-card day-lit';
        cell.innerHTML =
            '<div class="daily-day-label">' + dayWord + ' <span dir="ltr">' + i + '</span></div>' +
            '<div class="daily-day-reward" dir="ltr">+' + rewards[i - 1] + ' $ORX</div>';
        grid.appendChild(cell);
    }
};

window.formatShortWallet = function (addr) {
    if (!addr || typeof addr !== 'string') return '—';
    return addr.length <= 14 ? addr : (addr.slice(0, 6) + '...' + addr.slice(-6));
};

window.renderWalletStatusUI = function () {
    const user = window.currentUser || {};
    const addr = user.wallet_address || '';
    const isConnected = Boolean(addr);
    const isVerified = Boolean(user.is_verified);

    const statusBadge = document.getElementById('sovereignStatusBadge');
    const addrDisplay = document.getElementById('connectedWalletDisplay');
    const connectBtn = document.getElementById('connectWalletBtn');
    const disconnectBtn = document.getElementById('disconnectWalletBtn');
    const verifyBtn = document.getElementById('verifyIdentityBtn');
    const withdrawLockBanner = document.getElementById('withdrawLockBanner');
    const requestWithdrawBtn = document.getElementById('requestWithdrawBtn');

    if (statusBadge) {
        statusBadge.className = isVerified ? 'sovereign-badge verified' : 'sovereign-badge unverified';
        statusBadge.textContent = isVerified
            ? ('✓ ' + window.orxWalletTr('verified_sovereign', 'Verified Sovereign Pioneer'))
            : window.orxWalletTr('unverified_pioneer', 'Unverified Pioneer');
    }
    if (addrDisplay) {
        addrDisplay.textContent = isConnected ? window.formatShortWallet(addr) : '—';
        addrDisplay.title = addr || '';
        addrDisplay.setAttribute('dir', 'ltr');
    }
    if (connectBtn) connectBtn.style.display = isConnected ? 'none' : 'inline-flex';
    if (disconnectBtn) disconnectBtn.style.display = isConnected ? 'inline-flex' : 'none';
    if (verifyBtn) verifyBtn.style.display = (isConnected && !isVerified) ? 'inline-flex' : 'none';
    if (withdrawLockBanner) withdrawLockBanner.style.display = (isConnected && isVerified) ? 'none' : 'block';
    if (requestWithdrawBtn) requestWithdrawBtn.disabled = !(isConnected && isVerified);
    window.applyRoyalLogoBadges();
};
window.verifySovereignIdentity = async function () {
    try {
        if (!window.currentUser || !window.currentUser.wallet_address) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxWalletTr('connect_wallet_first', 'Please connect your TON wallet first.'));
            }
            return;
        }
        const ui = window.initRoyalTonConnect();
        if (!ui || !ui.connected) {
            await window.connectSovereignWallet();
            return;
        }
        const tx = {
            validUntil: Math.floor(Date.now() / 1000) + 300,
            messages: [{ address: window.ORX_TREASURY_WALLET, amount: window.ORX_VERIFY_FEE_NANO }]
        };
        const result = await ui.sendTransaction(tx);
        if (!result || !result.boc) throw new Error('Transaction rejected');

        const { error } = await window.sbClient
            .from('users')
            .update({ is_verified: true })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        await window.sbClient.from('user_logs').insert({
            tg_id: window.currentUser.tg_id,
            action_type: 'sovereign_verification',
            amount: 0.05
        });
        window.currentUser.is_verified = true;
        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        window.renderWalletStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxWalletTr('verify_failed', 'Sovereign verification transaction failed.'));
        }
    }
};

window.getRoyalInviteLink = function () {
    const tgId = (window.currentUser && window.currentUser.tg_id) ? window.currentUser.tg_id : '';
    return 'https://t.me/ORXcoin_mine_bot/app?startapp=ref_' + tgId;
};

window.copyRoyalInviteLink = async function () {
    const link = window.getRoyalInviteLink();
    const btn = document.getElementById('copyInviteBtn');
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(link);
        } else {
            const tempInput = document.createElement('input');
            tempInput.value = link;
            document.body.appendChild(tempInput);
            tempInput.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(tempInput);
            if (!ok) throw new Error('Copy failed');
        }
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        if (btn) {
            const origText = btn.textContent;
            btn.textContent = '✓ ' + window.orxWalletTr('copied_success', 'Copied!');
            btn.classList.add('copied-ok');
            setTimeout(function () { btn.textContent = origText; btn.classList.remove('copied-ok'); }, 2200);
        }
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxWalletTr('copy_failed', 'Could not copy invite link.'));
        }
    }
};

window.shareOnTelegram = function () {
    const link = window.getRoyalInviteLink();
    const text = encodeURIComponent(window.orxWalletTr('share_invite_msg', 'Join ORXcoin ($ORX) Royal Protocol on TON and mine $ORX together!'));
    const shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + text;
    if (window.Telegram && window.Telegram.WebApp && typeof window.Telegram.WebApp.openTelegramLink === 'function') {
        window.Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, '_blank');
    }
};
