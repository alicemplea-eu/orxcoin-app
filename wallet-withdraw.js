// =========================================================================
// ORXcoin ($ORX) - Sovereign Withdrawal Engine (v6.3)
// Atomic Server Withdrawal + Idempotency Key + History via hyper-worker
// =========================================================================

window.ORX_WITHDRAW_MIN = 10.00;
window.ORX_WITHDRAW_MAX = 200.00;
window.ORX_WITHDRAW_FEE_RATE = 0.05;
window.orxWithdrawInProgress = false;

window.createWithdrawalIdempotencyKey = function () {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }
    } catch (e) {}
    return 'wd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
};

window.updateWithdrawPreview = function () {
    const input = document.getElementById('withdrawAmountInput');
    const feeEl = document.getElementById('withdrawFeePreview');
    const netEl = document.getElementById('withdrawNetPreview');
    if (!input) return;

    const gross = parseFloat(input.value || 0);
    if (isNaN(gross) || gross <= 0) {
        if (feeEl) feeEl.textContent = '0.0000 $ORX';
        if (netEl) netEl.textContent = '0.0000 $ORX';
        return;
    }

    const fee = parseFloat((gross * window.ORX_WITHDRAW_FEE_RATE).toFixed(6));
    const net = parseFloat((gross - fee).toFixed(6));
    if (feeEl) feeEl.textContent = fee.toFixed(4) + ' $ORX';
    if (netEl) netEl.textContent = net.toFixed(4) + ' $ORX';
};

window.setMaxWithdrawAmount = function () {
    const input = document.getElementById('withdrawAmountInput');
    if (!input || !window.currentUser) return;
    const bal = parseFloat(window.currentUser.balance || 0);
    const maxAllowed = Math.min(window.ORX_WITHDRAW_MAX, bal);
    input.value = maxAllowed > 0 ? maxAllowed.toFixed(2) : '';
    window.updateWithdrawPreview();
};

window.submitSovereignWithdrawal = async function () {
    if (window.orxWithdrawInProgress) return;
    const t = window.t || function (k, f) { return f || k; };

    try {
        if (typeof window.orxInvokeWorker !== 'function' || !window.currentUser || !window.currentUser.tg_id) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(t('conn_error', 'Connection error. Reload inside Telegram.'));
            }
            return;
        }

        if (!window.currentUser.wallet_address || !window.currentUser.is_verified) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(t('withdraw_locked_err', 'Connect wallet and complete Sovereign Verification first.'));
            }
            return;
        }

        const input = document.getElementById('withdrawAmountInput');
        const gross = parseFloat(input ? input.value : 0);
        const currentBal = parseFloat(window.currentUser.balance || 0);

        if (isNaN(gross) || gross < window.ORX_WITHDRAW_MIN || gross > window.ORX_WITHDRAW_MAX) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(t('withdraw_range_err', 'Amount must be between 10.00 and 200.00 $ORX.'));
            }
            return;
        }

        if (gross > currentBal) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(t('insufficient_bal_err', 'Insufficient confirmed $ORX balance.'));
            }
            return;
        }

        window.orxWithdrawInProgress = true;
        const btn = document.getElementById('requestWithdrawBtn');
        if (btn) btn.disabled = true;

        const idempotencyKey = window.createWithdrawalIdempotencyKey();
        const res = await window.orxInvokeWorker('request_withdrawal', {
            gross_amount: gross,
            idempotency_key: idempotencyKey
        });

        if (!res.ok) {
            const code = res.data && res.data.code;
            if (code === 'SOVEREIGN_REQUIRED') {
                throw new Error(t('withdraw_locked_err', 'Connect wallet and complete Sovereign Verification first.'));
            }
            if (code === 'WITHDRAW_OUT_OF_RANGE') {
                throw new Error(t('withdraw_range_err', 'Amount must be between 10.00 and 200.00 $ORX.'));
            }
            if (code === 'INSUFFICIENT_BALANCE') {
                throw new Error(t('insufficient_bal_err', 'Insufficient confirmed $ORX balance.'));
            }
            throw new Error((res.data && res.data.error) || t('withdraw_failed_err', 'Withdrawal request failed. Balance was not deducted.'));
        }

        if (res.data && res.data.new_balance !== undefined && res.data.new_balance !== null) {
            window.currentUser.balance = Number(res.data.new_balance);
        } else {
            window.currentUser.balance = parseFloat(Math.max(0, currentBal - gross).toFixed(6));
        }

        if (input) input.value = '';
        window.updateWithdrawPreview();

        if (typeof window.playRewardSound === 'function') window.playRewardSound();
        if (typeof window.updateUI === 'function') window.updateUI();
        await window.loadWithdrawalHistory();
    } catch (err) {
        console.error('submitSovereignWithdrawal error:', err);
        if (typeof window.showRoyalError === 'function') {
            window.showRoyalError((err && err.message) || t('withdraw_failed_err', 'Withdrawal request failed. Balance was not deducted.'));
        }
    } finally {
        window.orxWithdrawInProgress = false;
        const btn = document.getElementById('requestWithdrawBtn');
        if (btn && window.currentUser && window.currentUser.wallet_address && window.currentUser.is_verified) {
            btn.disabled = false;
        }
    }
};

window.loadWithdrawalHistory = async function () {
    const container = document.getElementById('withdrawHistoryList') || document.getElementById('withdrawalHistoryList');
    if (!container || typeof window.orxInvokeWorker !== 'function' || !window.currentUser || !window.currentUser.tg_id) return;

    const t = window.t || function (k, f) { return f || k; };
    const esc = function (v) {
        return String(v || '').replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    };

    try {
        const res = await window.orxInvokeWorker('get_withdrawals', {});
        if (!res.ok) throw new Error((res.data && res.data.error) || 'Failed to load withdrawal history');
        const rows = Array.isArray(res.data && res.data.withdrawals) ? res.data.withdrawals : [];

        if (rows.length === 0) {
            container.innerHTML = `<div class="empty-allies-note">${t('no_withdrawals_yet', 'No withdrawal requests yet.')}</div>`;
            return;
        }

        let html = '';
        rows.forEach(function (row) {
            const st = String(row.status || 'PENDING').toUpperCase();
            const isSuccess = st === 'COMPLETED' || st === 'CONFIRMED' || st === 'SUCCESS';
            const isError = st === 'REJECTED' || st === 'CANCELLED' || st === 'FAILED' || st === 'ERROR';
            const badgeClass = isSuccess ? 'is-verified' : (isError ? 'is-rejected' : 'is-pending');
            const dateStr = row.created_at ? new Date(row.created_at).toLocaleDateString() : '';
            const refCode = row.reference_code || (row.id ? ('ORX-' + String(row.id).slice(0, 8).toUpperCase()) : '');
            const reasonLine = (isError && row.failure_reason)
                ? `<div class="ally-row-sub" style="color:#fca5a5;">${esc(t('withdraw_reason_lbl', 'Reason'))}: ${esc(row.failure_reason)}</div>`
                : '';

            html += `
            <div class="ally-row-card">
                <div class="ally-row-left">
                    <span class="royal-task-icon">💸</span>
                    <div>
                        <div class="ally-row-name ltr-num" dir="ltr">${parseFloat(row.net_amount || 0).toFixed(4)} $ORX</div>
                        <div class="ally-row-sub">${t('gross_label', 'Gross')}: <span dir="ltr">${parseFloat(row.gross_amount || 0).toFixed(2)}</span>${refCode ? ' • <span dir="ltr">#' + esc(refCode) + '</span>' : ''}${dateStr ? ' • ' + esc(dateStr) : ''}</div>
                        ${reasonLine}
                    </div>
                </div>
                <div class="ally-row-badge ${badgeClass}">${esc(st)}</div>
            </div>`;
        });

        container.innerHTML = html;
    } catch (err) {
        console.error('loadWithdrawalHistory error:', err);
    }
};
