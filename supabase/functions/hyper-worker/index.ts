// =============================================================================
// ORXcoin ($ORX) — Supabase Edge Function: hyper-worker (Server Authority)
// Strict Telegram initData HMAC Verification + Atomic RPC Dispatch
// TON Mainnet TX & Pre-Launch HODL Gate + Math CAPTCHA + SKIP LOCKED Queue
// =============================================================================

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-orx-internal-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};

const ORX_TREASURY_FRIENDLY = 'UQDGx8p6nR-EKpJrtOBTGRc7dYI81J2EQSMvncbYLsSuDHDx';
const ORX_TREASURY_RAW = '0:c6c7ca7a9d1f842a926bb4e05319173b75823cd49d8441232f9dc6d82ec4ae0c';
const ORX_VERIFY_FEE_NANO = 50_000_000n;
const ORX_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const ORX_BASE_HOURLY_RATE = 0.0100;
const HODL_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const ADSGRAM_BLOCK_ID = '64453';
const ALLOWED_LANGS = new Set(['en', 'ar', 'fa', 'ru', 'tr', 'fr', 'es', 'de', 'hi', 'zh', 'pt']);

const ORX_HODL_TIERS: Record<string, { id: string; req: number; reward: number }> = {
  hodl_10: { id: 'hodl_10', req: 10, reward: 0.035 },
  hodl_25: { id: 'hodl_25', req: 25, reward: 0.088 },
  hodl_50: { id: 'hodl_50', req: 50, reward: 0.175 },
  hodl_100: { id: 'hodl_100', req: 100, reward: 0.350 },
  hodl_250: { id: 'hodl_250', req: 250, reward: 0.875 }
};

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

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function hmacSha256Raw(keyBytes: Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const dataBytes = new TextEncoder().encode(data);
  return await crypto.subtle.sign('HMAC', cryptoKey, toArrayBuffer(dataBytes));
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(bytes));
  return bytesToHex(digest);
}

function bytesToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface VerifiedTelegramAuth {
  valid: boolean;
  tgId: number | null;
  username: string;
  nickname: string;
  avatarUrl: string;
  startParam: string;
  langCode: string;
}

async function verifyTelegramInitData(initData: string, botToken: string): Promise<VerifiedTelegramAuth> {
  const empty: VerifiedTelegramAuth = {
    valid: false,
    tgId: null,
    username: '',
    nickname: '',
    avatarUrl: '',
    startParam: '',
    langCode: 'en'
  };
  try {
    if (!initData || !botToken) return empty;
    const params = new URLSearchParams(initData);
    const receivedHash = params.get('hash') || '';
    if (!/^[a-f0-9]{64}$/i.test(receivedHash)) return empty;

    const authDate = Number(params.get('auth_date') || 0);
    const nowSec = Math.floor(Date.now() / 1000);
    // Reject missing auth_date, future timestamps beyond 300s clock skew, or sessions older than 24h
    if (!Number.isFinite(authDate) || authDate <= 0 || authDate > nowSec + 300 || (nowSec - authDate) > 86400) {
      return empty;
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
      return empty;
    }

    const userRaw = params.get('user');
    if (!userRaw) return empty;
    const userObj = JSON.parse(userRaw) as Record<string, unknown>;
    const tgId = Number(userObj && userObj.id);
    if (!Number.isFinite(tgId) || tgId <= 0) return empty;

    const first = String(userObj.first_name || '').trim();
    const last = String(userObj.last_name || '').trim();
    const nick = [first, last].filter(Boolean).join(' ').slice(0, 24) || `Miner #${tgId}`;

    return {
      valid: true,
      tgId,
      username: String(userObj.username || '').trim().slice(0, 64),
      nickname: nick,
      avatarUrl: String(userObj.photo_url || '').trim(),
      startParam: String(params.get('start_param') || '').trim(),
      langCode: String(userObj.language_code || 'en').slice(0, 2).toLowerCase()
    };
  } catch {
    return empty;
  }
}

function normalizeTonAddr(addr: string): string {
  return String(addr || '').trim().toLowerCase();
}

function isTreasuryAddress(addr: string): boolean {
  const norm = normalizeTonAddr(addr);
  return norm === normalizeTonAddr(ORX_TREASURY_FRIENDLY) || norm === normalizeTonAddr(ORX_TREASURY_RAW);
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 180000) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (/^data:image\/svg\+xml;utf8,/i.test(trimmed) && !/<script|on\w+=/i.test(trimmed)) return true;
  if (/^(logo\.png\.jpg|[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp))(\?v=[0-9.]+)?$/i.test(trimmed)) return true;
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) return true;
  return false;
}

// -----------------------------------------------------------------------------
// TON Mainnet On-Chain Balance & Sovereign TX Verifiers (TonAPI + Toncenter)
// -----------------------------------------------------------------------------
async function fetchOnChainOrxBalance(
  walletAddress: string,
  jettonMaster: string,
  tonApiKey: string,
  toncenterKey: string
): Promise<{ ok: boolean; balance: number; contractPending: boolean }> {
  const targetMaster = String(jettonMaster || '').trim();
  // STRICT PRE-LAUNCH CONTRACT GATE: Never credit or match symbol if ORX_JETTON_MASTER is unset
  if (!targetMaster) {
    return { ok: true, balance: 0, contractPending: true };
  }

  const cleanAddr = String(walletAddress || '').trim();
  if (!/^[A-Za-z0-9_:-]{20,128}$/.test(cleanAddr)) {
    return { ok: false, balance: 0, contractPending: false };
  }

  // Primary: TonAPI v2 specific jetton balance lookup (verifies Jetton Master + exact decimals)
  const controller1 = new AbortController();
  const timer1 = setTimeout(() => controller1.abort(), 7000);
  try {
    const apiUrl = `https://tonapi.io/v2/accounts/${encodeURIComponent(cleanAddr)}/jettons/${encodeURIComponent(targetMaster)}`;
    const headers: Record<string, string> = {};
    if (tonApiKey) headers['Authorization'] = `Bearer ${tonApiKey}`;
    const resp = await fetch(apiUrl, { signal: controller1.signal, headers });
    if (resp.status === 404) {
      return { ok: true, balance: 0, contractPending: false };
    }
    if (resp.ok) {
      const data = await resp.json().catch(() => null) as {
        balance?: string;
        jetton?: { address?: string; decimals?: number };
      } | null;
      if (data && data.balance !== undefined) {
        const decimalsRaw = Number(data.jetton?.decimals);
        const decimals = Number.isFinite(decimalsRaw) && decimalsRaw >= 0 && decimalsRaw <= 18 ? decimalsRaw : 9;
        const rawBal = Number(data.balance || 0);
        const parsed = Number.isFinite(rawBal) && rawBal >= 0 ? rawBal / Math.pow(10, decimals) : 0;
        return { ok: true, balance: Number.isFinite(parsed) ? parsed : 0, contractPending: false };
      }
    }
  } catch {
    // Fall through to Toncenter fallback
  } finally {
    clearTimeout(timer1);
  }

  // Fallback: Toncenter Mainnet v3 API
  const controller2 = new AbortController();
  const timer2 = setTimeout(() => controller2.abort(), 7000);
  try {
    const tcUrl = `https://toncenter.com/api/v3/jetton/wallets?owner_address=${encodeURIComponent(cleanAddr)}&jetton_address=${encodeURIComponent(targetMaster)}&limit=5`;
    const headers: Record<string, string> = {};
    if (toncenterKey) headers['X-API-Key'] = toncenterKey;
    const resp = await fetch(tcUrl, { signal: controller2.signal, headers });
    if (!resp.ok) {
      return { ok: false, balance: 0, contractPending: false };
    }
    const data = await resp.json().catch(() => null) as {
      jetton_wallets?: Array<{ balance?: string }>;
      address_book?: Record<string, unknown>;
    } | null;
    const wallets = Array.isArray(data?.jetton_wallets) ? data.jetton_wallets : [];
    if (wallets.length === 0) {
      return { ok: true, balance: 0, contractPending: false };
    }
    const rawBal = Number(wallets[0]?.balance || 0);
    // Fetch Jetton Master decimals from Toncenter v3 masters endpoint
    let decimals = 9;
    try {
      const mResp = await fetch(`https://toncenter.com/api/v3/jetton/masters?address=${encodeURIComponent(targetMaster)}`, { headers });
      if (mResp.ok) {
        const mJson = await mResp.json().catch(() => null) as { jetton_masters?: Array<{ jetton_content?: { decimals?: number | string } }> } | null;
        const dVal = Number(mJson?.jetton_masters?.[0]?.jetton_content?.decimals);
        if (Number.isFinite(dVal) && dVal >= 0 && dVal <= 18) decimals = dVal;
      }
    } catch {
      decimals = 9;
    }
    const parsed = Number.isFinite(rawBal) && rawBal >= 0 ? rawBal / Math.pow(10, decimals) : 0;
    return { ok: true, balance: Number.isFinite(parsed) ? parsed : 0, contractPending: false };
  } catch {
    return { ok: false, balance: 0, contractPending: false };
  } finally {
    clearTimeout(timer2);
  }
}

async function verifySovereignTonTransaction(params: {
  txHashHint: string;
  senderWallet: string;
  tonApiKey: string;
  toncenterKey: string;
}): Promise<{ verified: boolean; txHash: string; amountNano: bigint; reason?: string }> {
  const { txHashHint, senderWallet, tonApiKey, toncenterKey } = params;
  const cleanHint = String(txHashHint || '').trim();
  const cleanSender = String(senderWallet || '').trim();

  // Primary: TonAPI v2 transaction check by hash, or scan treasury recent inbound transactions
  try {
    const headers: Record<string, string> = {};
    if (tonApiKey) headers['Authorization'] = `Bearer ${tonApiKey}`;

    const inspectTonApiTx = (tx: Record<string, unknown>): { verified: boolean; txHash: string; amountNano: bigint } | null => {
      if (tx.success === false || tx.aborted === true) return null;
      const hash = String(tx.hash || '').trim();
      if (!hash) return null;

      const outMsgs = Array.isArray(tx.out_msgs) ? (tx.out_msgs as Array<Record<string, unknown>>) : [];
      for (const msg of outMsgs) {
        const destAddr = String((msg.destination as Record<string, unknown> | undefined)?.address || '');
        const valueStr = String(msg.value || '0');
        let amt = 0n;
        try { amt = BigInt(valueStr); } catch { amt = 0n; }
        if (isTreasuryAddress(destAddr) && amt >= ORX_VERIFY_FEE_NANO) {
          return { verified: true, txHash: hash, amountNano: amt };
        }
      }

      const inMsg = tx.in_msg as Record<string, unknown> | undefined;
      if (inMsg) {
        const destAddr = String((inMsg.destination as Record<string, unknown> | undefined)?.address || '');
        const valueStr = String(inMsg.value || '0');
        let amt = 0n;
        try { amt = BigInt(valueStr); } catch { amt = 0n; }
        if (isTreasuryAddress(destAddr) && amt >= ORX_VERIFY_FEE_NANO) {
          return { verified: true, txHash: hash, amountNano: amt };
        }
      }
      return null;
    };

    if (/^[A-Fa-f0-9]{64}$/.test(cleanHint)) {
      const txResp = await fetch(`https://tonapi.io/v2/blockchain/transactions/${encodeURIComponent(cleanHint)}`, { headers });
      if (txResp.ok) {
        const txJson = await txResp.json().catch(() => null) as Record<string, unknown> | null;
        if (txJson) {
          const hit = inspectTonApiTx(txJson);
          if (hit) return hit;
        }
      }
    }

    if (cleanSender.length > 20) {
      const accResp = await fetch(`https://tonapi.io/v2/blockchain/accounts/${encodeURIComponent(cleanSender)}/transactions?limit=15`, { headers });
      if (accResp.ok) {
        const accJson = await accResp.json().catch(() => null) as { transactions?: Array<Record<string, unknown>> } | null;
        for (const tx of accJson?.transactions || []) {
          const hit = inspectTonApiTx(tx);
          if (hit) return hit;
        }
      }
    }
  } catch {
    // Fall back to Toncenter
  }

  // Fallback: Toncenter v3 transactions on connected wallet
  try {
    if (cleanSender.length > 20) {
      const headers: Record<string, string> = {};
      if (toncenterKey) headers['X-API-Key'] = toncenterKey;
      const tcResp = await fetch(
        `https://toncenter.com/api/v3/transactions?account=${encodeURIComponent(cleanSender)}&limit=15&sort=desc`,
        { headers }
      );
      if (tcResp.ok) {
        const tcJson = await tcResp.json().catch(() => null) as { transactions?: Array<Record<string, unknown>> } | null;
        for (const tx of tcJson?.transactions || []) {
          const desc = tx.description as Record<string, unknown> | undefined;
          if (desc?.aborted === true) continue;
          const hash = String(tx.hash || '').trim();
          const outMsgs = Array.isArray(tx.out_msgs) ? (tx.out_msgs as Array<Record<string, unknown>>) : [];
          for (const msg of outMsgs) {
            const dest = String(msg.destination || '');
            let amt = 0n;
            try { amt = BigInt(String(msg.value || '0')); } catch { amt = 0n; }
            if (hash && isTreasuryAddress(dest) && amt >= ORX_VERIFY_FEE_NANO) {
              return { verified: true, txHash: hash, amountNano: amt };
            }
          }
        }
      }
    }
  } catch {
    // Unavailable
  }

  return { verified: false, txHash: '', amountNano: 0n, reason: 'TX_NOT_CONFIRMED_ON_MAINNET' };
}

// -----------------------------------------------------------------------------
// Notification Formatting & Dual-Channel Delivery (Verified Telegram message_id)
// -----------------------------------------------------------------------------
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
      case 'welcome':
        return {
          title: '👑 مرحباً بك في ORXcoin ($ORX)!',
          body: 'تم تفعيل حسابك السيادي بنجاح. ابدأ دورة التعدين الأولى الآن.',
          targetTab: 'homeTab'
        };
      case 'sovereign_verified':
        return {
          title: '🛡️ تم توثيق هويتك السيادية بنجاح!',
          body: 'تم تأكيد معاملة 0.05 TON على الشبكة وفتح السحب والمكافآت السيادية.',
          targetTab: 'walletTab',
          requireInteraction: true
        };
      case 'mining_completed':
        return {
          title: '⛏️ انتهت دورة التعدين!',
          body: 'اكتملت دورة التعدين لمدة 8 ساعات.\nافتح ORXcoin لاستلام مكافآتك وبدء دورة جديدة.',
          targetTab: 'homeTab',
          requireInteraction: true
        };
      case 'referral_joined':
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
        return { title: '📤 تم استلام طلب السحب!', body: lines.slice(1).join('\n'), targetTab: 'walletTab' };
      }
      case 'withdrawal_completed': {
        const lines = [`المبلغ: ${amount}`, 'تم تأكيد عملية السحب بنجاح.'];
        if (refCode) lines.push(`المرجع: #${refCode}`);
        return { title: '✅ تم تنفيذ عملية السحب بنجاح!', body: lines.join('\n'), targetTab: 'walletTab', requireInteraction: true };
      }
      case 'withdrawal_rejected': {
        const lines = [`المبلغ: ${amount}`, 'السبب: ' + (reason || 'تم رفض الطلب من المراجعة الإدارية.'), 'يرجى مراجعة تفاصيل العملية.'];
        if (refCode) lines.unshift(`المرجع: #${refCode}`);
        return { title: '❌ تعذّر تنفيذ عملية السحب (مرفوض).', body: lines.join('\n'), targetTab: 'walletTab', requireInteraction: true };
      }
      case 'withdrawal_failed':
      case 'withdrawal_status': {
        const lines = [`المبلغ: ${amount}`, reason ? `التحديث: ${reason}` : 'تم تحديث حالة طلب السحب الخاص بك.'];
        if (refCode) lines.unshift(`المرجع: #${refCode}`);
        return { title: '🔔 تحديث حالة السحب', body: lines.join('\n'), targetTab: 'walletTab', requireInteraction: true };
      }
    }
  }

  switch (eventType) {
    case 'welcome':
      return {
        title: '👑 Welcome to ORXcoin ($ORX)!',
        body: 'Your Sovereign account is ready. Launch your first 8-hour mining cycle now.',
        targetTab: 'homeTab'
      };
    case 'sovereign_verified':
      return {
        title: '🛡️ Sovereign Identity Verified!',
        body: 'Your 0.05 TON Mainnet verification succeeded. Withdrawals & Sovereign perks are now unlocked.',
        targetTab: 'walletTab',
        requireInteraction: true
      };
    case 'mining_completed':
      return {
        title: '⛏️ Mining Cycle Completed!',
        body: 'Your 8-hour ORXcoin mining cycle has finished.\nOpen ORXcoin to claim your rewards and start a new cycle.',
        targetTab: 'homeTab',
        requireInteraction: true
      };
    case 'referral_joined':
    case 'referral_new':
      return { title: '🎉 New Referral!', body: 'A new user joined ORXcoin using your referral link.', targetTab: 'friendsTab' };
    case 'referral_unverified':
      return { title: '👤 Referral Verification Pending', body: 'Your new referral has not verified their account yet.', targetTab: 'friendsTab' };
    case 'referral_verified':
      return { title: '✅ Referral Verified!', body: 'Your invited user completed account verification on ORXcoin.', targetTab: 'friendsTab' };
    case 'withdrawal_pending':
      return {
        title: '📤 Withdrawal Request Received!',
        body: `Amount: ${amount}\nStatus: Pending review.${refCode ? `\nRef: #${refCode}` : ''}`,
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
        body: `Amount: ${amount}${refCode ? `\nRef: #${refCode}` : ''}\nReason: ${reason || 'Administrative review rejection.'}`,
        targetTab: 'walletTab',
        requireInteraction: true
      };
    case 'withdrawal_failed':
    case 'withdrawal_status':
      return {
        title: '🔔 Withdrawal Status Update',
        body: `Amount: ${amount}${refCode ? `\nRef: #${refCode}` : ''}${reason ? `\nReason: ${reason}` : ''}`,
        targetTab: 'walletTab',
        requireInteraction: true
      };
    default:
      return { title: 'ORXcoin ($ORX)', body: 'Account activity update.', targetTab: 'homeTab' };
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
  let tgMessageId: number | null = null;
  let pushSentCount = 0;
  let lastError = '';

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
      const tgJson = await tgRes.json().catch(() => ({})) as { ok?: boolean; description?: string; result?: { message_id?: number } };
      const msgId = Number(tgJson?.result?.message_id || 0);
      tgSent = Boolean(tgRes.ok && tgJson && tgJson.ok === true && Number.isFinite(msgId) && msgId > 0);
      if (tgSent) tgMessageId = msgId;
      else lastError = String(tgJson?.description || `Telegram HTTP ${tgRes.status}`).slice(0, 300);

      await supabase.from('notification_logs').insert({
        event_key: eventKey,
        event_type: eventType,
        tg_id: tgId,
        channel: 'telegram',
        success: tgSent,
        http_status: tgRes.status,
        error_message: tgSent ? null : lastError
      });
    } catch (err) {
      lastError = String(err).slice(0, 300);
      await supabase.from('notification_logs').insert({
        event_key: eventKey,
        event_type: eventType,
        tg_id: tgId,
        channel: 'telegram',
        success: false,
        http_status: 0,
        error_message: lastError
      });
    }
  }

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
        eventKey,
        eventType,
        requireInteraction: Boolean(msg.requireInteraction),
        dir: userLang === 'ar' || userLang === 'fa' ? 'rtl' : 'ltr',
        lang: userLang
      });

      for (const sub of activeSubs) {
        try {
          const pushRes = await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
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
      lastError = lastError || String(err).slice(0, 300);
    }
  }

  await supabase.rpc('complete_orx_notification_delivery', {
    p_event_key: eventKey,
    p_tg_sent: tgSent,
    p_push_sent_count: pushSentCount,
    p_telegram_message_id: tgMessageId,
    p_error: lastError || null
  });

  // Mark user mining_completed notified ONLY after verified delivery
  if (eventType === 'mining_completed' && (tgSent || pushSentCount > 0)) {
    const miningEndVal = Number(payload.mining_end || 0);
    if (miningEndVal > 0) {
      await supabase
        .from('users')
        .update({ notified: true })
        .eq('tg_id', tgId)
        .eq('mining_end', miningEndVal);
    }
  }

  return { tgSent, tgMessageId, pushSentCount };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN') || '';
    const captchaSecret = Deno.env.get('ORX_CAPTCHA_SECRET') || serviceRoleKey;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') || '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') || '';
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:support@orxcoin.app';
    const internalSecret = Deno.env.get('INTERNAL_CRON_SECRET') || '';
    const tgWebhookSecret = Deno.env.get('TELEGRAM_WEBHOOK_SECRET') || '';
    const adsgramS2sSecret = Deno.env.get('ADSGRAM_S2S_SECRET') || '';
    const requireAdsgramS2s = Deno.env.get('REQUIRE_ADSGRAM_S2S') === 'true' && Boolean(adsgramS2sSecret);
    const tonApiKey = Deno.env.get('TONAPI_KEY') || '';
    const toncenterKey = Deno.env.get('TONCENTER_API_KEY') || '';
    const jettonMaster = (Deno.env.get('ORX_JETTON_MASTER') || '').trim();
    const miniAppUrl = (Deno.env.get('MINI_APP_URL') || 'https://orxcoin-app.vercel.app').replace(/\/+$/, '');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ ok: false, error: 'Missing Supabase server credentials' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // -------------------------------------------------------------------------
    // Optional AdsGram Server-to-Server (S2S) Callback Endpoint (GET / POST)
    // -------------------------------------------------------------------------
    const urlObj = new URL(req.url);
    if (req.method === 'GET' && urlObj.searchParams.get('action') === 'adsgram_s2s') {
      const ticketId = String(urlObj.searchParams.get('ticket_id') || '').trim();
      const s2sToken = String(urlObj.searchParams.get('secret') || '').trim();
      if (!adsgramS2sSecret || !s2sToken || !timingSafeEqual(s2sToken, adsgramS2sSecret)) {
        return jsonResponse({ ok: false, error: 'Unauthorized AdsGram S2S callback' }, 401);
      }
      if (!ticketId) return jsonResponse({ ok: false, error: 'Missing ticket_id' }, 400);
      await supabase.from('orx_ad_tickets').update({ s2s_confirmed: true }).eq('ticket_id', ticketId);
      return jsonResponse({ ok: true, s2s_confirmed: true });
    }

    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const action = String(body.action || body.source || '');

    if (action === 'adsgram_s2s') {
      const ticketId = String(body.ticket_id || '').trim();
      const s2sToken = String(body.secret || req.headers.get('x-adsgram-secret') || '').trim();
      if (!adsgramS2sSecret || !s2sToken || !timingSafeEqual(s2sToken, adsgramS2sSecret)) {
        return jsonResponse({ ok: false, error: 'Unauthorized AdsGram S2S callback' }, 401);
      }
      if (!ticketId) return jsonResponse({ ok: false, error: 'Missing ticket_id' }, 400);
      await supabase.from('orx_ad_tickets').update({ s2s_confirmed: true }).eq('ticket_id', ticketId);
      return jsonResponse({ ok: true, s2s_confirmed: true });
    }

    const hdrInternal = req.headers.get('x-orx-internal-secret') || '';
    const authHeader = req.headers.get('authorization') || '';
    const isInternalCall =
      (internalSecret && hdrInternal && timingSafeEqual(hdrInternal, internalSecret)) ||
      (authHeader && timingSafeEqual(authHeader, `Bearer ${serviceRoleKey}`));

    // -------------------------------------------------------------------------
    // Internal / Cron Queue Workers (FOR UPDATE SKIP LOCKED)
    // -------------------------------------------------------------------------
    if (action === 'process_db_event' || action === 'process_notification_queue') {
      if (!isInternalCall) return jsonResponse({ ok: false, error: 'Unauthorized internal call' }, 401);
      const eventKeyFilter = action === 'process_db_event' ? String(body.event_key || '') || null : null;
      const { data: batch } = await supabase.rpc('claim_orx_notification_batch', {
        p_limit: 25,
        p_event_key: eventKeyFilter
      });

      let delivered = 0;
      for (const ev of (Array.isArray(batch) ? batch : [])) {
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
        if (result.tgSent || result.pushSentCount > 0) delivered++;
      }
      return jsonResponse({ ok: true, processed: Array.isArray(batch) ? batch.length : 0, delivered });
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

      for (const u of dueUsers || []) {
        const eventKey = `mining_done:${u.tg_id}:${u.mining_end}`;
        await supabase.from('notification_events').upsert({
          event_key: eventKey,
          event_type: 'mining_completed',
          tg_id: Number(u.tg_id),
          status: 'pending',
          payload: { mining_end: u.mining_end }
        }, { onConflict: 'event_key', ignoreDuplicates: true });
      }

      const { data: batch } = await supabase.rpc('claim_orx_notification_batch', {
        p_limit: 50,
        p_event_key: null
      });

      let processed = 0;
      for (const ev of (Array.isArray(batch) ? batch : [])) {
        const res = await deliverDualChannelNotification(supabase, {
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
        if (res.tgSent || res.pushSentCount > 0) processed++;
      }

      return jsonResponse({ ok: true, processed });
    }

    // -------------------------------------------------------------------------
    // Internal Setup: Register Telegram Bot Webhook & WebApp Menu Button
    // -------------------------------------------------------------------------
    if (action === 'setup_telegram_webhook') {
      if (!isInternalCall) return jsonResponse({ ok: false, error: 'Unauthorized setup call' }, 401);
      if (!botToken) {
        return jsonResponse({
          ok: false,
          code: 'MISSING_BOT_TOKEN',
          error: 'TELEGRAM_BOT_TOKEN is missing in Supabase Edge Function secrets'
        }, 412);
      }

      const webhookUrl = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/hyper-worker`;
      const hookPayload: Record<string, unknown> = {
        url: webhookUrl,
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: false
      };
      if (tgWebhookSecret) hookPayload.secret_token = tgWebhookSecret;

      const [hookResp, menuResp, meResp] = await Promise.all([
        fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hookPayload)
        }),
        fetch(`https://api.telegram.org/bot${botToken}/setChatMenuButton`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            menu_button: {
              type: 'web_app',
              text: 'ORXcoin',
              web_app: { url: miniAppUrl }
            }
          })
        }),
        fetch(`https://api.telegram.org/bot${botToken}/getMe`)
      ]);

      const hookJson = await hookResp.json().catch(() => ({})) as Record<string, unknown>;
      const menuJson = await menuResp.json().catch(() => ({})) as Record<string, unknown>;
      const meJson = await meResp.json().catch(() => ({})) as { ok?: boolean; result?: { username?: string } };

      return jsonResponse({
        ok: Boolean(hookJson.ok),
        bot_username: String(meJson?.result?.username || ''),
        webhook_url: webhookUrl,
        webhook_set: Boolean(hookJson.ok),
        menu_set: Boolean(menuJson.ok),
        telegram_error: String(hookJson.description || '')
      }, hookJson.ok ? 200 : 502);
    }

    // -------------------------------------------------------------------------
    // Telegram Bot API Webhook Updates (/start, /mine, /app, /help, callback_query)
    // -------------------------------------------------------------------------
    if (!action && typeof body.update_id === 'number' && (body.message || body.callback_query || body.edited_message)) {
      if (tgWebhookSecret) {
        const hdrSecret = req.headers.get('x-telegram-bot-api-secret-token') || '';
        if (!hdrSecret || !timingSafeEqual(hdrSecret, tgWebhookSecret)) {
          return jsonResponse({ ok: false, error: 'Unauthorized Telegram webhook signature' }, 401);
        }
      }
      if (!botToken) {
        return jsonResponse({ ok: false, error: 'Missing TELEGRAM_BOT_TOKEN' }, 500);
      }

      const cbQuery = body.callback_query as { id?: string; from?: { id?: number; language_code?: string } } | undefined;
      if (cbQuery?.id) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ callback_query_id: cbQuery.id })
        }).catch(() => {});
        return jsonResponse({ ok: true, handled: 'callback_query' });
      }

      const msg = (body.message || body.edited_message) as {
        chat?: { id?: number; type?: string };
        from?: { id?: number; first_name?: string; language_code?: string };
        text?: string;
      } | undefined;

      const chatId = Number(msg?.chat?.id || 0);
      const chatType = String(msg?.chat?.type || '');
      if (!chatId || (chatType && chatType !== 'private')) {
        return jsonResponse({ ok: true, ignored: true });
      }

      const rawText = String(msg?.text || '').trim();
      const firstName = String(msg?.from?.first_name || '').trim();
      const fromId = Number(msg?.from?.id || chatId);
      const langCode = String(msg?.from?.language_code || '').toLowerCase();

      let refParam = '';
      if (rawText.startsWith('/start')) {
        const parts = rawText.split(/\s+/);
        const arg = String(parts[1] || '').trim();
        const refMatch = arg.match(/^(?:ref_)?(\d+)$/);
        if (refMatch) {
          const parsedRef = parseInt(refMatch[1], 10);
          if (Number.isFinite(parsedRef) && parsedRef > 0 && parsedRef !== fromId) {
            refParam = `ref_${parsedRef}`;
          }
        }
      }

      const launchUrl = refParam
        ? `${miniAppUrl}/?tgWebAppStartParam=${encodeURIComponent(refParam)}&ref=${encodeURIComponent(refParam)}`
        : miniAppUrl;

      const isAr = langCode.startsWith('ar');
      const isFa = langCode.startsWith('fa');
      const isRu = langCode.startsWith('ru');

      let replyText = '';
      let buttonText = '';
      if (isAr) {
        replyText = `👑 أهلاً بك${firstName ? ' ' + firstName : ''} في بوابة ORXcoin ($ORX) الملكية على شبكة TON!\n\n⛏️ ابدأ دورات التعدين كل 8 ساعات، واجمع مكافآت الحضور اليومي، وابنِ شبكة حلفائك (10% + 5%).\n\nاضغط على الزر أدناه لفتح القصر واستعراض رصيدك وتعدينك مباشرة:`;
        buttonText = '🏰 دخول عالم ORXcoin ($ORX)';
      } else if (isFa) {
        replyText = `👑 خوش آمدید${firstName ? ' ' + firstName : ''} به دروازه سلطنتی ORXcoin ($ORX) روی شبکه TON!\n\n⛏️ استخراج ۸ ساعته را آغاز کنید و پاداش‌های روزانه را دریافت نمایید.\n\nبرای ورود به مینی‌اپ دکمه زیر را لمس کنید:`;
        buttonText = '🏰 ورود به دنیای ORXcoin ($ORX)';
      } else if (isRu) {
        replyText = `👑 Добро пожаловать${firstName ? ', ' + firstName : ''} в королевский протокол ORXcoin ($ORX) на TON!\n\n⛏️ Запускайте 8-часовые циклы майнинга и управляйте балансом и рефералами.\n\nНажмите кнопку ниже, чтобы открыть приложение:`;
        buttonText = '🏰 Открыть ORXcoin ($ORX)';
      } else {
        replyText = `👑 Welcome${firstName ? ' ' + firstName : ''} to the ORXcoin ($ORX) Royal Palace on TON!\n\n⛏️ Start 8-hour mining cycles, claim daily check-in streaks, and grow your 10% + 5% ally network.\n\nTap the button below to enter your palace and view your balance:`;
        buttonText = '🏰 Open ORXcoin ($ORX) Palace';
      }

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: replyText,
          reply_markup: {
            inline_keyboard: [[{ text: buttonText, web_app: { url: launchUrl } }]]
          }
        })
      }).catch(() => {});

      return jsonResponse({ ok: true, handled: 'telegram_message', ref_attached: Boolean(refParam) });
    }

    // -------------------------------------------------------------------------
    // Client-Authenticated Actions (Strictly Telegram initData HMAC)
    // -------------------------------------------------------------------------
    const initData = String(body.initData || '');
    const auth = await verifyTelegramInitData(initData, botToken);
    if (!auth.valid || !auth.tgId) {
      return jsonResponse({ ok: false, error: 'Invalid Telegram initData signature' }, 401);
    }
    const tgId = auth.tgId;

    const clientIp = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '';
    const ipHash = clientIp ? (await sha256Hex(`ip:${clientIp}`)).slice(0, 32) : '';

    // Helper: enforce per-user per-action rate limiting
    const enforceRateLimit = async (rlAction: string, maxHits: number, windowSec: number) => {
      const { data: rl } = await supabase.rpc('orx_check_rate_limit', {
        p_tg_id: tgId,
        p_action: rlAction,
        p_max_hits: maxHits,
        p_window_seconds: windowSec
      });
      if (rl && rl.allowed === false) {
        return {
          blocked: true,
          response: jsonResponse({
            ok: false,
            code: 'RATE_LIMITED',
            retry_after_sec: Number(rl.retry_after_sec || 10),
            error: 'Too many requests. Please wait a moment.'
          }, 429)
        };
      }
      return { blocked: false };
    };

    // Helper: validate single-use server-signed CAPTCHA proof for high-value actions
    const verifyAndConsumeCaptchaProof = async (requiredAction: string): Promise<{ ok: boolean; errorResp?: Response }> => {
      const proof = body.captcha_proof as Record<string, unknown> | undefined;
      const nonce = String(proof?.nonce || '').trim();
      const sig = String(proof?.sig || '').trim();
      const exp = Number(proof?.exp || 0);
      if (!nonce || !sig || !Number.isFinite(exp) || Date.now() > exp) {
        return {
          ok: false,
          errorResp: jsonResponse({ ok: false, code: 'CAPTCHA_REQUIRED', error: 'Security CAPTCHA verification required' }, 403)
        };
      }
      const expectedSig = bytesToHex(
        await hmacSha256Raw(
          new TextEncoder().encode(captchaSecret),
          `proof:${tgId}:${requiredAction}:${nonce}:${exp}`
        )
      );
      if (!timingSafeEqual(expectedSig.toLowerCase(), sig.toLowerCase())) {
        return {
          ok: false,
          errorResp: jsonResponse({ ok: false, code: 'INVALID_CAPTCHA_PROOF', error: 'Invalid security proof' }, 403)
        };
      }

      const { data: challenge } = await supabase
        .from('orx_captcha_challenges')
        .update({ used_at: new Date().toISOString() })
        .eq('nonce', nonce)
        .eq('tg_id', tgId)
        .eq('action', requiredAction)
        .is('used_at', null)
        .gt('expires_at', new Date().toISOString())
        .select('nonce')
        .maybeSingle();

      if (!challenge) {
        return {
          ok: false,
          errorResp: jsonResponse({ ok: false, code: 'CAPTCHA_EXPIRED_OR_REUSED', error: 'Security challenge expired or already used' }, 403)
        };
      }
      return { ok: true };
    };

    // -------------------------------------------------------------------------
    // 1. User Boot & State Retrieval
    // -------------------------------------------------------------------------
    if (action === 'boot_user') {
      const rl = await enforceRateLimit('boot_user', 20, 60);
      if (rl.blocked) return rl.response!;

      const startParam = auth.startParam || String(body.start_param || '').trim();
      let refId: number | null = null;
      const refMatch = startParam.match(/^(?:ref_)?(\d+)$/);
      if (refMatch) {
        const parsed = parseInt(refMatch[1], 10);
        if (Number.isFinite(parsed) && parsed > 0 && parsed !== tgId) refId = parsed;
      }

      const deviceHash = String(body.device_hash || '').trim().slice(0, 64);
      const preferredLang = ALLOWED_LANGS.has(String(body.lang || '').toLowerCase())
        ? String(body.lang).toLowerCase()
        : 'en';

      const { data: bootRes, error: bootErr } = await supabase.rpc('orx_boot_or_sync_user', {
        p_tg_id: tgId,
        p_username: auth.username,
        p_default_nick: auth.nickname,
        p_default_avatar: auth.avatarUrl,
        p_referred_by: refId,
        p_device_hash: deviceHash || null,
        p_ip_hash: ipHash || null,
        p_lang: preferredLang
      });

      if (bootErr || !bootRes || !bootRes.ok) {
        return jsonResponse({ ok: false, error: bootErr?.message || 'Failed to boot user session' }, 500);
      }

      return jsonResponse({
        ok: true,
        user: bootRes.user,
        hodl_contract_active: Boolean(jettonMaster),
        server_now_ms: Date.now()
      });
    }

    if (action === 'get_user_state') {
      const { data: u } = await supabase.from('users').select('*').eq('tg_id', tgId).maybeSingle();
      if (!u) return jsonResponse({ ok: false, code: 'USER_NOT_FOUND', error: 'User not initialized' }, 404);
      return jsonResponse({
        ok: true,
        user: u,
        hodl_contract_active: Boolean(jettonMaster),
        server_now_ms: Date.now()
      });
    }

    // -------------------------------------------------------------------------
    // 2. Server-Verified Math CAPTCHA (Max 3 Fails -> Persistent 30s Lock)
    // -------------------------------------------------------------------------
    if (action === 'get_captcha_challenge') {
      const rl = await enforceRateLimit('captcha_challenge', 25, 60);
      if (rl.blocked) return rl.response!;

      const reqAction = String(body.target_action || 'start_mining').trim();
      const { data: u } = await supabase
        .from('users')
        .select('tg_id, captcha_lock_until, captcha_failed_attempts')
        .eq('tg_id', tgId)
        .maybeSingle();

      const nowMs = Date.now();
      const lockUntilMs = u?.captcha_lock_until ? new Date(String(u.captcha_lock_until)).getTime() : 0;
      if (lockUntilMs > nowMs) {
        const remainingSec = Math.ceil((lockUntilMs - nowMs) / 1000);
        return jsonResponse({
          ok: false,
          code: 'CAPTCHA_LOCKED',
          lock_until_ms: lockUntilMs,
          remaining_sec: remainingSec,
          error: `Security cooldown active (${remainingSec}s)`
        }, 423);
      }

      const numA = Math.floor(Math.random() * 8) + 2;
      const numB = Math.floor(Math.random() * 7) + 2;
      const answer = numA + numB;
      const nonce = crypto.randomUUID().replace(/-/g, '');
      const answerHash = await sha256Hex(`${captchaSecret}:${nonce}:${tgId}:${reqAction}:${answer}`);
      const expiresAtIso = new Date(nowMs + 180_000).toISOString();

      await supabase.from('orx_captcha_challenges').insert({
        nonce,
        tg_id: tgId,
        action: reqAction,
        answer_hash: answerHash,
        expires_at: expiresAtIso
      });

      return jsonResponse({
        ok: true,
        nonce,
        question: `${numA} + ${numB} = ?`,
        attempts_left: Math.max(1, 3 - Number(u?.captcha_failed_attempts || 0)),
        expires_in_sec: 180,
        server_now_ms: nowMs
      });
    }

    if (action === 'verify_captcha_answer') {
      const rl = await enforceRateLimit('verify_captcha', 25, 60);
      if (rl.blocked) return rl.response!;

      const nonce = String(body.nonce || '').trim();
      const reqAction = String(body.target_action || 'start_mining').trim();
      const answer = Number(body.answer);

      const { data: u } = await supabase
        .from('users')
        .select('tg_id, captcha_failed_attempts, captcha_lock_until')
        .eq('tg_id', tgId)
        .maybeSingle();

      const nowMs = Date.now();
      const lockUntilMs = u?.captcha_lock_until ? new Date(String(u.captcha_lock_until)).getTime() : 0;
      if (lockUntilMs > nowMs) {
        return jsonResponse({
          ok: false,
          code: 'CAPTCHA_LOCKED',
          lock_until_ms: lockUntilMs,
          remaining_sec: Math.ceil((lockUntilMs - nowMs) / 1000)
        }, 423);
      }

      const { data: ch } = await supabase
        .from('orx_captcha_challenges')
        .select('*')
        .eq('nonce', nonce)
        .eq('tg_id', tgId)
        .eq('action', reqAction)
        .is('used_at', null)
        .maybeSingle();

      if (!ch || new Date(String(ch.expires_at)).getTime() < nowMs) {
        return jsonResponse({ ok: false, code: 'CAPTCHA_EXPIRED', error: 'Security challenge expired' }, 400);
      }

      const candidateHash = Number.isFinite(answer)
        ? await sha256Hex(`${captchaSecret}:${nonce}:${tgId}:${reqAction}:${Math.trunc(answer)}`)
        : '';

      if (candidateHash && timingSafeEqual(candidateHash, String(ch.answer_hash))) {
        await supabase
          .from('users')
          .update({ captcha_failed_attempts: 0, captcha_lock_until: null, updated_at: new Date().toISOString() })
          .eq('tg_id', tgId);

        const exp = nowMs + 120_000;
        const sig = bytesToHex(
          await hmacSha256Raw(
            new TextEncoder().encode(captchaSecret),
            `proof:${tgId}:${reqAction}:${nonce}:${exp}`
          )
        );
        return jsonResponse({
          ok: true,
          captcha_proof: { nonce, exp, sig }
        });
      }

      const fails = Number(u?.captcha_failed_attempts || 0) + 1;
      if (fails >= 3) {
        const nextLockMs = nowMs + 30_000;
        await supabase
          .from('users')
          .update({
            captcha_failed_attempts: 0,
            captcha_lock_until: new Date(nextLockMs).toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('tg_id', tgId);

        await supabase.rpc('orx_record_risk_signal', {
          p_tg_id: tgId,
          p_event_type: 'captcha_lockout_30s',
          p_score_delta: 5,
          p_ip_hash: ipHash || null,
          p_reason: 'captcha_3_failed_attempts',
          p_metadata: { action: reqAction }
        });

        return jsonResponse({
          ok: false,
          code: 'CAPTCHA_LOCKED',
          attempts_left: 0,
          lock_until_ms: nextLockMs,
          remaining_sec: 30,
          error: 'Too many failed attempts. Locked for 30 seconds.'
        }, 423);
      }

      await supabase
        .from('users')
        .update({ captcha_failed_attempts: fails, updated_at: new Date().toISOString() })
        .eq('tg_id', tgId);

      return jsonResponse({
        ok: false,
        code: 'CAPTCHA_WRONG',
        attempts_left: Math.max(0, 3 - fails),
        error: 'Incorrect answer'
      }, 422);
    }

    // -------------------------------------------------------------------------
    // 3. Atomic Mining Start & Claim + Daily 7-Day Check-In
    // -------------------------------------------------------------------------
    if (action === 'start_mining') {
      const rl = await enforceRateLimit('start_mining', 10, 60);
      if (rl.blocked) return rl.response!;

      const cap = await verifyAndConsumeCaptchaProof('start_mining');
      if (!cap.ok) return cap.errorResp!;

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_start_mining_atomic', {
        p_tg_id: tgId,
        p_duration_ms: ORX_SESSION_DURATION_MS
      });

      if (rpcErr || !rpcRes) {
        return jsonResponse({ ok: false, error: rpcErr?.message || 'Failed to start mining' }, 500);
      }
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      }
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    if (action === 'claim_mining') {
      const rl = await enforceRateLimit('claim_mining', 10, 60);
      if (rl.blocked) return rl.response!;

      const cap = await verifyAndConsumeCaptchaProof('claim_mining');
      if (!cap.ok) return cap.errorResp!;

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_claim_mining_atomic', {
        p_tg_id: tgId,
        p_base_hourly: ORX_BASE_HOURLY_RATE
      });

      if (rpcErr || !rpcRes) {
        return jsonResponse({ ok: false, error: rpcErr?.message || 'Failed to claim mining' }, 500);
      }
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      }
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    if (action === 'claim_daily_checkin') {
      const rl = await enforceRateLimit('claim_daily_checkin', 10, 60);
      if (rl.blocked) return rl.response!;

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_claim_daily_checkin_atomic', {
        p_tg_id: tgId
      });

      if (rpcErr || !rpcRes) {
        return jsonResponse({ ok: false, error: rpcErr?.message || 'Daily check-in failed' }, 500);
      }
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      }
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    // -------------------------------------------------------------------------
    // 4. AdsGram Ticket & Verified Ad Claims (Boost +1.5% & Royal Vision +0.01)
    // -------------------------------------------------------------------------
    if (action === 'create_ad_ticket') {
      const rl = await enforceRateLimit('create_ad_ticket', 20, 60);
      if (rl.blocked) return rl.response!;

      const adType = String(body.ad_type || '').trim();
      if (adType !== 'boost_speed' && adType !== 'royal_vision') {
        return jsonResponse({ ok: false, error: 'Unsupported ad_type' }, 400);
      }

      const { data: u } = await supabase
        .from('users')
        .select('boost_count, boost_reset, ad_reward_reset')
        .eq('tg_id', tgId)
        .maybeSingle();

      const nowMs = Date.now();
      if (adType === 'boost_speed' && u && Number(u.boost_reset || 0) > nowMs && Number(u.boost_count || 0) >= 30) {
        return jsonResponse({ ok: false, code: 'BOOST_LIMIT_REACHED', error: 'Maximum 30 daily boosts reached.' }, 409);
      }
      if (adType === 'royal_vision' && u && Number(u.ad_reward_reset || 0) > nowMs) {
        return jsonResponse({ ok: false, code: 'VISION_COOLDOWN_ACTIVE', ad_reward_reset: Number(u.ad_reward_reset) }, 409);
      }

      const ticketId = `${adType}_${crypto.randomUUID().replace(/-/g, '')}`;
      await supabase.from('orx_ad_tickets').insert({
        ticket_id: ticketId,
        tg_id: tgId,
        ad_type: adType,
        expires_at: new Date(nowMs + 300_000).toISOString()
      });

      return jsonResponse({
        ok: true,
        ticket_id: ticketId,
        block_id: ADSGRAM_BLOCK_ID,
        s2s_required: requireAdsgramS2s
      });
    }

    if (action === 'claim_boost_ad') {
      const rl = await enforceRateLimit('claim_boost_ad', 15, 60);
      if (rl.blocked) return rl.response!;

      const ticketId = String(body.ticket_id || '').trim();
      if (!ticketId) return jsonResponse({ ok: false, code: 'INVALID_AD_TICKET', error: 'Missing ad ticket' }, 400);

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_claim_ad_reward_atomic', {
        p_tg_id: tgId,
        p_ticket_id: ticketId,
        p_ad_type: 'boost_speed',
        p_require_s2s: requireAdsgramS2s
      });
      if (rpcErr || !rpcRes) return jsonResponse({ ok: false, error: rpcErr?.message || 'Boost claim failed' }, 500);
      if (!rpcRes.ok) return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    if (action === 'claim_vision_ad') {
      const rl = await enforceRateLimit('claim_vision_ad', 10, 60);
      if (rl.blocked) return rl.response!;

      const cap = await verifyAndConsumeCaptchaProof('claim_reward');
      if (!cap.ok) return cap.errorResp!;

      const ticketId = String(body.ticket_id || '').trim();
      if (!ticketId) return jsonResponse({ ok: false, code: 'INVALID_AD_TICKET', error: 'Missing ad ticket' }, 400);

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_claim_ad_reward_atomic', {
        p_tg_id: tgId,
        p_ticket_id: ticketId,
        p_ad_type: 'royal_vision',
        p_require_s2s: requireAdsgramS2s
      });
      if (rpcErr || !rpcRes) return jsonResponse({ ok: false, error: rpcErr?.message || 'Vision claim failed' }, 500);
      if (!rpcRes.ok) return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    // -------------------------------------------------------------------------
    // 5. Tasks State & Pre-Launch Strict HODL Contract Gate
    // -------------------------------------------------------------------------
    if (action === 'get_tasks_state' || action === 'get_hodl_state') {
      const nowMs = Date.now();
      const cutoffIso = new Date(nowMs - HODL_COOLDOWN_MS).toISOString();
      const tierIds = Object.keys(ORX_HODL_TIERS);
      const cooldowns: Record<string, number> = {};
      const completedTasks: string[] = [];

      const [{ data: u }, { data: cdRows }, { data: logRows }] = await Promise.all([
        supabase
          .from('users')
          .select('balance, wallet_address, ad_reward_reset, boost_count, boost_reset')
          .eq('tg_id', tgId)
          .maybeSingle(),
        supabase
          .from('hodl_claim_cooldowns')
          .select('tier_id, last_claimed_at')
          .eq('tg_id', tgId)
          .gt('last_claimed_at', cutoffIso),
        supabase
          .from('user_logs')
          .select('action_type, created_at')
          .eq('tg_id', tgId)
          .order('created_at', { ascending: false })
          .limit(120)
      ]);

      for (const row of cdRows || []) {
        const tid = String(row.tier_id || '');
        const ts = row.last_claimed_at ? new Date(String(row.last_claimed_at)).getTime() : 0;
        if (ORX_HODL_TIERS[tid] && Number.isFinite(ts) && ts > nowMs - HODL_COOLDOWN_MS) {
          cooldowns[tid] = Math.max(cooldowns[tid] || 0, ts);
        }
      }

      for (const row of logRows || []) {
        const act = String(row.action_type || '');
        if (act.startsWith('task_')) {
          completedTasks.push(act.replace('task_', ''));
        } else if (ORX_HODL_TIERS[act] && tierIds.includes(act)) {
          const ts = row.created_at ? new Date(String(row.created_at)).getTime() : 0;
          if (Number.isFinite(ts) && ts > nowMs - HODL_COOLDOWN_MS) {
            cooldowns[act] = Math.max(cooldowns[act] || 0, ts);
          }
        }
      }

      const walletAddr = String(u?.wallet_address || '').trim();
      let onchainBalance = 0;
      const contractPending = !jettonMaster;
      if (!contractPending && walletAddr.length > 20) {
        const balRes = await fetchOnChainOrxBalance(walletAddr, jettonMaster, tonApiKey, toncenterKey);
        if (balRes.ok) onchainBalance = balRes.balance;
      }

      return jsonResponse({
        ok: true,
        cooldowns,
        completed_tasks: completedTasks,
        ad_reward_reset: Number(u?.ad_reward_reset || 0),
        boost_count: Number(u?.boost_count || 0),
        boost_reset: Number(u?.boost_reset || 0),
        hodl_contract_active: !contractPending,
        contract_pending: contractPending,
        onchain_balance: onchainBalance,
        server_now_ms: nowMs
      });
    }

    if (action === 'claim_hodl_task') {
      const rl = await enforceRateLimit('claim_hodl_task', 15, 60);
      if (rl.blocked) return rl.response!;

      if (!jettonMaster) {
        return jsonResponse({
          ok: false,
          code: 'ORX_CONTRACT_PENDING',
          contract_pending: true,
          onchain_balance: 0,
          error: 'Official ORX Jetton contract is not deployed yet. HODL rewards unlock after launch.'
        }, 412);
      }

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
        return jsonResponse({ ok: false, code: 'WALLET_NOT_CONNECTED', error: 'Connected TON wallet required' }, 400);
      }

      const tonCheck = await fetchOnChainOrxBalance(walletAddr, jettonMaster, tonApiKey, toncenterKey);
      if (!tonCheck.ok) {
        return jsonResponse({ ok: false, code: 'TON_VERIFICATION_UNAVAILABLE', error: 'Unable to verify TON wallet balance right now' }, 503);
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
        return jsonResponse({ ok: false, code: 'CLAIM_RPC_ERROR', error: rpcErr?.message || 'Failed to process HODL claim' }, 500);
      }

      const resObj = rpcRes as Record<string, unknown>;
      if (!resObj.ok) {
        const code = String(resObj.code || 'CLAIM_REJECTED');
        const lastClaimedMs = resObj.last_claimed_at ? new Date(String(resObj.last_claimed_at)).getTime() : 0;
        return jsonResponse({
          ok: false,
          code,
          tier_id: tier.id,
          onchain_balance: tonCheck.balance,
          last_claimed_at_ms: Number.isFinite(lastClaimedMs) ? lastClaimedMs : 0,
          error: String(resObj.error || code)
        }, code === 'HODL_COOLDOWN_ACTIVE' ? 409 : 422);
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

    // -------------------------------------------------------------------------
    // 6. Wallet Linking, Sovereign 0.05 TON Verification & Atomic Withdrawals
    // -------------------------------------------------------------------------
    if (action === 'link_wallet') {
      const rl = await enforceRateLimit('link_wallet', 15, 60);
      if (rl.blocked) return rl.response!;

      const addr = String(body.wallet_address || '').trim();
      if (!/^[A-Za-z0-9_:-]{20,128}$/.test(addr)) {
        return jsonResponse({ ok: false, error: 'Invalid TON wallet address format' }, 400);
      }

      await supabase
        .from('users')
        .update({ wallet_address: addr, updated_at: new Date().toISOString() })
        .eq('tg_id', tgId);

      await supabase.from('user_logs').insert({ tg_id: tgId, action_type: 'wallet_connected', amount: 0, details: addr.slice(0, 24) });
      return jsonResponse({ ok: true, wallet_address: addr });
    }

    if (action === 'disconnect_wallet') {
      const rl = await enforceRateLimit('disconnect_wallet', 15, 60);
      if (rl.blocked) return rl.response!;

      await supabase
        .from('users')
        .update({ wallet_address: null, updated_at: new Date().toISOString() })
        .eq('tg_id', tgId);

      await supabase.from('user_logs').insert({ tg_id: tgId, action_type: 'wallet_disconnected', amount: 0 });
      return jsonResponse({ ok: true });
    }

    if (action === 'verify_sovereign_tx') {
      const rl = await enforceRateLimit('verify_sovereign_tx', 10, 60);
      if (rl.blocked) return rl.response!;

      const { data: u } = await supabase
        .from('users')
        .select('tg_id, wallet_address, is_verified')
        .eq('tg_id', tgId)
        .maybeSingle();

      if (!u) return jsonResponse({ ok: false, error: 'User not found' }, 404);
      if (u.is_verified === true) return jsonResponse({ ok: true, is_verified: true, already_verified: true });

      const walletAddr = String(u.wallet_address || body.wallet_address || '').trim();
      if (walletAddr.length <= 20) {
        return jsonResponse({ ok: false, code: 'WALLET_NOT_CONNECTED', error: 'Connect TON wallet first' }, 400);
      }

      const txHashHint = String(body.tx_hash || '').trim();
      const txProof = await verifySovereignTonTransaction({
        txHashHint,
        senderWallet: walletAddr,
        tonApiKey,
        toncenterKey
      });

      if (!txProof.verified || !txProof.txHash) {
        return jsonResponse({
          ok: false,
          code: 'SOVEREIGN_TX_UNVERIFIED',
          error: 'Transaction not yet confirmed on TON Mainnet. Please wait a few seconds and retry.'
        }, 422);
      }

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_verify_sovereign_atomic', {
        p_tg_id: tgId,
        p_tx_hash: txProof.txHash,
        p_wallet_address: walletAddr,
        p_amount_nano: Number(txProof.amountNano)
      });

      if (rpcErr || !rpcRes) {
        return jsonResponse({ ok: false, error: rpcErr?.message || 'Verification DB error' }, 500);
      }
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 409);
      }
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    if (action === 'request_withdrawal') {
      const rl = await enforceRateLimit('request_withdrawal', 6, 60);
      if (rl.blocked) return rl.response!;

      const grossAmount = Number(body.gross_amount);
      const idempotencyKey = String(body.idempotency_key || '').trim();
      if (!Number.isFinite(grossAmount) || grossAmount < 10 || grossAmount > 200) {
        return jsonResponse({ ok: false, code: 'WITHDRAW_OUT_OF_RANGE', error: 'Amount must be between 10.00 and 200.00 $ORX.' }, 400);
      }

      const { data: rpcRes, error: rpcErr } = await supabase.rpc('orx_submit_withdrawal_atomic', {
        p_tg_id: tgId,
        p_gross: grossAmount,
        p_idempotency_key: idempotencyKey
      });

      if (rpcErr || !rpcRes) {
        return jsonResponse({ ok: false, error: rpcErr?.message || 'Withdrawal request failed' }, 500);
      }
      if (!rpcRes.ok) {
        return jsonResponse({ ok: false, ...(rpcRes as Record<string, unknown>) }, 422);
      }
      return jsonResponse({ ok: true, ...(rpcRes as Record<string, unknown>) });
    }

    if (action === 'get_withdrawals') {
      const { data: rows } = await supabase
        .from('withdrawals')
        .select('id, reference_code, gross_amount, fee_amount, net_amount, status, failure_reason, tx_ref, created_at')
        .eq('tg_id', tgId)
        .order('created_at', { ascending: false })
        .limit(20);

      return jsonResponse({ ok: true, withdrawals: Array.isArray(rows) ? rows : [] });
    }

    // -------------------------------------------------------------------------
    // 7. Profile, Language, Referrals & Live Privacy-Masked Leaderboard
    // -------------------------------------------------------------------------
    if (action === 'update_profile') {
      const rl = await enforceRateLimit('update_profile', 15, 60);
      if (rl.blocked) return rl.response!;

      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.nickname === 'string') {
        const cleanNick = body.nickname.trim().slice(0, 24);
        if (!cleanNick) return jsonResponse({ ok: false, error: 'Please enter a valid nickname.' }, 400);
        updates.nickname = cleanNick;
      }
      if (typeof body.avatar_url === 'string') {
        const cleanAvatar = body.avatar_url.trim();
        if (!isSafeImageUrl(cleanAvatar)) return jsonResponse({ ok: false, error: 'Invalid avatar image format.' }, 400);
        updates.avatar_url = cleanAvatar;
      }

      const { data: updated, error: updErr } = await supabase
        .from('users')
        .update(updates)
        .eq('tg_id', tgId)
        .select('tg_id, nickname, avatar_url')
        .maybeSingle();

      if (updErr) return jsonResponse({ ok: false, error: updErr.message }, 500);
      return jsonResponse({ ok: true, profile: updated });
    }

    if (action === 'set_language') {
      const lang = String(body.lang || '').trim().toLowerCase();
      if (!ALLOWED_LANGS.has(lang)) {
        return jsonResponse({ ok: false, error: 'Unsupported language code' }, 400);
      }
      await supabase
        .from('users')
        .update({ lang, updated_at: new Date().toISOString() })
        .eq('tg_id', tgId);
      return jsonResponse({ ok: true, lang });
    }
    if (action === 'get_referrals') {
      const { data: tier1, error: refErr } = await supabase
        .from('users')
        .select('*')
        .eq('referred_by', tgId)
        .limit(100);

      if (refErr) {
        return jsonResponse({ ok: false, error: refErr.message }, 500);
      }

      const direct = (Array.isArray(tier1) ? tier1 : []).sort((a, b) => {
        const ta = a.created_at ? new Date(String(a.created_at)).getTime() : 0;
        const tb = b.created_at ? new Date(String(b.created_at)).getTime() : 0;
        return tb - ta;
      });

      const tier1Ids = direct.map((u) => Number(u.tg_id)).filter((id) => Number.isFinite(id) && id > 0);
      let tier2Count = 0;
      if (tier1Ids.length > 0) {
        const { count } = await supabase
          .from('users')
          .select('tg_id', { count: 'exact', head: true })
          .in('referred_by', tier1Ids);
        tier2Count = Number(count || 0);
      }

      // Strip tg_id from referral ally entries before returning to client
      const safeAllies = direct.map((u, idx) => ({
        alias_index: idx + 1,
        nickname: u.nickname || '',
        username: u.username ? `${String(u.username).slice(0, 2)}***` : '',
        is_verified: Boolean(u.is_verified),
        completed_sessions: Number(u.completed_sessions || 0),
        created_at: u.created_at || null
      }));

      return jsonResponse({
        ok: true,
        direct_count: direct.length,
        verified_count: direct.filter((u) => Boolean(u.is_verified)).length,
        tier2_count: tier2Count,
        allies: safeAllies
      });
    }
    if (action === 'get_leaderboard') {
      const rl = await enforceRateLimit('get_leaderboard', 20, 60);
      if (rl.blocked) return rl.response!;

      const { data: leaders } = await supabase
        .from('users')
        .select('tg_id, nickname, username, avatar_url, balance, completed_sessions, is_verified')
        .order('balance', { ascending: false })
        .order('completed_sessions', { ascending: false })
        .limit(50);

      const rows = (Array.isArray(leaders) ? leaders : []).map((row, idx) => {
        const isSelf = Number(row.tg_id) === tgId;
        const rawNick = String(row.nickname || '').trim();
        const displayName = rawNick && !/^Miner #\d+$/i.test(rawNick)
          ? rawNick
          : (row.username ? `${String(row.username).slice(0, 3)}***` : `Pioneer #${idx + 1}`);
        const sessions = Number(row.completed_sessions || 0);
        const lv = Math.min(10, Math.floor(sessions / 5) + 1);
        const avatarUrl = isSafeImageUrl(String(row.avatar_url || '')) ? String(row.avatar_url) : 'logo.png.jpg';
        return {
          rank: idx + 1,
          display_name: displayName,
          avatar_url: avatarUrl,
          is_verified: Boolean(row.is_verified),
          balance: Number(Number(row.balance || 0).toFixed(4)),
          completed_sessions: sessions,
          tier_level: lv,
          is_self: isSelf
        };
      });

      return jsonResponse({
        ok: true,
        leaderboard: rows,
        server_now_ms: Date.now()
      });
    }

    // -------------------------------------------------------------------------
    // 8. Push & Telegram Notification Preferences + Client Mining Completed Fallback
    // -------------------------------------------------------------------------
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
      await supabase.from('notification_events').upsert({
        event_key: eventKey,
        event_type: 'mining_completed',
        tg_id: tgId,
        status: 'pending',
        payload: { mining_end: u.mining_end }
      }, { onConflict: 'event_key', ignoreDuplicates: true });

      const { data: claimedBatch } = await supabase.rpc('claim_orx_notification_batch', {
        p_limit: 1,
        p_event_key: eventKey
      });

      const ev = Array.isArray(claimedBatch) && claimedBatch[0] ? claimedBatch[0] : null;
      if (!ev) return jsonResponse({ ok: true, deduped: true });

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

    return jsonResponse({ ok: false, error: 'Unsupported action' }, 400);
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 500);
  }
});
