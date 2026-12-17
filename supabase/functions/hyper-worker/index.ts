// =============================================================================
// ORXcoin ($ORX) — Supabase Edge Function: hyper-worker (Dual-Channel Notifier)
// Independent Delivery: Web Push (VAPID) + Telegram Bot API
// Strict Security: Telegram WebApp initData HMAC-SHA256 verification + Internal Secret
// =============================================================================

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-orx-internal-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const HODL_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const ORX_HODL_TIERS: Record<string, { id: string; req: number; reward: number }> = {
  hodl_10: { id: 'hodl_10', req: 10, reward: 0.035 },
  hodl_25: { id: 'hodl_25', req: 25, reward: 0.088 },
  hodl_50: { id: 'hodl_50', req: 50, reward: 0.175 },
  hodl_100: { id: 'hodl_100', req: 100, reward: 0.350 },
  hodl_250: { id: 'hodl_250', req: 250, reward: 0.875 }
};

async function fetchOnChainOrxBalance(
  walletAddress: string,
  jettonMaster?: string
): Promise<{ ok: boolean; balance: number }> {
  const cleanAddr = String(walletAddress || '').trim();
  if (!/^[A-Za-z0-9_:-]{20,128}$/.test(cleanAddr)) {
    return { ok: false, balance: 0 };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const apiUrl = `https://tonapi.io/v2/accounts/${encodeURIComponent(cleanAddr)}/jettons`;
    const resp = await fetch(apiUrl, { signal: controller.signal });
    if (!resp.ok) {
      return { ok: false, balance: 0 };
    }
    const data = await resp.json().catch(() => null) as { balances?: Array<{ balance?: string; jetton?: { address?: string; symbol?: string; decimals?: number } }> } | null;
    const balances = Array.isArray(data?.balances) ? data.balances : [];
    const targetMaster = String(jettonMaster || '').trim().toLowerCase();

    let orxJetton = targetMaster
      ? balances.find((j) => String(j?.jetton?.address || '').trim().toLowerCase() === targetMaster)
      : undefined;

    if (!orxJetton) {
      orxJetton = balances.find((j) => {
        const sym = String(j?.jetton?.symbol || '').toUpperCase().trim();
        return sym === 'ORX' || sym === '$ORX' || sym === 'ORXCOIN';
      });
    }

    if (!orxJetton || !orxJetton.balance) {
      return { ok: true, balance: 0 };
    }

    const decimals = Number(orxJetton.jetton?.decimals) || 9;
    const parsed = Number(orxJetton.balance) / Math.pow(10, decimals);
    return {
      ok: true,
      balance: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
    };
  } catch {
    return { ok: false, balance: 0 };
  } finally {
    clearTimeout(timer);
  }
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Raw(keyBytes: Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(data));
}

function bytesToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyTelegramInitData(initData: string, botToken: string): Promise<{ valid: boolean; tgId: number | null }> {
  try {
    if (!initData || !botToken) return { valid: false, tgId: null };
    const params = new URLSearchParams(initData);
    const receivedHash = params.get('hash') || '';
    if (!receivedHash) return { valid: false, tgId: null };

    const authDate = Number(params.get('auth_date') || 0);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!authDate || Math.abs(nowSec - authDate) > 86400) {
      return { valid: false, tgId: null };
    }

    const pairs: string[] = [];
    for (const [k, v] of params.entries()) {
      if (k !== 'hash') pairs.push(`${k}=${v}`);
    }
    pairs.sort((a, b) => a.localeCompare(b));
    const dataCheckString = pairs.join('\n');

    const secretKeyBuf = await hmacSha256Raw(
      new TextEncoder().encode('WebAppData'),
      botToken
    );
    const calcBuf = await hmacSha256Raw(new Uint8Array(secretKeyBuf), dataCheckString);
    const calcHex = bytesToHex(calcBuf);

    if (!timingSafeEqual(calcHex.toLowerCase(), receivedHash.toLowerCase())) {
      return { valid: false, tgId: null };
    }

    const userRaw = params.get('user');
    if (!userRaw) return { valid: false, tgId: null };
    const userObj = JSON.parse(userRaw);
    const tgId = Number(userObj && userObj.id);
    if (!Number.isFinite(tgId) || tgId <= 0) return { valid: false, tgId: null };
    return { valid: true, tgId };
  } catch {
    return { valid: false, tgId: null };
  }
}

function formatAmount(val: unknown): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0.0000 $ORX';
  return `${num.toFixed(4)} $ORX`;
}

export interface RenderedMessage {
  title: string;
  body: string;
  targetTab: 'homeTab' | 'friendsTab' | 'walletTab';
  requireInteraction?: boolean;
}

function renderNotificationContent(
  eventType: string,
  lang: string,
  payload: Record<string, unknown>
): RenderedMessage {
  const isAr = (lang || 'ar').toLowerCase() === 'ar';
  const amount = formatAmount(payload.net_amount ?? payload.gross_amount ?? payload.amount ?? 0);
  const refCode = String(payload.reference_code || '').trim();
  const reason = String(payload.failure_reason || '').trim();

  if (isAr) {
    switch (eventType) {
      case 'mining_completed':
        return {
          title: '⛏️ انتهت دورة التعدين!',
          body: 'اكتملت دورة التعدين لمدة 8 ساعات.\nافتح ORXcoin لاستلام مكافآتك وبدء دورة جديدة.',
          targetTab: 'homeTab',
          requireInteraction: true
        };
      case 'referral_new':
        return {
          title: '🎉 إحالة جديدة!',
          body: 'دخل مستخدم جديد إلى ORXcoin عبر رابط الإحالة الخاص بك.',
          targetTab: 'friendsTab'
        };
      case 'referral_unverified':
        return {
          title: '👤 إحالة جديدة بانتظار التوثيق',
          body: 'إحالتك الجديدة لم توثّق حسابها بعد.\nيمكنك متابعة حالة الإحالة من قسم الإحالات.',
          targetTab: 'friendsTab'
        };
      case 'referral_verified':
        return {
          title: '✅ تم توثيق إحالتك بنجاح!',
          body: 'أكمل المستخدم الجديد توثيق حسابه في ORXcoin.',
          targetTab: 'friendsTab'
        };
      case 'withdrawal_pending': {
        const lines = [
          '📤 تم استلام طلب السحب!',
          `المبلغ: ${amount}`,
          'الحالة: قيد المراجعة.'
        ];
        if (refCode) lines.push(`المرجع: #${refCode}`);
        lines.push('سنُعلمك عند تحديث حالة طلبك.');
        return {
          title: '📤 تم استلام طلب السحب!',
          body: lines.slice(1).join('\n'),
          targetTab: 'walletTab'
        };
      }
      case 'withdrawal_completed': {
        const lines = [
          `المبلغ: ${amount}`,
          'تم تأكيد عملية السحب بنجاح.'
        ];
        if (refCode) lines.push(`المرجع: #${refCode}`);
        return {
          title: '✅ تم تنفيذ عملية السحب بنجاح!',
          body: lines.join('\n'),
          targetTab: 'walletTab',
          requireInteraction: true
        };
      }
      case 'withdrawal_rejected': {
        const lines = [
          `المبلغ: ${amount}`,
          'السبب: ' + (reason ? reason : 'تم رفض الطلب من المراجعة الإدارية.'),
          'يرجى مراجعة تفاصيل العملية.'
        ];
        if (refCode) lines.unshift(`المرجع: #${refCode}`);
        return {
          title: '❌ تعذّر تنفيذ عملية السحب (مرفوض).',
          body: lines.join('\n'),
          targetTab: 'walletTab',
          requireInteraction: true
        };
      }
      case 'withdrawal_failed': {
        const lines = [
          `المبلغ: ${amount}`,
          'السبب: ' + (reason ? reason : 'حدث خطأ تقني أثناء معالجة السحب.'),
          'يرجى مراجعة تفاصيل العملية.'
        ];
        if (refCode) lines.unshift(`المرجع: #${refCode}`);
        return {
          title: '❌ تعذّر تنفيذ عملية السحب.',
          body: lines.join('\n'),
          targetTab: 'walletTab',
          requireInteraction: true
        };
      }
    }
  }

  // English / non-Arabic fallback
  switch (eventType) {
    case 'mining_completed':
      return {
        title: '⛏️ Mining Cycle Completed!',
        body: 'Your 8-hour ORXcoin mining cycle has finished.\nOpen ORXcoin to claim your rewards and start a new cycle.',
        targetTab: 'homeTab',
        requireInteraction: true
      };
    case 'referral_new':
      return {
        title: '🎉 New Referral!',
        body: 'A new user joined ORXcoin using your referral link.',
        targetTab: 'friendsTab'
      };
    case 'referral_unverified':
      return {
        title: '👤 Referral Verification Pending',
        body: 'Your new referral has not verified their account yet.\nTrack referral status in the Friends section.',
        targetTab: 'friendsTab'
      };
    case 'referral_verified':
      return {
        title: '✅ Referral Verified!',
        body: 'Your invited user completed account verification on ORXcoin.',
        targetTab: 'friendsTab'
      };
    case 'withdrawal_pending':
      return {
        title: '📤 Withdrawal Request Received!',
        body: `Amount: ${amount}\nStatus: Pending review.${refCode ? `\nRef: #${refCode}` : ''}\nWe will notify you when your request is updated.`,
        targetTab: 'walletTab'
      };
    case 'withdrawal_completed':
      return {
        title: '✅ Withdrawal Completed Successfully!',
        body: `Amount: ${amount}${refCode ? `\nRef: #${refCode}` : ''}\nYour withdrawal has been confirmed.`,
        targetTab: 'walletTab',
        requireInteraction: true
      };
    case 'withdrawal_rejected':
      return {
        title: '❌ Withdrawal Request Rejected',
        body: `Amount: ${amount}${refCode ? `\nRef: #${refCode}` : ''}\nReason: ${reason || 'Administrative review rejection.'}\nPlease review the transaction details.`,
        targetTab: 'walletTab',
        requireInteraction: true
      };
    case 'withdrawal_failed':
      return {
        title: '❌ Withdrawal Execution Failed',
        body: `Amount: ${amount}${refCode ? `\nRef: #${refCode}` : ''}\nReason: ${reason || 'Technical processing error.'}\nPlease review the transaction details.`,
        targetTab: 'walletTab',
        requireInteraction: true
      };
    default:
      return {
        title: 'ORXcoin ($ORX)',
        body: 'Account activity update.',
        targetTab: 'homeTab'
      };
  }
}

async function deliverDualChannelNotification(
  supabase: ReturnType<typeof createClient>,
  params: {
    eventKey: string;
    eventType: string;
    tgId: number;
    payload: Record<string, unknown>;
    botToken: string;
    vapidPublicKey: string;
    vapidPrivateKey: string;
    vapidSubject: string;
    miniAppUrl: string;
  }
) {
  const { eventKey, eventType, tgId, payload, botToken, vapidPublicKey, vapidPrivateKey, vapidSubject, miniAppUrl } = params;

  const { data: userRow } = await supabase
    .from('users')
    .select('tg_id, lang, push_enabled, tg_notify_enabled')
    .eq('tg_id', tgId)
    .maybeSingle();

  const userLang = (userRow && userRow.lang) || 'ar';
  const pushAllowed = userRow ? userRow.push_enabled !== false : true;
  const tgAllowed = userRow ? userRow.tg_notify_enabled !== false : true;

  const msg = renderNotificationContent(eventType, userLang, payload);
  const fullText = `${msg.title}\n${msg.body}`;

  let tgSent = false;
  let pushSentCount = 0;

  // Channel 1: Telegram Bot API (completely isolated from Web Push)
  if (tgAllowed && botToken) {
    try {
      const tgUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const tgRes = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgId,
          text: fullText,
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [[{
              text: userLang === 'ar' ? 'فتح ORXcoin' : 'Open ORXcoin',
              web_app: { url: `${miniAppUrl}/?tab=${msg.targetTab}` }
            }]]
          }
        })
      });
      const tgJson = await tgRes.json().catch(() => ({}));
      tgSent = Boolean(tgRes.ok && tgJson && tgJson.ok);

      await supabase.from('notification_logs').insert({
        event_key: eventKey,
        event_type: eventType,
        tg_id: tgId,
        channel: 'telegram',
        success: tgSent,
        http_status: tgRes.status,
        error_message: tgSent ? null : String(tgJson?.description || `HTTP ${tgRes.status}`).slice(0, 300)
      });
    } catch (err) {
      await supabase.from('notification_logs').insert({
        event_key: eventKey,
        event_type: eventType,
        tg_id: tgId,
        channel: 'telegram',
        success: false,
        http_status: 0,
        error_message: String(err).slice(0, 300)
      });
    }
  }

  // Channel 2: Web Push VAPID (runs independently even if Telegram failed/blocked)
  if (pushAllowed && vapidPublicKey && vapidPrivateKey) {
    try {
      webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
      const { data: subs } = await supabase
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth')
        .eq('tg_id', tgId)
        .eq('is_active', true);

      const activeSubs = Array.isArray(subs) ? subs : [];
      const pushPayload = JSON.stringify({
        title: msg.title,
        body: msg.body,
        targetTab: msg.targetTab,
        url: `/?tab=${msg.targetTab}`,
        eventKey: eventKey,
        eventType: eventType,
        requireInteraction: Boolean(msg.requireInteraction),
        dir: userLang === 'ar' || userLang === 'fa' ? 'rtl' : 'ltr',
        lang: userLang
      });

      for (const sub of activeSubs) {
        try {
          const pushRes = await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth }
            },
            pushPayload,
            { TTL: 86400 }
          );
          pushSentCount++;
          await supabase.from('notification_logs').insert({
            event_key: eventKey,
            event_type: eventType,
            tg_id: tgId,
            channel: 'web_push',
            endpoint: sub.endpoint.slice(0, 180),
            success: true,
            http_status: pushRes.statusCode || 201,
            error_message: null
          });
        } catch (pushErr: unknown) {
          const statusCode = Number((pushErr as { statusCode?: number })?.statusCode || 0);
          const errMsg = String((pushErr as { message?: string })?.message || pushErr).slice(0, 300);
          if (statusCode === 404 || statusCode === 410) {
            await supabase
              .from('push_subscriptions')
              .update({ is_active: false, last_error: `Expired HTTP ${statusCode}`, updated_at: new Date().toISOString() })
              .eq('id', sub.id);
          } else {
            await supabase
              .from('push_subscriptions')
              .update({ last_error: errMsg, updated_at: new Date().toISOString() })
              .eq('id', sub.id);
          }
          await supabase.from('notification_logs').insert({
            event_key: eventKey,
            event_type: eventType,
            tg_id: tgId,
            channel: 'web_push',
            endpoint: sub.endpoint.slice(0, 180),
            success: false,
            http_status: statusCode,
            error_message: errMsg
          });
        }
      }
    } catch (err) {
      await supabase.from('notification_logs').insert({
        event_key: eventKey,
        event_type: eventType,
        tg_id: tgId,
        channel: 'web_push',
        success: false,
        http_status: 0,
        error_message: String(err).slice(0, 300)
      });
    }
  }

  await supabase
    .from('notification_events')
    .update({
      status: (tgSent || pushSentCount > 0) ? 'DELIVERED' : 'FAILED',
      tg_sent: tgSent,
      push_sent_count: pushSentCount,
      processed_at: new Date().toISOString()
    })
    .eq('event_key', eventKey);

  return { tgSent, pushSentCount };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN') || '';
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') || '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') || '';
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:support@orxcoin.app';
    const internalSecret = Deno.env.get('INTERNAL_CRON_SECRET') || '';
    const miniAppUrl = (Deno.env.get('MINI_APP_URL') || 'https://orxcoin-app.vercel.app').replace(/\/+$/, '');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ ok: false, error: 'Missing Supabase server credentials' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const action = String(body.action || body.source || '');

    const hdrInternal = req.headers.get('x-orx-internal-secret') || '';
    const authHeader = req.headers.get('authorization') || '';
    const isInternalCall =
      (internalSecret && hdrInternal && timingSafeEqual(hdrInternal, internalSecret)) ||
      (authHeader && timingSafeEqual(authHeader, `Bearer ${serviceRoleKey}`));

    // -------------------------------------------------------------------------
    // Internal / Cron Server-Only Actions
    // -------------------------------------------------------------------------
    if (action === 'process_db_event') {
      if (!isInternalCall) return jsonResponse({ ok: false, error: 'Unauthorized internal call' }, 401);
      const eventKey = String(body.event_key || '');
      if (!eventKey) return jsonResponse({ ok: false, error: 'Missing event_key' }, 400);

      const { data: ev } = await supabase
        .from('notification_events')
        .select('*')
        .eq('event_key', eventKey)
        .maybeSingle();

      if (!ev || ev.processed_at) {
        return jsonResponse({ ok: true, deduped: true });
      }

      const result = await deliverDualChannelNotification(supabase, {
        eventKey: ev.event_key,
        eventType: ev.event_type,
        tgId: Number(ev.tg_id),
        payload: (ev.payload as Record<string, unknown>) || {},
        botToken,
        vapidPublicKey,
        vapidPrivateKey,
        vapidSubject,
        miniAppUrl
      });

      return jsonResponse({ ok: true, ...result });
    }

    if (action === 'cron_check_mining_completed') {
      if (!isInternalCall) return jsonResponse({ ok: false, error: 'Unauthorized cron call' }, 401);
      const nowMs = Date.now();
      const { data: dueUsers } = await supabase
        .from('users')
        .select('tg_id, mining_end')
        .gt('mining_end', 0)
        .lte('mining_end', nowMs)
        .eq('notified', false)
        .limit(100);

      let processed = 0;
      for (const u of dueUsers || []) {
        const eventKey = `mining_done:${u.tg_id}:${u.mining_end}`;
        const { data: claimed } = await supabase
          .from('users')
          .update({ notified: true })
          .eq('tg_id', u.tg_id)
          .eq('mining_end', u.mining_end)
          .eq('notified', false)
          .select('tg_id')
          .maybeSingle();

        if (!claimed) continue;

        const { error: evErr } = await supabase
          .from('notification_events')
          .insert({
            event_key: eventKey,
            event_type: 'mining_completed',
            tg_id: Number(u.tg_id),
            payload: { mining_end: u.mining_end }
          });

        if (!evErr) {
          await deliverDualChannelNotification(supabase, {
            eventKey,
            eventType: 'mining_completed',
            tgId: Number(u.tg_id),
            payload: { mining_end: u.mining_end },
            botToken,
            vapidPublicKey,
            vapidPrivateKey,
            vapidSubject,
            miniAppUrl
          });
          processed++;
        }
      }

      return jsonResponse({ ok: true, processed });
    }

    // -------------------------------------------------------------------------
    // Client-Authenticated Actions (verified strictly via Telegram initData HMAC)
    // -------------------------------------------------------------------------
    const initData = String(body.initData || '');
    const auth = await verifyTelegramInitData(initData, botToken);
    if (!auth.valid || !auth.tgId) {
      return jsonResponse({ ok: false, error: 'Invalid Telegram initData signature' }, 401);
    }
    const tgId = auth.tgId;

    if (action === 'get_push_config') {
      const { data: u } = await supabase
        .from('users')
        .select('push_enabled, tg_notify_enabled')
        .eq('tg_id', tgId)
        .maybeSingle();

      return jsonResponse({
        ok: true,
        vapidPublicKey,
        pushEnabled: u ? u.push_enabled !== false : true,
        tgNotifyEnabled: u ? u.tg_notify_enabled !== false : true
      });
    }

    if (action === 'register_push_subscription') {
      const endpoint = String(body.endpoint || '').trim();
      const p256dh = String(body.p256dh || '').trim();
      const authKey = String(body.auth || '').trim();
      if (!endpoint || !p256dh || !authKey) {
        return jsonResponse({ ok: false, error: 'Invalid push subscription payload' }, 400);
      }

      await supabase.from('push_subscriptions').upsert({
        tg_id: tgId,
        endpoint,
        p256dh,
        auth: authKey,
        user_agent: String(body.user_agent || '').slice(0, 240),
        platform: String(body.platform || '').slice(0, 60),
        is_active: true,
        last_error: null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'endpoint' });

      await supabase
        .from('users')
        .update({ push_enabled: true, notifications_updated_at: new Date().toISOString() })
        .eq('tg_id', tgId);

      return jsonResponse({ ok: true });
    }

    if (action === 'deactivate_push_subscription') {
      const endpoint = String(body.endpoint || '').trim();
      let q = supabase.from('push_subscriptions').update({ is_active: false, updated_at: new Date().toISOString() }).eq('tg_id', tgId);
      if (endpoint) q = q.eq('endpoint', endpoint);
      await q;
      return jsonResponse({ ok: true });
    }

    if (action === 'update_notification_prefs') {
      const updates: Record<string, unknown> = { notifications_updated_at: new Date().toISOString() };
      if (typeof body.push_enabled === 'boolean') updates.push_enabled = body.push_enabled;
      if (typeof body.tg_notify_enabled === 'boolean') updates.tg_notify_enabled = body.tg_notify_enabled;
      await supabase.from('users').update(updates).eq('tg_id', tgId);
      return jsonResponse({ ok: true });
    }

    if (action === 'notify_mining_completed' || action === 'client_mining_completed') {
      const nowMs = Date.now();
      const { data: u } = await supabase
        .from('users')
        .select('tg_id, mining_end, notified')
        .eq('tg_id', tgId)
        .maybeSingle();

      if (!u || !u.mining_end || Number(u.mining_end) > nowMs) {
        return jsonResponse({ ok: true, too_early: true });
      }
      if (u.notified === true) {
        return jsonResponse({ ok: true, deduped: true });
      }

      const eventKey = `mining_done:${tgId}:${u.mining_end}`;
      const { data: claimed } = await supabase
        .from('users')
        .update({ notified: true })
        .eq('tg_id', tgId)
        .eq('mining_end', u.mining_end)
        .eq('notified', false)
        .select('tg_id')
        .maybeSingle();

      if (!claimed) {
        return jsonResponse({ ok: true, deduped: true });
      }

      const { error: evErr } = await supabase
        .from('notification_events')
        .insert({
          event_key: eventKey,
          event_type: 'mining_completed',
          tg_id: tgId,
          payload: { mining_end: u.mining_end }
        });

      if (evErr) {
        return jsonResponse({ ok: true, deduped: true });
      }

      const result = await deliverDualChannelNotification(supabase, {
        eventKey,
        eventType: 'mining_completed',
        tgId,
        payload: { mining_end: u.mining_end },
        botToken,
        vapidPublicKey,
        vapidPrivateKey,
        vapidSubject,
        miniAppUrl
      });

      return jsonResponse({ ok: true, ...result });
    }

    if (action === 'get_hodl_state') {
      const nowMs = Date.now();
      const cutoffIso = new Date(nowMs - HODL_COOLDOWN_MS).toISOString();
      const tierIds = Object.keys(ORX_HODL_TIERS);
      const cooldowns: Record<string, number> = {};

      const [{ data: cdRows }, { data: logRows }] = await Promise.all([
        supabase
          .from('hodl_claim_cooldowns')
          .select('tier_id, last_claimed_at')
          .eq('tg_id', tgId)
          .gt('last_claimed_at', cutoffIso),
        supabase
          .from('user_logs')
          .select('action_type, created_at')
          .eq('tg_id', tgId)
          .in('action_type', tierIds)
          .gt('created_at', cutoffIso)
          .order('created_at', { ascending: false })
          .limit(25)
      ]);

      for (const row of cdRows || []) {
        const tid = String(row.tier_id || '');
        const ts = row.last_claimed_at ? new Date(String(row.last_claimed_at)).getTime() : 0;
        if (ORX_HODL_TIERS[tid] && Number.isFinite(ts) && ts > nowMs - HODL_COOLDOWN_MS) {
          cooldowns[tid] = Math.max(cooldowns[tid] || 0, ts);
        }
      }

      for (const row of logRows || []) {
        const tid = String(row.action_type || '');
        const ts = row.created_at ? new Date(String(row.created_at)).getTime() : 0;
        if (ORX_HODL_TIERS[tid] && Number.isFinite(ts) && ts > nowMs - HODL_COOLDOWN_MS) {
          cooldowns[tid] = Math.max(cooldowns[tid] || 0, ts);
        }
      }

      return jsonResponse({
        ok: true,
        cooldowns,
        server_now_ms: nowMs
      });
    }

    if (action === 'claim_hodl_task') {
      const tierId = String(body.tier_id || '').trim();
      const tier = ORX_HODL_TIERS[tierId];
      if (!tier) {
        return jsonResponse({ ok: false, code: 'INVALID_TIER', error: 'Unsupported HODL tier' }, 400);
      }

      const { data: u } = await supabase
        .from('users')
        .select('tg_id, wallet_address')
        .eq('tg_id', tgId)
        .maybeSingle();

      const walletAddr = String((u && u.wallet_address) || '').trim();
      if (walletAddr.length <= 20) {
        return jsonResponse({
          ok: false,
          code: 'WALLET_NOT_CONNECTED',
          error: 'Connected TON wallet required'
        }, 400);
      }

      const jettonMaster = Deno.env.get('ORX_JETTON_MASTER') || '';
      const tonCheck = await fetchOnChainOrxBalance(walletAddr, jettonMaster);
      if (!tonCheck.ok) {
        return jsonResponse({
          ok: false,
          code: 'TON_VERIFICATION_UNAVAILABLE',
          error: 'Unable to verify TON wallet balance right now'
        }, 503);
      }

      if (tonCheck.balance < tier.req) {
        return jsonResponse({
          ok: false,
          code: 'INSUFFICIENT_HODL_BALANCE',
          required_orx: tier.req,
          onchain_balance: tonCheck.balance,
          error: 'Insufficient on-chain $ORX balance'
        }, 422);
      }

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('claim_orx_hodl_task', {
        p_tg_id: tgId,
        p_tier_id: tier.id,
        p_wallet_address: walletAddr,
        p_verified_orx_balance: tonCheck.balance
      });

      if (rpcErr || !rpcRes || typeof rpcRes !== 'object') {
        return jsonResponse({
          ok: false,
          code: 'CLAIM_RPC_ERROR',
          error: rpcErr ? rpcErr.message : 'Failed to process HODL claim'
        }, 500);
      }

      const resObj = rpcRes as Record<string, unknown>;
      if (!resObj.ok) {
        const code = String(resObj.code || 'CLAIM_REJECTED');
        const lastClaimedMs = resObj.last_claimed_at ? new Date(String(resObj.last_claimed_at)).getTime() : 0;
        const statusCode = code === 'HODL_COOLDOWN_ACTIVE' ? 409 : 422;
        return jsonResponse({
          ok: false,
          code,
          tier_id: tier.id,
          onchain_balance: tonCheck.balance,
          last_claimed_at_ms: Number.isFinite(lastClaimedMs) ? lastClaimedMs : 0,
          error: String(resObj.error || code)
        }, statusCode);
      }

      const claimedAtMs = resObj.claimed_at ? new Date(String(resObj.claimed_at)).getTime() : Date.now();
      return jsonResponse({
        ok: true,
        tier_id: tier.id,
        required_orx: tier.req,
        reward_orx: tier.reward,
        new_balance: Number(resObj.new_balance || 0),
        onchain_balance: tonCheck.balance,
        claimed_at_ms: Number.isFinite(claimedAtMs) ? claimedAtMs : Date.now()
      });
    }

    return jsonResponse({ ok: false, error: 'Unsupported action' }, 400);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 500);
  }
});
