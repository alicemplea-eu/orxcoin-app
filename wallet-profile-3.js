// =========================================================================
// ORXcoin ($ORX) - Profile Nickname, Avatar Sync & Royal Docs Trigger (v4.9)
// Sub-module for wallet-profile.js
// =========================================================================

window.orxProfTr = function (key, fallbackEn) {
    const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N['en']) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.enforceRoyalBrandAvatars = function () {
    const user = window.currentUser || {};
    const avatarUrl = user.avatar_url || 'logo.png.jpg?v=4.9';
    const headerAvatar = document.getElementById('headerUserAvatar');
    const profileAvatar = document.getElementById('profileUserAvatar');
    if (headerAvatar) {
        if (headerAvatar.tagName === 'IMG') {
            headerAvatar.src = avatarUrl;
        } else {
            headerAvatar.textContent = '';
            headerAvatar.style.backgroundImage = 'url("' + avatarUrl + '")';
            headerAvatar.style.backgroundSize = 'cover';
            headerAvatar.style.backgroundPosition = 'center';
        }
    }
    if (profileAvatar) {
        if (profileAvatar.tagName === 'IMG') {
            profileAvatar.src = avatarUrl;
        } else {
            profileAvatar.textContent = '';
            profileAvatar.style.backgroundImage = 'url("' + avatarUrl + '")';
            profileAvatar.style.backgroundSize = 'cover';
            profileAvatar.style.backgroundPosition = 'center';
        }
    }
    document.querySelectorAll('.header-logo-badge, .avatar-circle, #profileAvatar, .user-avatar-letter').forEach(function (el) {
        if (el.tagName === 'IMG') {
            if (!el.src || el.src.indexOf('data:') !== 0) el.src = avatarUrl;
        } else {
            el.textContent = '';
            el.style.backgroundImage = 'url("' + avatarUrl + '")';
            el.style.backgroundSize = 'cover';
            el.style.backgroundPosition = 'center';
            el.style.color = 'transparent';
        }
    });
};

window.syncProfileInputsFromUser = function () {
    const user = window.currentUser || {};
    const nickInput = document.getElementById('profileNicknameInput');
    if (nickInput && user.nickname) {
        nickInput.value = user.nickname;
    }
    window.enforceRoyalBrandAvatars();
};

window.saveRoyalNickname = async function () {
    const nickInput = document.getElementById('profileNicknameInput');
    const saveBtn = document.getElementById('saveNicknameBtn');
    if (!nickInput || !window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;

    const cleanName = nickInput.value.trim().slice(0, 24);
    if (!cleanName) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxProfTr('nickname_empty_err', 'Please enter a valid nickname.'));
        }
        return;
    }

    try {
        if (saveBtn) saveBtn.disabled = true;
        const { error } = await window.sbClient
            .from('users')
            .update({ nickname: cleanName })
            .eq('tg_id', window.currentUser.tg_id);
        if (error) throw error;

        window.currentUser.nickname = cleanName;
        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();

        if (saveBtn) {
            const oldTxt = saveBtn.textContent;
            saveBtn.textContent = '✓ ' + window.orxProfTr('saved_ok', 'Saved');
            setTimeout(function () {
                saveBtn.textContent = oldTxt;
                saveBtn.disabled = false;
            }, 1800);
        }
    } catch (err) {
        if (saveBtn) saveBtn.disabled = false;
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxProfTr('nickname_save_failed', 'Failed to save nickname.'));
        }
    }
};
window.handleRoyalAvatarUpload = function (event) {
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file || !window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = async function () {
            try {
                const canvas = document.createElement('canvas');
                const maxSize = 180;
                let w = img.width;
                let h = img.height;
                if (w > h) {
                    if (w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; }
                } else {
                    if (h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; }
                }
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);

                const { error } = await window.sbClient
                    .from('users')
                    .update({ avatar_url: compressedDataUrl })
                    .eq('tg_id', window.currentUser.tg_id);
                if (error) throw error;

                window.currentUser.avatar_url = compressedDataUrl;
                window.syncProfileInputsFromUser();
                if (typeof window.playTaskTone === 'function') window.playTaskTone();
                if (typeof window.updateUI === 'function') window.updateUI();
            } catch (err) {
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(window.orxProfTr('avatar_save_failed', 'Failed to update profile avatar.'));
                }
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
};

window.openRoyalDocItem = function (docKey) {
    if (typeof window.openRoyalProtocolModal === 'function') {
        window.openRoyalProtocolModal(docKey);
        return;
    }
    if (typeof window.openProtocolDoc === 'function') {
        window.openProtocolDoc(docKey);
        return;
    }
    if (typeof window.showProtocolModal === 'function') {
        window.showProtocolModal(docKey);
    }
};

window.openEconomyMilestoneCard = function (milestoneKey) {
    window.openRoyalDocItem(milestoneKey);
};

window.syncOnChainOrxHodlBalance = async function () {
    const walletAddr = (window.currentUser && window.currentUser.wallet_address) || window.connectedWalletAddress || '';
    let onChainOrx = 0;

    if (walletAddr && walletAddr.length > 20) {
        try {
            const apiUrl = 'https://tonapi.io/v2/accounts/' + encodeURIComponent(walletAddr) + '/jettons';
            const resp = await fetch(apiUrl);
            if (resp.ok) {
                const data = await resp.json();
                const balances = data.balances || [];
                const orxJetton = balances.find(function (j) {
                    const sym = (j.jetton && j.jetton.symbol ? j.jetton.symbol : '').toUpperCase();
                    return sym === 'ORX' || sym === '$ORX';
                });
                if (orxJetton && orxJetton.balance) {
                    const decimals = (orxJetton.jetton && orxJetton.jetton.decimals) || 9;
                    onChainOrx = Number(orxJetton.balance) / Math.pow(10, decimals);
                }
            }
        } catch (e) {
            onChainOrx = 0;
        }
    }

    window.ORX_ONCHAIN_BALANCE = onChainOrx;
    document.querySelectorAll('[data-hodl-target]').forEach(function (card) {
        const target = parseFloat(card.getAttribute('data-hodl-target') || '0');
        const progressEl = card.querySelector('.hodl-progress-badge, .task-progress');
        if (progressEl && target > 0) {
            progressEl.setAttribute('dir', 'ltr');
            progressEl.textContent = onChainOrx.toFixed(2) + ' / ' + target + ' $ORX';
        }
    });
};

window.protectSpanTagsOnLanguageChange = function () {
    if (typeof window.setLanguage === 'function' && !window.setLanguage.__orxSpanProtected) {
        const origSetLang = window.setLanguage;
        window.setLanguage = async function (lang, persist) {
            const savedSpans = new Map();
            document.querySelectorAll('[data-i18n]').forEach(function (el) {
                const spans = el.querySelectorAll('span[dir="ltr"], .keep-ltr');
                if (spans.length > 0) {
                    savedSpans.set(el, Array.from(spans).map(function (s) { return s.outerHTML; }));
                }
            });
            const res = await origSetLang.apply(this, arguments);
            savedSpans.forEach(function (spanHtmlList, el) {
                if (el.querySelectorAll('span[dir="ltr"], .keep-ltr').length === 0) {
                    el.innerHTML = el.textContent.trim() + ' ' + spanHtmlList.join(' ');
                }
            });
            window.enforceRoyalBrandAvatars();
            return res;
        };
        window.setLanguage.__orxSpanProtected = true;
    }
};

document.addEventListener('DOMContentLoaded', function () {
    window.enforceRoyalBrandAvatars();
    window.protectSpanTagsOnLanguageChange();
    window.syncOnChainOrxHodlBalance();
    setInterval(window.enforceRoyalBrandAvatars, 1500);
    setInterval(window.syncOnChainOrxHodlBalance, 25000);
});
