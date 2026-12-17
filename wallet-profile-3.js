// =========================================================================
// ORXcoin ($ORX) - Profile Nickname, Avatar Presets/Upload, Stats & TON HODL Sync
// Sub-module for wallet-profile.js
// =========================================================================

window.ORX_PENDING_AVATAR_URL = null;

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

window.isSafeOrxImageUrl = function (url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
    if (/^data:image\/svg\+xml;utf8,/i.test(trimmed) && !/<script|on\w+=/i.test(trimmed)) return true;
    if (/^(logo\.png\.jpg|[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp))/i.test(trimmed)) return true;
    if (/^https:\/\//i.test(trimmed)) return true;
    return false;
};

window.getOrxRoyalPresetAvatars = function () {
    const buildSvgData = function (svgBody) {
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + svgBody + '</svg>'
        );
    };
    return [
        {
            id: 'orx_crest',
            label: 'ORX Crest',
            src: buildSvgData(
                '<defs><radialGradient id="g1" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="55%" stop-color="#0a2d6e"/><stop offset="100%" stop-color="#03091a"/></radialGradient>' +
                '<linearGradient id="gd1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff4b8"/><stop offset="50%" stop-color="#f5c342"/><stop offset="100%" stop-color="#a16207"/></linearGradient></defs>' +
                '<circle cx="64" cy="64" r="64" fill="url(#g1)"/>' +
                '<circle cx="64" cy="64" r="54" fill="none" stroke="url(#gd1)" stroke-width="5"/>' +
                '<circle cx="64" cy="64" r="28" fill="none" stroke="#ffffff" stroke-width="11"/>'
            )
        },
        {
            id: 'royal_crown',
            label: 'Royal Crown',
            src: buildSvgData(
                '<defs><radialGradient id="g2" cx="50%" cy="35%" r="70%"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#030712"/></radialGradient>' +
                '<linearGradient id="gd2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff7cc"/><stop offset="50%" stop-color="#f5c342"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>' +
                '<circle cx="64" cy="64" r="64" fill="url(#g2)"/>' +
                '<circle cx="64" cy="64" r="56" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-opacity="0.7"/>' +
                '<path d="M26 84L34 44L52 60L64 34L76 60L94 44L102 84H26Z" fill="url(#gd2)" stroke="#fff7d6" stroke-width="2.5" stroke-linejoin="round"/>' +
                '<rect x="28" y="88" width="72" height="9" rx="4" fill="url(#gd2)"/>' +
                '<circle cx="64" cy="68" r="6" fill="#38bdf8"/>'
            )
        },
        {
            id: 'ton_sapphire',
            label: 'TON Sovereign',
            src: buildSvgData(
                '<defs><radialGradient id="g3" cx="50%" cy="40%" r="70%"><stop offset="0%" stop-color="#0c4a6e"/><stop offset="100%" stop-color="#020617"/></radialGradient></defs>' +
                '<circle cx="64" cy="64" r="64" fill="url(#g3)"/>' +
                '<circle cx="64" cy="64" r="54" fill="none" stroke="#f5c342" stroke-width="3"/>' +
                '<path d="M32 42H96L64 98L32 42Z" fill="rgba(56,189,248,0.22)" stroke="#7dd3fc" stroke-width="6" stroke-linejoin="round"/>' +
                '<path d="M64 42V98" stroke="#f5c342" stroke-width="4"/>'
            )
        },
        {
            id: 'cyber_globe',
            label: 'Cyber Earth',
            src: buildSvgData(
                '<defs><radialGradient id="g4" cx="38%" cy="32%" r="75%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="52%" stop-color="#0284c7"/><stop offset="100%" stop-color="#051129"/></radialGradient></defs>' +
                '<circle cx="64" cy="64" r="64" fill="#030712"/>' +
                '<circle cx="64" cy="64" r="46" fill="url(#g4)" stroke="#f5c342" stroke-width="3"/>' +
                '<ellipse cx="64" cy="64" rx="46" ry="18" fill="none" stroke="#bae6fd" stroke-width="2" stroke-opacity="0.75"/>' +
                '<ellipse cx="64" cy="64" rx="20" ry="46" fill="none" stroke="#bae6fd" stroke-width="2" stroke-opacity="0.75"/>' +
                '<ellipse cx="64" cy="64" rx="54" ry="15" transform="rotate(-18 64 64)" fill="none" stroke="#ffd970" stroke-width="3.2"/>'
            )
        }
    ];
};

window.enforceRoyalBrandAvatars = function () {
    const user = window.currentUser || {};
    const tgId = user.tg_id || '';
    const cachedAvatar = tgId ? (localStorage.getItem('orx_custom_avatar_' + tgId) || '') : '';
    const rawAvatar = window.ORX_PENDING_AVATAR_URL || user.avatar_url || cachedAvatar || 'logo.png.jpg?v=4.9';
    const avatarUrl = window.isSafeOrxImageUrl(rawAvatar) ? rawAvatar : 'logo.png.jpg?v=4.9';

    ['topUserAvatar', 'profileAvatarImg', 'headerUserAvatar', 'profileUserAvatar'].forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.tagName === 'IMG') {
            if (el.getAttribute('src') !== avatarUrl) el.setAttribute('src', avatarUrl);
        } else {
            el.textContent = '';
            el.style.backgroundImage = 'url("' + avatarUrl + '")';
            el.style.backgroundSize = 'cover';
            el.style.backgroundPosition = 'center';
        }
    });
};

window.renderOrxProfileStatsGrid = function () {
    const user = window.currentUser || {};
    const balEl = document.getElementById('profileBalanceDisplay');
    const rankEl = document.getElementById('profileRankDisplay');
    const refEl = document.getElementById('profileReferralsDisplay');
    const joinEl = document.getElementById('profileJoinDateDisplay');

    const bal = parseFloat(user.balance || 0);
    if (balEl) balEl.textContent = bal.toFixed(4) + ' $ORX';

    const sessions = parseInt(user.completed_sessions || 0, 10);
    const lv = Math.min(10, Math.floor(sessions / 5) + 1);
    let rankTxt = window.orxProfTr('rank_beginner', 'Beginner');
    if (lv >= 6) rankTxt = window.orxProfTr('rank_royal', 'Royal Miner');
    else if (lv >= 3) rankTxt = window.orxProfTr('rank_pioneer', 'Pioneer');
    if (rankEl) rankEl.textContent = rankTxt + ' · LV ' + lv;

    if (refEl) {
        const count = typeof window.orxDirectAlliesCount === 'number'
            ? window.orxDirectAlliesCount
            : parseInt(document.getElementById('invitedCountDisplay')?.textContent || '0', 10);
        refEl.textContent = String(isNaN(count) ? 0 : count);
    }

    if (joinEl) {
        const rawDate = user.created_at;
        if (rawDate) {
            try {
                const d = new Date(rawDate);
                const lang = (user.lang || localStorage.getItem('orx_lang_chosen') || 'en');
                joinEl.textContent = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                });
            } catch (e) {
                joinEl.textContent = String(rawDate).slice(0, 10);
            }
        } else {
            joinEl.textContent = '—';
        }
    }
};

window.renderOrxAvatarPresets = function () {
    const grid = document.getElementById('orxAvatarPresetsGrid');
    if (!grid) return;
    const presets = window.getOrxRoyalPresetAvatars();
    const currentSrc = window.ORX_PENDING_AVATAR_URL || (window.currentUser && window.currentUser.avatar_url) || '';

    grid.innerHTML = '';
    presets.forEach(function (item) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'avatar-preset-btn' + (currentSrc === item.src ? ' is-selected' : '');
        btn.setAttribute('aria-label', item.label);
        btn.title = item.label;

        const img = document.createElement('img');
        img.src = item.src;
        img.alt = item.label;
        img.setAttribute('referrerpolicy', 'no-referrer');
        btn.appendChild(img);

        btn.addEventListener('click', function () {
            window.selectRoyalPresetAvatar(item.src);
        });
        grid.appendChild(btn);
    });
};

window.toggleAvatarPickerDrawer = function (forceOpen) {
    const drawer = document.getElementById('profileAvatarPickerDrawer');
    if (!drawer) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !drawer.classList.contains('is-open');
    drawer.classList.toggle('is-open', willOpen);
    if (willOpen) window.renderOrxAvatarPresets();
};

window.selectRoyalPresetAvatar = async function (presetSrc) {
    if (!window.isSafeOrxImageUrl(presetSrc)) return;
    window.ORX_PENDING_AVATAR_URL = presetSrc;
    window.enforceRoyalBrandAvatars();
    window.renderOrxAvatarPresets();

    const user = window.currentUser;
    if (user && user.tg_id) {
        try { localStorage.setItem('orx_custom_avatar_' + user.tg_id, presetSrc); } catch (e) {}
        if (window.sbClient) {
            try {
                const { error } = await window.sbClient
                    .from('users')
                    .update({ avatar_url: presetSrc })
                    .eq('tg_id', user.tg_id);
                if (!error) {
                    user.avatar_url = presetSrc;
                    window.ORX_PENDING_AVATAR_URL = null;
                }
            } catch (e) {}
        }
    }
    if (typeof window.playTaskTone === 'function') window.playTaskTone();
    if (typeof window.updateUI === 'function') window.updateUI();
};

window.syncProfileInputsFromUser = function () {
    const user = window.currentUser || {};
    const tgId = user.tg_id || '';
    const cachedNick = tgId ? (localStorage.getItem('orx_custom_nick_' + tgId) || '') : '';
    const effectiveNick = user.nickname || cachedNick || '';

    const nickInput = document.getElementById('profileNicknameInput');
    if (nickInput && effectiveNick && document.activeElement !== nickInput) {
        nickInput.value = effectiveNick;
    }
    window.enforceRoyalBrandAvatars();
    window.renderOrxProfileStatsGrid();
    window.renderOrxAvatarPresets();
};

window.saveRoyalNickname = async function () {
    const nickInput = document.getElementById('profileNicknameInput');
    const saveBtn = document.getElementById('saveNicknameBtn');
    if (!nickInput) return;

    const cleanName = nickInput.value.trim().slice(0, 24);
    if (!cleanName) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxProfTr('nickname_empty_err', 'Please enter a valid nickname.'));
        }
        return;
    }

    const user = window.currentUser;
    const tgId = user && user.tg_id ? user.tg_id : null;
    const pendingAvatar = window.ORX_PENDING_AVATAR_URL || (user && user.avatar_url) || (tgId ? localStorage.getItem('orx_custom_avatar_' + tgId) : null);

    try {
        if (saveBtn) saveBtn.disabled = true;

        if (tgId) {
            try { localStorage.setItem('orx_custom_nick_' + tgId, cleanName); } catch (e) {}
            if (pendingAvatar && window.isSafeOrxImageUrl(pendingAvatar)) {
                try { localStorage.setItem('orx_custom_avatar_' + tgId, pendingAvatar); } catch (e) {}
            }
        }

        if (window.sbClient && tgId) {
            const updatePayload = { nickname: cleanName };
            if (pendingAvatar && window.isSafeOrxImageUrl(pendingAvatar)) {
                updatePayload.avatar_url = pendingAvatar;
            }
            const { error } = await window.sbClient
                .from('users')
                .update(updatePayload)
                .eq('tg_id', tgId);
            if (error) throw error;

            window.currentUser.nickname = cleanName;
            if (updatePayload.avatar_url) {
                window.currentUser.avatar_url = updatePayload.avatar_url;
                window.ORX_PENDING_AVATAR_URL = null;
            }
        } else if (window.currentUser) {
            window.currentUser.nickname = cleanName;
            if (pendingAvatar) window.currentUser.avatar_url = pendingAvatar;
        }

        if (typeof window.playTaskTone === 'function') window.playTaskTone();
        window.enforceRoyalBrandAvatars();
        window.renderOrxProfileStatsGrid();
        window.toggleAvatarPickerDrawer(false);
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof window.loadReferralHierarchy === 'function') window.loadReferralHierarchy();

        if (saveBtn) {
            const oldTxt = saveBtn.textContent;
            saveBtn.textContent = '✓ ' + window.orxProfTr('saved_btn', window.orxProfTr('saved_ok', 'Saved'));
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
    if (!file) return;

    // Validate image MIME type (block svg/scripts)
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type || '')) {
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError(window.orxProfTr('avatar_save_failed', 'Please select a valid JPG, PNG, or WEBP photo.'));
        }
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = async function () {
            try {
                const canvas = document.createElement('canvas');
                const size = 160;
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');

                // Center square crop so uploaded portraits look crisp in circular frames
                const minDim = Math.min(img.width, img.height);
                const sx = Math.max(0, (img.width - minDim) * 0.5);
                const sy = Math.max(0, (img.height - minDim) * 0.5);
                ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

                const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
                if (!window.isSafeOrxImageUrl(compressedDataUrl)) throw new Error('Invalid image encoding');

                window.ORX_PENDING_AVATAR_URL = compressedDataUrl;
                window.enforceRoyalBrandAvatars();
                window.toggleAvatarPickerDrawer(false);

                const user = window.currentUser;
                if (user && user.tg_id) {
                    try { localStorage.setItem('orx_custom_avatar_' + user.tg_id, compressedDataUrl); } catch (storageErr) {}
                    if (window.sbClient) {
                        const { error } = await window.sbClient
                            .from('users')
                            .update({ avatar_url: compressedDataUrl })
                            .eq('tg_id', user.tg_id);
                        if (error) throw error;
                        user.avatar_url = compressedDataUrl;
                        window.ORX_PENDING_AVATAR_URL = null;
                    }
                }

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

window.ORX_ONCHAIN_BALANCE = 0;
window.ORX_WALLET_CONNECTED = false;

window.syncOnChainOrxHodlBalance = async function () {
    const walletAddr = (window.currentUser && window.currentUser.wallet_address) || window.connectedWalletAddress || '';
    let onChainOrx = 0;
    const isConnected = Boolean(walletAddr && String(walletAddr).trim().length > 20);
    window.ORX_WALLET_CONNECTED = isConnected;

    if (isConnected) {
        let timerId = null;
        try {
            const apiUrl = 'https://tonapi.io/v2/accounts/' + encodeURIComponent(String(walletAddr).trim()) + '/jettons';
            const controller = typeof AbortController === 'function' ? new AbortController() : null;
            if (controller) timerId = setTimeout(function () { controller.abort(); }, 7000);
            const resp = await fetch(apiUrl, controller ? { signal: controller.signal } : undefined);
            if (resp.ok) {
                const data = await resp.json();
                const balances = Array.isArray(data && data.balances) ? data.balances : [];
                const targetMaster = String(window.ORX_JETTON_MASTER || '').trim().toLowerCase();
                let orxJetton = null;
                if (targetMaster) {
                    orxJetton = balances.find(function (j) {
                        const addr = (j.jetton && j.jetton.address ? String(j.jetton.address) : '').trim().toLowerCase();
                        return addr === targetMaster;
                    });
                }
                if (!orxJetton) {
                    orxJetton = balances.find(function (j) {
                        const sym = (j.jetton && j.jetton.symbol ? String(j.jetton.symbol) : '').toUpperCase().trim();
                        return sym === 'ORX' || sym === '$ORX' || sym === 'ORXCOIN';
                    });
                }
                if (orxJetton && orxJetton.balance) {
                    const decimals = Number(orxJetton.jetton && orxJetton.jetton.decimals) || 9;
                    const parsed = Number(orxJetton.balance) / Math.pow(10, decimals);
                    if (Number.isFinite(parsed) && parsed >= 0) onChainOrx = parsed;
                }
            }
        } catch (e) {
            onChainOrx = 0;
        } finally {
            if (timerId) clearTimeout(timerId);
        }
    }

    window.ORX_ONCHAIN_BALANCE = onChainOrx;
    if (typeof window.renderDailyHodlTasks === 'function') {
        window.renderDailyHodlTasks();
    }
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
            window.renderOrxProfileStatsGrid();
            return res;
        };
        window.setLanguage.__orxSpanProtected = true;
    }
};

document.addEventListener('DOMContentLoaded', function () {
    window.enforceRoyalBrandAvatars();
    window.protectSpanTagsOnLanguageChange();
    window.renderOrxAvatarPresets();
    window.renderOrxProfileStatsGrid();
    window.syncOnChainOrxHodlBalance();
    setInterval(window.syncOnChainOrxHodlBalance, 30000);
});
