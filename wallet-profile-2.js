// =========================================================================
// ORXcoin ($ORX) - Triangular Referral Pyramid (10% / 5%) & Allies (v7.1)
// Privacy-Masked Referrals via hyper-worker (Zero tg_id Exposure)
// =========================================================================

window.orxRefTr = function (key, fallbackEn) {
    const lang = window.currentLang || localStorage.getItem('orx_lang_chosen') || (window.currentUser && window.currentUser.lang) || 'en';
    const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N['en']) || {};
    if (dict[key]) return dict[key];
    if (typeof window.t === 'function') {
        const res = window.t(key, fallbackEn);
        if (res && res !== key) return res;
    }
    return fallbackEn;
};

window.loadReferralHierarchy = async function () {
    const listEl = document.getElementById('invitedAlliesList');
    try {
        if (typeof window.orxInvokeWorker !== 'function' || !window.currentUser || !window.currentUser.tg_id) {
            window.renderTriangularReferralPyramid([], 0);
            window.renderDirectAlliesList([]);
            return;
        }

        if (listEl && !listEl.querySelector('.ally-row-card')) {
            listEl.innerHTML = `<div class="empty-allies-note">${window.orxRefTr('leaderboard_loading', 'Loading allies...')}</div>`;
        }

        const res = await window.orxInvokeWorker('get_referrals', {});
        if (!res.ok || !res.data) {
            throw new Error((res.data && res.data.error) || ('HTTP ' + (res.status || 0)));
        }

        const directAllies = Array.isArray(res.data.allies) ? res.data.allies : [];
        const directCount = Number.isFinite(Number(res.data.direct_count))
            ? Number(res.data.direct_count)
            : directAllies.length;
        const verifiedCount = Number.isFinite(Number(res.data.verified_count))
            ? Number(res.data.verified_count)
            : directAllies.filter(function (u) { return Boolean(u.is_verified); }).length;
        const tier2Count = Number.isFinite(Number(res.data.tier2_count))
            ? Number(res.data.tier2_count)
            : 0;

        const invitedCountEl = document.getElementById('invitedCountDisplay');
        const verifiedCountEl = document.getElementById('verifiedCountDisplay');
        const profileRefEl = document.getElementById('profileReferralsDisplay');
        window.orxDirectAlliesCount = directCount;
        if (invitedCountEl) invitedCountEl.textContent = String(directCount);
        if (verifiedCountEl) verifiedCountEl.textContent = String(verifiedCount);
        if (profileRefEl) profileRefEl.textContent = String(directCount);

        window.renderTriangularReferralPyramid(directAllies, tier2Count);
        window.renderDirectAlliesList(directAllies);
    } catch (err) {
        console.error('loadReferralHierarchy error:', err);
        window.renderTriangularReferralPyramid([], 0);
        if (listEl) {
            const errMsg = window.escapeOrxHtml(String(err && err.message ? err.message : err));
            listEl.innerHTML = `<div class="empty-allies-note" style="color:#fca5a5;">${errMsg}</div>`;
        }
    }
};

window.escapeOrxHtml = function (str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(new RegExp(String.fromCharCode(39), 'g'), '');
};

window.renderTriangularReferralPyramid = function (tier1Allies, tier2AlliesOrCount) {
    const box = document.getElementById('referralPyramidContainer');
    if (!box) return;

    const commanderName = window.escapeOrxHtml(
        (window.currentUser && window.currentUser.nickname)
            ? window.currentUser.nickname
            : window.orxRefTr('you_commander', 'You (Commander)')
    );
    const t1Count = Array.isArray(tier1Allies) ? tier1Allies.length : Number(tier1Allies || 0);
    const t2Count = Array.isArray(tier2AlliesOrCount) ? tier2AlliesOrCount.length : Number(tier2AlliesOrCount || 0);

    box.innerHTML = `
    <div class="royal-pyramid-wrapper">
        <svg class="royal-pyramid-svg" viewBox="0 0 320 210" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="goldPyramidStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffd970" stop-opacity="0.95"/>
                    <stop offset="50%" stop-color="#f5b82e" stop-opacity="0.75"/>
                    <stop offset="100%" stop-color="#d4941a" stop-opacity="0.95"/>
                </linearGradient>
                <linearGradient id="goldPyramidFill" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#f5b82e" stop-opacity="0.22"/>
                    <stop offset="100%" stop-color="#0d111a" stop-opacity="0.05"/>
                </linearGradient>
            </defs>
            <polygon points="160,16 24,192 296,192" fill="url(#goldPyramidFill)" stroke="url(#goldPyramidStroke)" stroke-width="2"/>
            <line x1="92" y1="104" x2="228" y2="104" stroke="url(#goldPyramidStroke)" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="160" y1="16" x2="160" y2="192" stroke="url(#goldPyramidStroke)" stroke-width="1" stroke-opacity="0.4"/>
            <circle cx="160" cy="16" r="5" fill="#ffd970"/>
            <circle cx="92" cy="104" r="4" fill="#f5b82e"/>
            <circle cx="228" cy="104" r="4" fill="#f5b82e"/>
            <circle cx="24" cy="192" r="4" fill="#d4941a"/>
            <circle cx="296" cy="192" r="4" fill="#d4941a"/>
        </svg>

        <div class="pyramid-tier-node tier-apex">
            <span class="tier-crown">👑</span>
            <span class="tier-label">${commanderName}</span>
        </div>

        <div class="pyramid-tier-node tier-level-1">
            <span class="tier-badge" dir="ltr">TIER 1 • 10%</span>
            <span class="tier-metric"><span dir="ltr">${t1Count}</span> ${window.orxRefTr('direct_allies', 'Direct Allies')}</span>
        </div>

        <div class="pyramid-tier-node tier-level-2">
            <span class="tier-badge" dir="ltr">TIER 2 • 5%</span>
            <span class="tier-metric"><span dir="ltr">${t2Count}</span> ${window.orxRefTr('network_allies', 'Network Allies')}</span>
        </div>
    </div>`;
};

window.renderDirectAlliesList = function (allies) {
    const listEl = document.getElementById('invitedAlliesList');
    if (!listEl) return;

    if (!allies || allies.length === 0) {
        listEl.innerHTML = `<div class="empty-allies-note">${window.orxRefTr('no_allies_yet', 'No invited allies yet. Share your royal link to build your network.')}</div>`;
        return;
    }

    let html = '';
    allies.forEach(function (ally, idx) {
        const verified = Boolean(ally.is_verified);
        const dotClass = verified ? 'status-dot-green' : 'status-dot-red';
        const statusText = verified ? window.orxRefTr('verified_short', 'Verified') : window.orxRefTr('pending_short', 'Pending');
        const safeNick = ally.nickname ? window.escapeOrxHtml(ally.nickname) : '';
        const safeUser = ally.username ? window.escapeOrxHtml(ally.username) : '';
        const aliasNum = parseInt(ally.alias_index || (idx + 1), 10);
        const displayName = safeNick || (safeUser ? ('<span dir="ltr">@' + safeUser + '</span>') : ('<span dir="ltr">Pioneer #' + aliasNum + '</span>'));

        html += `
        <div class="ally-row-card">
            <div class="ally-row-left">
                <span class="ally-status-dot ${dotClass}"></span>
                <div>
                    <div class="ally-row-name">${displayName}</div>
                    <div class="ally-row-sub">${window.orxRefTr('sessions_label', 'Sessions')}: <span dir="ltr">${parseInt(ally.completed_sessions || 0, 10)}</span></div>
                </div>
            </div>
            <div class="ally-row-badge ${verified ? 'is-verified' : 'is-pending'}">${statusText}</div>
        </div>`;
    });

    listEl.innerHTML = html;
};
