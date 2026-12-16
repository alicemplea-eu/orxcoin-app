// =========================================================================
// ORXcoin ($ORX) - Dual-Channel Smart Notifications Client (v5.3)
// Web Push (Service Worker + VAPID) + Telegram Bot Sync via Hyper Worker
// =========================================================================

(function () {
    'use strict';

    const STATE = {
        swReg: null,
        vapidPublicKey: '',
        pushEnabled: true,
        tgNotifyEnabled: true,
        hasActiveSubscription: false,
        permission: (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported',
        supported: Boolean(
            typeof window !== 'undefined' &&
            'Notification' in window &&
            'serviceWorker' in navigator &&
            'PushManager' in window
        ),
        busy: false,
        initialized: false
    };

    function tr(key, fallback) {
        const lang = (window.currentUser && window.currentUser.lang) || localStorage.getItem('orx_lang_chosen') || 'en';
        const dict = (window.ORX_I18N && window.ORX_I18N[lang]) || (window.ORX_I18N && window.ORX_I18N.en) || {};
        if (dict[key]) return dict[key];
        if (typeof window.t === 'function') {
            const res = window.t(key, fallback);
            if (res && res !== key) return res;
        }
        return fallback;
    }

    function getHyperWorkerUrl() {
        return (window.ORX_CONFIG && window.ORX_CONFIG.HYPER_WORKER_URL) ||
            window.ORX_HYPER_WORKER_URL ||
            'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker';
    }

    function getSupabaseKey() {
        return (window.ORX_CONFIG && window.ORX_CONFIG.SUPABASE_KEY) ||
            window.SUPABASE_ANON_KEY ||
            '';
    }

    function getTelegramInitData() {
        try {
            return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
        } catch (e) {
            return '';
        }
    }

    function urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    async function callNotifyWorker(action, extraPayload) {
        const url = getHyperWorkerUrl();
        const key = getSupabaseKey();
        const initData = getTelegramInitData();
        const body = Object.assign({
            action: action,
            initData: initData,
            tg_id: (window.currentUser && window.currentUser.tg_id) ? Number(window.currentUser.tg_id) : null
        }, extraPayload || {});

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    apikey: key,
                    Authorization: 'Bearer ' + key
                },
                body: JSON.stringify(body)
            });
            return await res.json();
        } catch (err) {
            return { ok: false, error: String(err) };
        }
    }

    function applyDeepTabFromLocation() {
        try {
            const params = new URLSearchParams(window.location.search);
            const tab = params.get('tab');
            const validTabs = ['homeTab', 'earnTab', 'friendsTab', 'economyTab', 'walletTab', 'profileTab'];
            if (tab && validTabs.includes(tab) && typeof window.switchTab === 'function') {
                setTimeout(function () {
                    window.switchTab(tab);
                }, 120);
            }
        } catch (e) {}
    }

    function serializeSubscription(sub) {
        if (!sub || typeof sub.toJSON !== 'function') return null;
        const json = sub.toJSON();
        if (!json || !json.endpoint || !json.keys || !json.keys.p256dh || !json.keys.auth) {
            return null;
        }
        return {
            endpoint: json.endpoint,
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
            user_agent: (navigator.userAgent || '').slice(0, 240),
            platform: (navigator.platform || '').slice(0, 60)
        };
    }

    async function ensureServiceWorkerReady() {
        if (!STATE.supported) return null;
        if (STATE.swReg) return STATE.swReg;
        try {
            const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
            STATE.swReg = reg;
            return reg;
        } catch (e) {
            return null;
        }
    }

    window.syncPushSubscriptionIfPermitted = async function () {
        if (!STATE.supported) {
            STATE.permission = 'unsupported';
            window.renderNotificationSettingsUI();
            return false;
        }

        STATE.permission = Notification.permission;
        const reg = await ensureServiceWorkerReady();
        if (!reg) {
            window.renderNotificationSettingsUI();
            return false;
        }

        let currentSub = null;
        try {
            currentSub = await reg.pushManager.getSubscription();
        } catch (e) {}

        if (STATE.permission !== 'granted') {
            STATE.hasActiveSubscription = false;
            window.renderNotificationSettingsUI();
            return false;
        }

        if (!currentSub && STATE.pushEnabled && STATE.vapidPublicKey) {
            try {
                currentSub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(STATE.vapidPublicKey)
                });
            } catch (e) {
                currentSub = null;
            }
        }

        if (currentSub && STATE.pushEnabled && window.currentUser && window.currentUser.tg_id) {
            const subData = serializeSubscription(currentSub);
            if (subData) {
                const res = await callNotifyWorker('register_push_subscription', subData);
                STATE.hasActiveSubscription = Boolean(res && res.ok);
            }
        } else {
            STATE.hasActiveSubscription = Boolean(currentSub);
        }

        window.renderNotificationSettingsUI();
        return STATE.hasActiveSubscription;
    };

    window.initRoyalNotifications = async function () {
        if (!STATE.initialized) {
            STATE.initialized = true;
            applyDeepTabFromLocation();

            if (STATE.supported && navigator.serviceWorker) {
                navigator.serviceWorker.addEventListener('message', function (ev) {
                    const msg = ev && ev.data;
                    if (!msg) return;
                    if (msg.type === 'ORX_OPEN_TAB' && msg.tab && typeof window.switchTab === 'function') {
                        window.switchTab(msg.tab);
                    } else if (msg.type === 'ORX_PUSH_SUBSCRIPTION_CHANGED') {
                        window.syncPushSubscriptionIfPermitted();
                    }
                });
            }
        }

        await ensureServiceWorkerReady();

        const user = window.currentUser;
        if (user) {
            if (typeof user.push_enabled === 'boolean') STATE.pushEnabled = user.push_enabled;
            if (typeof user.tg_notify_enabled === 'boolean') STATE.tgNotifyEnabled = user.tg_notify_enabled;
        }

        if (user && user.tg_id) {
            const cfg = await callNotifyWorker('get_push_config');
            if (cfg && cfg.ok) {
                if (cfg.vapidPublicKey) STATE.vapidPublicKey = cfg.vapidPublicKey;
                if (typeof cfg.pushEnabled === 'boolean') STATE.pushEnabled = cfg.pushEnabled;
                if (typeof cfg.tgNotifyEnabled === 'boolean') STATE.tgNotifyEnabled = cfg.tgNotifyEnabled;
            }
        }

        await window.syncPushSubscriptionIfPermitted();
    };

    window.enablePushNotificationsFlow = async function () {
        if (STATE.busy) return;
        STATE.busy = true;
        window.renderNotificationSettingsUI();

        try {
            if (!STATE.supported) {
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(tr('notify_unsupported_msg', 'Push notifications are not supported in this browser/WebView. Telegram Bot messages remain active.'));
                }
                return;
            }

            if (Notification.permission === 'denied') {
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(tr('notify_denied_msg', 'Notifications are blocked in browser settings. Please allow them from site settings.'));
                }
                return;
            }

            const perm = await Notification.requestPermission();
            STATE.permission = perm;
            if (perm !== 'granted') {
                STATE.pushEnabled = false;
                await callNotifyWorker('update_notification_prefs', {
                    push_enabled: false,
                    tg_notify_enabled: STATE.tgNotifyEnabled
                });
                return;
            }

            if (!STATE.vapidPublicKey) {
                const cfg = await callNotifyWorker('get_push_config');
                if (cfg && cfg.vapidPublicKey) STATE.vapidPublicKey = cfg.vapidPublicKey;
            }

            const reg = await ensureServiceWorkerReady();
            if (!reg || !STATE.vapidPublicKey) {
                if (typeof window.showRoyalError === 'function') {
                    window.showRoyalError(tr('notify_setup_pending', 'Push service keys are not configured on server yet.'));
                }
                return;
            }

            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(STATE.vapidPublicKey)
                });
            }

            const subData = serializeSubscription(sub);
            if (subData) {
                const res = await callNotifyWorker('register_push_subscription', subData);
                if (res && res.ok) {
                    STATE.pushEnabled = true;
                    STATE.hasActiveSubscription = true;
                    if (window.currentUser) window.currentUser.push_enabled = true;
                    if (typeof window.playTaskTone === 'function') window.playTaskTone();
                }
            }
        } catch (err) {
            if (typeof window.showRoyalError === 'function') {
                window.showRoyalError(tr('notify_enable_failed', 'Could not activate device notifications. Please try again.'));
            }
        } finally {
            STATE.busy = false;
            window.renderNotificationSettingsUI();
        }
    };

    window.togglePushNotificationPref = async function () {
        if (STATE.busy) return;
        if (!STATE.pushEnabled || !STATE.hasActiveSubscription || STATE.permission !== 'granted') {
            await window.enablePushNotificationsFlow();
            return;
        }

        STATE.busy = true;
        window.renderNotificationSettingsUI();
        try {
            let endpoint = '';
            if (STATE.swReg && STATE.swReg.pushManager) {
                const sub = await STATE.swReg.pushManager.getSubscription();
                if (sub) {
                    endpoint = sub.endpoint;
                    await sub.unsubscribe().catch(function () {});
                }
            }
            await callNotifyWorker('deactivate_push_subscription', { endpoint: endpoint });
            await callNotifyWorker('update_notification_prefs', {
                push_enabled: false,
                tg_notify_enabled: STATE.tgNotifyEnabled
            });
            STATE.pushEnabled = false;
            STATE.hasActiveSubscription = false;
            if (window.currentUser) window.currentUser.push_enabled = false;
        } finally {
            STATE.busy = false;
            window.renderNotificationSettingsUI();
        }
    };

    window.toggleTelegramNotificationPref = async function () {
        if (STATE.busy) return;
        STATE.busy = true;
        const nextVal = !STATE.tgNotifyEnabled;
        try {
            const res = await callNotifyWorker('update_notification_prefs', {
                push_enabled: STATE.pushEnabled,
                tg_notify_enabled: nextVal
            });
            if (!res || res.ok !== false) {
                STATE.tgNotifyEnabled = nextVal;
                if (window.currentUser) window.currentUser.tg_notify_enabled = nextVal;
                if (typeof window.playTaskTone === 'function') window.playTaskTone();
            }
        } finally {
            STATE.busy = false;
            window.renderNotificationSettingsUI();
        }
    };

    window.openNotificationSettingsModal = function () {
        window.renderNotificationSettingsUI();
        const modal = document.getElementById('notificationSettingsModal');
        if (modal) modal.classList.add('open');
    };

    window.closeNotificationSettingsModal = function () {
        const modal = document.getElementById('notificationSettingsModal');
        if (modal) modal.classList.remove('open');
    };

    window.renderNotificationSettingsUI = function () {
        const pushActive = STATE.supported && STATE.permission === 'granted' && STATE.pushEnabled && STATE.hasActiveSubscription;

        const bellDot = document.getElementById('notifBellDot');
        if (bellDot) {
            bellDot.classList.toggle('is-active', Boolean(pushActive || STATE.tgNotifyEnabled));
            bellDot.classList.toggle('is-attention', Boolean(!pushActive && STATE.supported && STATE.permission === 'default'));
        }

        const statusBadge = document.getElementById('pushDeviceStatusBadge');
        const profileStatusBadge = document.getElementById('profilePushStatusBadge');
        let statusLabel = tr('notify_status_off', 'Disabled');
        let statusClass = 'notify-pill is-off';

        if (!STATE.supported) {
            statusLabel = tr('notify_status_unsupported', 'Telegram Only');
            statusClass = 'notify-pill is-warn';
        } else if (STATE.permission === 'denied') {
            statusLabel = tr('notify_status_blocked', 'Blocked in Browser');
            statusClass = 'notify-pill is-blocked';
        } else if (pushActive) {
            statusLabel = tr('notify_status_active', 'Active');
            statusClass = 'notify-pill is-on';
        }

        [statusBadge, profileStatusBadge].forEach(function (el) {
            if (!el) return;
            el.className = statusClass;
            el.textContent = statusLabel;
        });

        const pushBtn = document.getElementById('togglePushNotifyBtn');
        const profilePushBtn = document.getElementById('profileTogglePushBtn');
        const pushBtnTxt = pushActive
            ? tr('notify_turn_off', 'Disable')
            : tr('notify_turn_on', 'Enable');
        [pushBtn, profilePushBtn].forEach(function (btn) {
            if (!btn) return;
            btn.disabled = STATE.busy;
            btn.textContent = pushBtnTxt;
            btn.className = pushActive ? 'outline-gold-btn notify-toggle-btn' : 'gold-action-btn notify-toggle-btn';
        });

        const tgBtn = document.getElementById('toggleTgNotifyBtn');
        const profileTgBtn = document.getElementById('profileToggleTgBtn');
        const tgBtnTxt = STATE.tgNotifyEnabled
            ? ('✓ ' + tr('notify_status_active', 'Active'))
            : tr('notify_status_off', 'Disabled');
        [tgBtn, profileTgBtn].forEach(function (btn) {
            if (!btn) return;
            btn.disabled = STATE.busy;
            btn.textContent = tgBtnTxt;
            btn.className = STATE.tgNotifyEnabled ? 'gold-action-btn notify-toggle-btn' : 'outline-gold-btn notify-toggle-btn';
        });

        const hintEl = document.getElementById('notifyPermissionHint');
        if (hintEl) {
            if (!STATE.supported) {
                hintEl.textContent = tr('notify_unsupported_msg', 'Push notifications are unavailable inside this WebView; Telegram Bot notifications stay active.');
            } else if (STATE.permission === 'denied') {
                hintEl.textContent = tr('notify_denied_msg', 'Permission blocked in browser settings. Enable notifications in site settings to receive alerts.');
            } else {
                hintEl.textContent = tr('notify_channels_hint', 'Receive instant alerts for 8h mining completion, referrals, and withdrawals.');
            }
        }
    };

    window.ORX_NOTIFICATIONS = {
        getState: function () { return Object.assign({}, STATE); },
        urlBase64ToUint8Array: urlBase64ToUint8Array
    };

    document.addEventListener('DOMContentLoaded', function () {
        window.initRoyalNotifications();
    });
})();
