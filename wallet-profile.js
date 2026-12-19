// =========================================================================
// ORXcoin ($ORX) - Sovereign Wallet, Disconnect Sync & Invite Utils (v7.1)
// Zero Direct DB Writes: All Wallet Actions & TX Verification via hyper-worker
// =========================================================================

window.ORX_TREASURY_WALLET = 'UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx';
window.ORX_VERIFY_FEE_NANO = '50000000';
window.tonConnectUI = null;
window.orxManualDisconnectLock = false;

window.orxWalletTr = function (key, fallbackEn) {
    const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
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

window.syncBottomNavWithTonModal = function () {
    const nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    const modalOpen = Boolean(document.querySelector('[data-tc-modal="true"]'));
    nav.style.display = modalOpen ? 'none' : '';
};

window.startTonModalDomWatcher = function () {
    if (window._orxTonModalWatcherStarted) return;
    window._orxTonModalWatcherStarted = true;
    try {
        const observer = new MutationObserver(function () {
            window.syncBottomNavWithTonModal();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
};

window.openExternalWalletUrlInTelegram = function (strUrl) {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg || !strUrl) return false;
    if (/^https?:\/\/(t\.me|telegram\.me)\//i.test(strUrl) && typeof tg.openTelegramLink === 'function') {
        tg.openTelegramLink(strUrl);
        return true;
    }
    if (/^https?:\/\//i.test(strUrl) && typeof tg.openLink === 'function') {
        tg.openLink(strUrl);
        return true;
    }
    return false;
};

window.installTelegramWalletLinkBridge = function () {
    if (window._orxWalletLinkBridgeInstalled) return;
    window._orxWalletLinkBridgeInstalled = true;
    const origOpen = window.open;
    const walletPattern = /tonkeeper|tonhub|mytonwallet|ton-connect|tonconnect|sendgrams|walt\.io|safepal|bitget|okx\.com|binance\.com|bybit|dewallet|tokenpocket|t\.me\/wallet/i;

    window.open = function (url, target, features) {
        const strUrl = String(url || '');
        if (walletPattern.test(strUrl) && window.openExternalWalletUrlInTelegram(strUrl)) {
            return null;
        }
        return typeof origOpen === 'function' ? origOpen.call(window, url, target, features) : null;
    };

    const origAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
        const href = String(this.href || '');
        if (walletPattern.test(href) && window.openExternalWalletUrlInTelegram(href)) {
            return;
        }
        return origAnchorClick.apply(this, arguments);
    };
};

window.initRoyalTonConnect = function () {
    try {
        window.startTonModalDomWatcher();
        window.installTelegramWalletLinkBridge();
        if (window.tonConnectUI) return window.tonConnectUI;
        if (window.TON_CONNECT_UI && typeof window.TON_CONNECT_UI.TonConnectUI === 'function') {
            window.tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
                manifestUrl: window.location.origin + '/tonconnect-manifest.json',
                actionsConfiguration: {
                    returnStrategy: 'back',
                    twaReturnUrl: 'https://t.me/ORXcoin_mine_bot/app'
                }
            });
            window.tonConnectUI.onStatusChange(async function (walletInfo) {
                window.syncBottomNavWithTonModal();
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
        setTimeout(window.syncBottomNavWithTonModal, 50);
    } catch (err) {
        window.syncBottomNavWithTonModal();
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
        if (typeof window.orxInvokeWorker === 'function' && window.currentUser && window.currentUser.tg_id) {
            const res = await window.orxInvokeWorker('disconnect_wallet', {});
            if (!res.ok) {
                throw new Error((res.data && res.data.error) || 'Failed to disconnect wallet');
            }
            window.currentUser.wallet_address = null;
        }
        window.ORX_WALLET_CONNECTED = false;
        window.ORX_ONCHAIN_BALANCE = 0;

        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        window.renderWalletStatusUI();
        if (typeof window.syncOnChainOrxHodlBalance === 'function') await window.syncOnChainOrxHodlBalance();
        if (typeof window.renderDailyHodlTasks === 'function') window.renderDailyHodlTasks();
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
        if (!address || typeof window.orxInvokeWorker !== 'function' || !window.currentUser || !window.currentUser.tg_id) return;
        const cleanAddress = String(address).trim();
        if (window.currentUser.wallet_address === cleanAddress) {
            window.ORX_WALLET_CONNECTED = true;
            window.renderWalletStatusUI();
            return;
        }
        const res = await window.orxInvokeWorker('link_wallet', { wallet_address: cleanAddress });
        if (!res.ok) {
            throw new Error((res.data && res.data.error) || 'Failed to link wallet');
        }
        window.currentUser.wallet_address = (res.data && res.data.wallet_address) || cleanAddress;
        window.ORX_WALLET_CONNECTED = true;
        window.renderWalletStatusUI();
        if (typeof window.syncOnChainOrxHodlBalance === 'function') await window.syncOnChainOrxHodlBalance();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxWalletTr('wallet_connect_failed', 'Wallet connection cancelled or failed.'));
        }
    }
};
window.applyRoyalLogoBadges = function () {
    const selectors = [
        '#topBarLogoBadge',
        '#profileAvatarFallback',
        '.top-brand-logo',
        '.profile-avatar-ring',
        '.orx-letter-badge'
    ];
    const safeCheck = typeof window.isSafeOrxImageUrl === 'function'
        ? window.isSafeOrxImageUrl
        : function (url) { return /^(logo\.png\.jpg|https:\/\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(String(url || '').trim()); };

    selectors.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) {
            const rawAvatar = (window.currentUser && window.currentUser.avatar_url && sel === '#profileAvatarFallback')
                ? window.currentUser.avatar_url
                : 'logo.png.jpg';
            const customAvatar = safeCheck(rawAvatar) ? rawAvatar : 'logo.png.jpg';
            const existingImg = el.querySelector('img');
            if (existingImg) {
                if (existingImg.getAttribute('src') !== customAvatar) {
                    existingImg.setAttribute('src', customAvatar);
                }
                return;
            }
            if (el.textContent.trim().toUpperCase() === 'O' || el.children.length === 0) {
                el.textContent = '';
                const img = document.createElement('img');
                img.src = customAvatar;
                img.alt = 'ORX';
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'cover';
                img.style.borderRadius = '50%';
                img.style.display = 'block';
                el.appendChild(img);
            }
        });
    });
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
    const verifyBtn = document.getElementById('verifyIdentityBtn');
    try {
        if (!window.currentUser || !window.currentUser.wallet_address) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxWalletTr('connect_wallet_first', 'Please connect your TON wallet first.'));
            }
            return;
        }
        if (typeof window.orxInvokeWorker !== 'function') {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(window.orxWalletTr('conn_error', 'Connection error. Please reload inside Telegram.'));
            }
            return;
        }
        const ui = window.initRoyalTonConnect();
        if (!ui || !ui.connected) {
            await window.connectSovereignWallet();
            return;
        }
        if (verifyBtn) verifyBtn.disabled = true;

        const tx = {
            validUntil: Math.floor(Date.now() / 1000) + 300,
            messages: [{ address: window.ORX_TREASURY_WALLET, amount: window.ORX_VERIFY_FEE_NANO }]
        };
        const result = await ui.sendTransaction(tx);
        if (!result || !result.boc) throw new Error('Transaction rejected');

        let verifyRes = null;
        for (let attempt = 0; attempt < 3; attempt++) {
            if (attempt > 0) {
                await new Promise(function (resolve) { setTimeout(resolve, 3500); });
            }
            verifyRes = await window.orxInvokeWorker('verify_sovereign_tx', {
                tx_hash: result.boc,
                wallet_address: window.currentUser.wallet_address
            });
            if (verifyRes.ok) break;
            if (!verifyRes.data || verifyRes.data.code !== 'SOVEREIGN_TX_UNVERIFIED') break;
        }

        if (!verifyRes || !verifyRes.ok) {
            const msg = (verifyRes && verifyRes.data && verifyRes.data.error) || window.orxWalletTr('verify_failed', 'Sovereign verification transaction failed.');
            throw new Error(msg);
        }

        window.currentUser.is_verified = true;
        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        window.renderWalletStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch (err) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError((err && err.message) || window.orxWalletTr('verify_failed', 'Sovereign verification transaction failed.'));
        }
    } finally {
        if (verifyBtn) verifyBtn.disabled = false;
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
        const a = document.createElement('a');
        a.href = shareUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
};
