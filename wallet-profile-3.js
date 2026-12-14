// =========================================================================
// ORXcoin ($ORX) - Profile Nickname, Avatar Sync & Royal Docs Trigger (v4.6)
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

window.syncProfileInputsFromUser = function () {
    const user = window.currentUser || {};
    const nickInput = document.getElementById('profileNicknameInput');
    if (nickInput && user.nickname) {
        nickInput.value = user.nickname;
    }
    const avatarUrl = user.avatar_url || 'logo.png.jpg?v=4.6';
    const headerAvatar = document.getElementById('headerUserAvatar');
    const profileAvatar = document.getElementById('profileUserAvatar');
    if (headerAvatar) headerAvatar.src = avatarUrl;
    if (profileAvatar) profileAvatar.src = avatarUrl;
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
