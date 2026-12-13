// =========================================================================
// ORXcoin ($ORX) - Triangular Referral Pyramid (10% / 5%) & Allies (v4.5)
// Sub-module for wallet-profile.js
// =========================================================================

window.loadReferralHierarchy = async function () {
    try {
        if (!window.sbClient || !window.currentUser || !window.currentUser.tg_id) return;
        const myId = window.currentUser.tg_id;

        const { data: tier1List, error: err1 } = await window.sbClient
            .from('users')
            .select('tg_id, nickname, username, is_verified, completed_sessions, created_at')
            .eq('referred_by', myId)
            .order('created_at', { ascending: false });

        if (err1) throw err1;
        const directAllies = Array.isArray(tier1List) ? tier1List : [];
        const verifiedDirect = directAllies.filter(u => Boolean(u.is_verified));

        let tier2Allies = [];
        if (directAllies.length > 0) {
            const tier1Ids = directAllies.map(u => u.tg_id);
            const { data: tier2Data, error: err2 } = await window.sbClient
                .from('users')
                .select('tg_id, is_verified')
                .in('referred_by', tier1Ids);

            if (!err2 && Array.isArray(tier2Data)) {
                tier2Allies = tier2Data;
            }
        }

        const invitedCountEl = document.getElementById('invitedCountDisplay');
        const verifiedCountEl = document.getElementById('verifiedCountDisplay');
        if (invitedCountEl) invitedCountEl.textContent = String(directAllies.length);
        if (verifiedCountEl) verifiedCountEl.textContent = String(verifiedDirect.length);

        window.renderTriangularReferralPyramid(directAllies, tier2Allies);
        window.renderDirectAlliesList(directAllies);
    } catch (err) {
        console.error('loadReferralHierarchy error:', err);
    }
};

window.renderTriangularReferralPyramid = function (tier1Allies, tier2Allies) {
    const box = document.getElementById('referralPyramidContainer');
    if (!box) return;

    const t = window.t || ((k, f) => f || k);
    const commanderName = (window.currentUser && window.currentUser.nickname) ? window.currentUser.nickname : t('you_commander', 'You (Commander)');
    const t1Count = tier1Allies.length;
    const t2Count = tier2Allies.length;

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
            <span class="tier-badge">TIER 1 • 10%</span>
            <span class="tier-metric">${t1Count} ${t('direct_allies', 'Direct Allies')}</span>
        </div>

        <div class="pyramid-tier-node tier-level-2">
            <span class="tier-badge">TIER 2 • 5%</span>
            <span class="tier-metric">${t2Count} ${t('network_allies', 'Network Allies')}</span>
        </div>
    </div>`;
};

window.renderDirectAlliesList = function (allies) {
    const listEl = document.getElementById('invitedAlliesList');
    if (!listEl) return;

    const t = window.t || ((k, f) => f || k);
    if (!allies || allies.length === 0) {
        listEl.innerHTML = `<div class="empty-allies-note">${t('no_allies_yet', 'No invited allies yet. Share your royal link to build your network.')}</div>`;
        return;
    }

    let html = '';
    allies.forEach(function (ally) {
        const verified = Boolean(ally.is_verified);
        const dotClass = verified ? 'status-dot-green' : 'status-dot-red';
        const statusText = verified ? t('verified_short', 'Verified') : t('pending_short', 'Pending');
        const displayName = ally.nickname || (ally.username ? '@' + ally.username : ('Miner #' + ally.tg_id));

        html += `
        <div class="ally-row-card">
            <div class="ally-row-left">
                <span class="ally-status-dot ${dotClass}"></span>
                <div>
                    <div class="ally-row-name">${displayName}</div>
                    <div class="ally-row-sub">${t('sessions_label', 'Sessions')}: ${parseInt(ally.completed_sessions || 0, 10)}</div>
                </div>
            </div>
            <div class="ally-row-badge ${verified ? 'is-verified' : 'is-pending'}">${statusText}</div>
        </div>`;
    });

    listEl.innerHTML = html;
};
