-- ============================================================================
-- ORXcoin ($ORX) - Comprehensive Security Hardening, RLS Lockdown,
-- Atomic Economical RPCs, Fair Anti-Farm & SKIP LOCKED Notification Queue
-- Safe & Non-Destructive: Preserves all existing users, balances & logs
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Additive Hardening Columns on Core Tables (Non-Destructive)
-- ----------------------------------------------------------------------------
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS risk_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS risk_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS captcha_failed_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS captcha_lock_until timestamptz NULL,
  ADD COLUMN IF NOT EXISTS referral_bonus_granted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS referral_bonus_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sovereign_tx_hash text NULL,
  ADD COLUMN IF NOT EXISTS sovereign_verified_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS last_claim bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ad_reward_reset bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hodl_claim_reset bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_sessions integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS daily_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS boost_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS boost_reset bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.withdrawals
  ADD COLUMN IF NOT EXISTS idempotency_key text NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_withdrawals_tg_idempotency
  ON public.withdrawals (tg_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE public.user_logs
  ADD COLUMN IF NOT EXISTS details text NULL,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

-- ----------------------------------------------------------------------------
-- 2. Security, Idempotency, Rate-Limit, CAPTCHA, Ad-Ticket & Sovereign TX Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orx_action_idempotency (
  tg_id bigint NOT NULL,
  action text NOT NULL,
  idempotency_key text NOT NULL,
  response jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tg_id, action, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.orx_rate_limits (
  tg_id bigint NOT NULL,
  action text NOT NULL,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  hit_count integer NOT NULL DEFAULT 0,
  last_hit_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tg_id, action)
);

CREATE TABLE IF NOT EXISTS public.orx_captcha_challenges (
  nonce text PRIMARY KEY,
  tg_id bigint NOT NULL REFERENCES public.users(tg_id) ON DELETE CASCADE,
  action text NOT NULL,
  answer_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orx_captcha_tg_expires
  ON public.orx_captcha_challenges (tg_id, expires_at DESC);

CREATE TABLE IF NOT EXISTS public.orx_ad_tickets (
  ticket_id text PRIMARY KEY,
  tg_id bigint NOT NULL REFERENCES public.users(tg_id) ON DELETE CASCADE,
  ad_type text NOT NULL CHECK (ad_type IN ('boost_speed', 'royal_vision')),
  expires_at timestamptz NOT NULL,
  s2s_confirmed boolean NOT NULL DEFAULT false,
  used_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orx_ad_tickets_tg_created
  ON public.orx_ad_tickets (tg_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.orx_sovereign_tx_hashes (
  tx_hash text PRIMARY KEY,
  tg_id bigint NOT NULL REFERENCES public.users(tg_id) ON DELETE CASCADE,
  wallet_address text NOT NULL,
  amount_nano bigint NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_orx_sovereign_tx_tg_unique
  ON public.orx_sovereign_tx_hashes (tg_id);

CREATE TABLE IF NOT EXISTS public.orx_risk_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tg_id bigint NOT NULL,
  event_type text NOT NULL,
  score_delta integer NOT NULL DEFAULT 0,
  device_hash text NULL,
  ip_hash text NULL,
  reason text NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orx_risk_events_tg_created
  ON public.orx_risk_events (tg_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. Strict Row-Level Security Lockdown (Zero Client Authority)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('users', 'withdrawals', 'user_logs', 'hodl_claim_cooldowns')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END;
$$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hodl_claim_cooldowns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_action_idempotency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_captcha_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_ad_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_sovereign_tx_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_risk_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.users FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.withdrawals FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.user_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_action_idempotency FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_rate_limits FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_captcha_challenges FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_ad_tickets FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_sovereign_tx_hashes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.orx_risk_events FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Notification Queue Upgrade (Unified States + FOR UPDATE SKIP LOCKED)
-- ----------------------------------------------------------------------------
ALTER TABLE public.notification_events
  ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_attempts integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS next_retry_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS locked_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS last_error text NULL,
  ADD COLUMN IF NOT EXISTS telegram_message_id bigint NULL;

ALTER TABLE public.notification_events
  DROP CONSTRAINT IF EXISTS notification_events_event_type_check;

ALTER TABLE public.notification_events
  ADD CONSTRAINT notification_events_event_type_check CHECK (
    event_type IN (
      'welcome',
      'sovereign_verified',
      'mining_completed',
      'referral_joined',
      'referral_new',
      'referral_unverified',
      'referral_verified',
      'withdrawal_status',
      'withdrawal_pending',
      'withdrawal_completed',
      'withdrawal_rejected',
      'withdrawal_failed'
    )
  );

CREATE INDEX IF NOT EXISTS idx_notification_events_queue_due
  ON public.notification_events (status, next_retry_at, created_at)
  WHERE status IN ('pending', 'PENDING', 'failed', 'FAILED');

CREATE OR REPLACE FUNCTION public.claim_orx_notification_batch(
  p_limit integer DEFAULT 20,
  p_event_key text DEFAULT NULL
)
RETURNS SETOF public.notification_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  WITH picked AS (
    SELECT ne.id
    FROM public.notification_events ne
    WHERE ne.processed_at IS NULL
      AND (p_event_key IS NULL OR ne.event_key = p_event_key)
      AND (
        ne.status IN ('pending', 'PENDING')
        OR (
          ne.status IN ('failed', 'FAILED')
          AND ne.attempts < ne.max_attempts
          AND ne.next_retry_at <= now()
        )
        OR (
          ne.status = 'processing'
          AND ne.locked_at IS NOT NULL
          AND ne.locked_at < now() - interval '2 minutes'
          AND ne.attempts < ne.max_attempts
        )
      )
    ORDER BY ne.created_at ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 20), 100))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.notification_events ne
  SET
    status = 'processing',
    locked_at = now(),
    attempts = ne.attempts + 1
  FROM picked
  WHERE ne.id = picked.id
  RETURNING ne.*;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_orx_notification_delivery(
  p_event_key text,
  p_tg_sent boolean,
  p_push_sent_count integer,
  p_telegram_message_id bigint DEFAULT NULL,
  p_error text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_success boolean := COALESCE(p_tg_sent, false) OR COALESCE(p_push_sent_count, 0) > 0;
BEGIN
  IF v_success THEN
    UPDATE public.notification_events
    SET
      status = 'sent',
      tg_sent = COALESCE(p_tg_sent, false),
      push_sent_count = COALESCE(p_push_sent_count, 0),
      telegram_message_id = COALESCE(p_telegram_message_id, telegram_message_id),
      last_error = NULL,
      locked_at = NULL,
      processed_at = now()
    WHERE event_key = p_event_key;
  ELSE
    UPDATE public.notification_events
    SET
      status = 'failed',
      tg_sent = false,
      push_sent_count = 0,
      last_error = COALESCE(NULLIF(trim(p_error), ''), 'Delivery failed on all channels'),
      locked_at = NULL,
      next_retry_at = now() + (interval '30 seconds' * power(2, LEAST(GREATEST(attempts, 1), 5)))
    WHERE event_key = p_event_key;
  END IF;
END;
$$;

-- Welcome trigger on new user creation (non-blocking via dispatch_orx_notification_event)
CREATE OR REPLACE FUNCTION public.trg_fn_orx_user_welcome()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.dispatch_orx_notification_event(
    'welcome:' || NEW.tg_id::text,
    'welcome',
    NEW.tg_id,
    jsonb_build_object('nickname', COALESCE(NEW.nickname, 'Pioneer'))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orx_user_welcome ON public.users;
CREATE TRIGGER trg_orx_user_welcome
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_orx_user_welcome();

-- Emit sovereign_verified notification to the verifying user as well
CREATE OR REPLACE FUNCTION public.trg_fn_orx_referral_verified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref_id bigint;
  v_display text;
BEGIN
  IF COALESCE(OLD.is_verified, false) = false AND NEW.is_verified = true THEN
    PERFORM public.dispatch_orx_notification_event(
      'sov_verified:' || NEW.tg_id::text,
      'sovereign_verified',
      NEW.tg_id,
      jsonb_build_object('tx_hash', COALESCE(NEW.sovereign_tx_hash, ''))
    );

    v_ref_id := NEW.referred_by;
    IF v_ref_id IS NOT NULL AND v_ref_id <> NEW.tg_id THEN
      v_display := COALESCE(NULLIF(NEW.nickname, ''), NULLIF('@' || NULLIF(NEW.username, ''), '@'), 'Miner #' || NEW.tg_id::text);
      PERFORM public.dispatch_orx_notification_event(
        'ref_verified:' || v_ref_id::text || ':' || NEW.tg_id::text,
        'referral_verified',
        v_ref_id,
        jsonb_build_object('referred_tg_id', NEW.tg_id, 'referred_name', v_display)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Rate Limiter & Risk Helper RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.orx_check_rate_limit(
  p_tg_id bigint,
  p_action text,
  p_max_hits integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.orx_rate_limits%ROWTYPE;
  v_window_interval interval := make_interval(secs => GREATEST(1, p_window_seconds));
  v_retry_sec integer := 0;
BEGIN
  INSERT INTO public.orx_rate_limits (tg_id, action, window_started_at, hit_count, last_hit_at)
  VALUES (p_tg_id, p_action, v_now, 0, v_now)
  ON CONFLICT (tg_id, action) DO NOTHING;

  SELECT * INTO v_row
  FROM public.orx_rate_limits
  WHERE tg_id = p_tg_id AND action = p_action
  FOR UPDATE;

  IF v_row.window_started_at + v_window_interval <= v_now THEN
    UPDATE public.orx_rate_limits
    SET window_started_at = v_now, hit_count = 1, last_hit_at = v_now
    WHERE tg_id = p_tg_id AND action = p_action;

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', GREATEST(0, p_max_hits - 1),
      'retry_after_sec', 0
    );
  END IF;

  IF v_row.hit_count >= p_max_hits THEN
    v_retry_sec := GREATEST(1, ceil(extract(epoch FROM (v_row.window_started_at + v_window_interval - v_now)))::integer);
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_sec', v_retry_sec
    );
  END IF;

  UPDATE public.orx_rate_limits
  SET hit_count = v_row.hit_count + 1, last_hit_at = v_now
  WHERE tg_id = p_tg_id AND action = p_action;

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', GREATEST(0, p_max_hits - (v_row.hit_count + 1)),
    'retry_after_sec', 0
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_record_risk_signal(
  p_tg_id bigint,
  p_event_type text,
  p_score_delta integer,
  p_device_hash text DEFAULT NULL,
  p_ip_hash text DEFAULT NULL,
  p_reason text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_reason text := COALESCE(NULLIF(trim(p_reason), ''), p_event_type);
BEGIN
  INSERT INTO public.orx_risk_events (tg_id, event_type, score_delta, device_hash, ip_hash, reason, metadata)
  VALUES (p_tg_id, p_event_type, COALESCE(p_score_delta, 0), p_device_hash, p_ip_hash, v_reason, COALESCE(p_metadata, '{}'::jsonb));

  UPDATE public.users
  SET
    risk_score = LEAST(1000, GREATEST(0, COALESCE(risk_score, 0) + COALESCE(p_score_delta, 0))),
    risk_reasons = (
      SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
      FROM (
        SELECT elem
        FROM (
          SELECT jsonb_array_elements_text(COALESCE(risk_reasons, '[]'::jsonb)) AS elem
          UNION
          SELECT v_reason
        ) u
        LIMIT 20
      ) s
    ),
    updated_at = now()
  WHERE tg_id = p_tg_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. User Boot / Sync & Ring-Referral Guard (No Household Auto-Ban)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.orx_boot_or_sync_user(
  p_tg_id bigint,
  p_username text DEFAULT '',
  p_default_nick text DEFAULT '',
  p_default_avatar text DEFAULT '',
  p_referred_by bigint DEFAULT NULL,
  p_device_hash text DEFAULT NULL,
  p_ip_hash text DEFAULT NULL,
  p_lang text DEFAULT 'en'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_ref_id bigint := NULL;
  v_ring_detected boolean := false;
  v_hop1 bigint;
  v_hop2 bigint;
  v_hop3 bigint;
  v_shared_dev_count integer := 0;
  v_clean_nick text := left(trim(COALESCE(p_default_nick, '')), 24);
  v_clean_avatar text := trim(COALESCE(p_default_avatar, ''));
  v_clean_lang text := COALESCE(NULLIF(lower(trim(p_lang)), ''), 'en');
BEGIN
  IF p_tg_id IS NULL OR p_tg_id <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid tg_id');
  END IF;

  IF p_referred_by IS NOT NULL AND p_referred_by <> p_tg_id THEN
    SELECT tg_id, referred_by INTO v_hop1, v_hop2
    FROM public.users
    WHERE tg_id = p_referred_by;

    IF FOUND THEN
      v_ref_id := p_referred_by;
      IF v_hop2 = p_tg_id THEN
        v_ring_detected := true;
      ELSIF v_hop2 IS NOT NULL THEN
        SELECT referred_by INTO v_hop3 FROM public.users WHERE tg_id = v_hop2;
        IF v_hop3 = p_tg_id THEN
          v_ring_detected := true;
        END IF;
      END IF;
    END IF;
  END IF;

  SELECT * INTO v_user
  FROM public.users
  WHERE tg_id = p_tg_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.users (
      tg_id,
      username,
      nickname,
      avatar_url,
      balance,
      mining_end,
      notified,
      is_verified,
      wallet_address,
      referred_by,
      referral_bonus_hold,
      device_hash,
      boost_count,
      boost_reset,
      daily_streak,
      last_claim,
      ad_reward_reset,
      hodl_claim_reset,
      completed_sessions,
      lang
    )
    VALUES (
      p_tg_id,
      COALESCE(p_username, ''),
      CASE WHEN length(v_clean_nick) > 0 THEN v_clean_nick ELSE ('Miner #' || p_tg_id::text) END,
      v_clean_avatar,
      0,
      0,
      true,
      false,
      NULL,
      v_ref_id,
      v_ring_detected,
      NULLIF(trim(COALESCE(p_device_hash, '')), ''),
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      v_clean_lang
    )
    RETURNING * INTO v_user;
  ELSE
    UPDATE public.users
    SET
      username = CASE WHEN length(trim(COALESCE(p_username, ''))) > 0 THEN trim(p_username) ELSE username END,
      nickname = CASE WHEN COALESCE(trim(nickname), '') = '' AND length(v_clean_nick) > 0 THEN v_clean_nick ELSE nickname END,
      avatar_url = CASE WHEN COALESCE(trim(avatar_url), '') = '' AND length(v_clean_avatar) > 0 THEN v_clean_avatar ELSE avatar_url END,
      device_hash = CASE WHEN length(trim(COALESCE(p_device_hash, ''))) > 0 THEN trim(p_device_hash) ELSE device_hash END,
      updated_at = now()
    WHERE tg_id = p_tg_id
    RETURNING * INTO v_user;
  END IF;

  IF v_ring_detected THEN
    PERFORM public.orx_record_risk_signal(
      p_tg_id,
      'referral_ring_detected',
      45,
      p_device_hash,
      p_ip_hash,
      'reciprocal_or_ring_referral',
      jsonb_build_object('referred_by', v_ref_id)
    );
  END IF;

  -- Fairness rule: shared device/household IP logs soft risk note ONLY, NEVER bans or blocks mining
  IF length(trim(COALESCE(p_device_hash, ''))) > 0 THEN
    SELECT count(*) INTO v_shared_dev_count
    FROM public.users
    WHERE device_hash = trim(p_device_hash);

    IF v_shared_dev_count > 2 THEN
      PERFORM public.orx_record_risk_signal(
        p_tg_id,
        'shared_device_observation',
        10,
        p_device_hash,
        p_ip_hash,
        'shared_device_household_review',
        jsonb_build_object('device_account_count', v_shared_dev_count)
      );
    END IF;
  END IF;

  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id;
  RETURN jsonb_build_object('ok', true, 'user', to_jsonb(v_user));
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. Atomic Mining Start & Claim + Daily Check-In + Ad Rewards + Sovereign + Withdraw
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.orx_start_mining_atomic(
  p_tg_id bigint,
  p_duration_ms bigint DEFAULT 28800000
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_now_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  v_end_ms bigint;
BEGIN
  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  IF COALESCE(v_user.mining_end, 0) > v_now_ms THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'SESSION_ALREADY_ACTIVE',
      'mining_end', v_user.mining_end
    );
  END IF;

  IF COALESCE(v_user.mining_end, 0) > 0 AND v_user.mining_end <= v_now_ms THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'UNCLAIMED_SESSION_PENDING',
      'mining_end', v_user.mining_end
    );
  END IF;

  v_end_ms := v_now_ms + GREATEST(60000, COALESCE(p_duration_ms, 28800000));

  UPDATE public.users
  SET
    mining_end = v_end_ms,
    notified = false,
    updated_at = now()
  WHERE tg_id = p_tg_id;

  INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
  VALUES (p_tg_id, 'mining_start', 0, now());

  RETURN jsonb_build_object(
    'ok', true,
    'mining_end', v_end_ms,
    'notified', false,
    'server_now_ms', v_now_ms
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_claim_mining_atomic(
  p_tg_id bigint,
  p_base_hourly numeric DEFAULT 0.0100
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_now_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  v_hodl_pct numeric := 0;
  v_active_boosts integer := 0;
  v_hourly numeric(18, 6);
  v_reward numeric(18, 6);
  v_new_balance numeric(18, 6);
  v_next_sessions integer;
  v_tier1_id bigint;
  v_tier2_id bigint;
  v_tier1_bonus numeric(18, 6);
  v_tier2_bonus numeric(18, 6);
BEGIN
  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  IF COALESCE(v_user.mining_end, 0) <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NO_ACTIVE_SESSION');
  END IF;

  IF v_user.mining_end > v_now_ms THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'SESSION_IN_PROGRESS',
      'mining_end', v_user.mining_end,
      'server_now_ms', v_now_ms
    );
  END IF;

  v_hodl_pct := CASE
    WHEN COALESCE(v_user.balance, 0) >= 100 THEN 25
    WHEN COALESCE(v_user.balance, 0) >= 50 THEN 15
    WHEN COALESCE(v_user.balance, 0) >= 25 THEN 10
    WHEN COALESCE(v_user.balance, 0) >= 10 THEN 5
    WHEN COALESCE(v_user.balance, 0) >= 1 THEN 2
    ELSE 0
  END;

  v_active_boosts := CASE
    WHEN COALESCE(v_user.boost_reset, 0) > v_now_ms THEN LEAST(30, GREATEST(0, COALESCE(v_user.boost_count, 0)))
    ELSE 0
  END;

  v_hourly := round(COALESCE(p_base_hourly, 0.0100) * (1 + ((v_hodl_pct + (v_active_boosts * 1.5)) / 100.0)), 6);
  v_reward := round(v_hourly * 8, 6);
  v_new_balance := round(COALESCE(v_user.balance, 0)::numeric(18, 6) + v_reward, 6);
  v_next_sessions := COALESCE(v_user.completed_sessions, 0) + 1;

  UPDATE public.users
  SET
    balance = v_new_balance,
    mining_end = 0,
    notified = true,
    completed_sessions = v_next_sessions,
    updated_at = now()
  WHERE tg_id = p_tg_id;

  INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
  VALUES (p_tg_id, 'mining_claim', v_reward, now());

  -- Tier 1 (10%) & Tier 2 (5%) commissions ONLY when miner is Sovereign Verified and not flagged as referral ring
  v_tier1_id := v_user.referred_by;
  IF v_tier1_id IS NOT NULL AND v_tier1_id <> p_tg_id
     AND COALESCE(v_user.is_verified, false) = true
     AND COALESCE(v_user.referral_bonus_hold, false) = false THEN
    v_tier1_bonus := round(v_reward * 0.10, 6);
    IF v_tier1_bonus > 0 THEN
      UPDATE public.users
      SET balance = round(COALESCE(balance, 0)::numeric(18, 6) + v_tier1_bonus, 6), updated_at = now()
      WHERE tg_id = v_tier1_id
      RETURNING referred_by INTO v_tier2_id;

      IF FOUND THEN
        INSERT INTO public.user_logs (tg_id, action_type, amount, details, created_at)
        VALUES (v_tier1_id, 'referral_tier1_bonus', v_tier1_bonus, 'from:' || p_tg_id::text, now());

        IF v_tier2_id IS NOT NULL AND v_tier2_id <> p_tg_id AND v_tier2_id <> v_tier1_id THEN
          v_tier2_bonus := round(v_reward * 0.05, 6);
          IF v_tier2_bonus > 0 THEN
            UPDATE public.users
            SET balance = round(COALESCE(balance, 0)::numeric(18, 6) + v_tier2_bonus, 6), updated_at = now()
            WHERE tg_id = v_tier2_id;

            IF FOUND THEN
              INSERT INTO public.user_logs (tg_id, action_type, amount, details, created_at)
              VALUES (v_tier2_id, 'referral_tier2_bonus', v_tier2_bonus, 'from:' || p_tg_id::text, now());
            END IF;
          END IF;
        END IF;
      END IF;
    END IF;

    UPDATE public.users
    SET referral_bonus_granted = true, updated_at = now()
    WHERE tg_id = p_tg_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'reward', v_reward,
    'new_balance', v_new_balance,
    'completed_sessions', v_next_sessions,
    'mining_end', 0,
    'notified', true,
    'server_now_ms', v_now_ms
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_claim_daily_checkin_atomic(
  p_tg_id bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_now_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  v_day_ms bigint := 86400000;
  v_last_claim bigint;
  v_is_consecutive boolean;
  v_new_streak integer;
  v_day_idx integer;
  v_reward numeric(18, 6);
  v_rewards numeric[] := ARRAY[0.005, 0.008, 0.012, 0.016, 0.022, 0.030, 0.050];
  v_new_balance numeric(18, 6);
BEGIN
  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  v_last_claim := COALESCE(v_user.last_claim, 0);
  IF v_last_claim > 0 AND (v_now_ms - v_last_claim) < v_day_ms THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'CHECKIN_ALREADY_CLAIMED',
      'last_claim', v_last_claim,
      'next_available_ms', v_last_claim + v_day_ms
    );
  END IF;

  v_is_consecutive := v_last_claim > 0 AND (v_now_ms - v_last_claim) < (v_day_ms * 2);
  v_new_streak := CASE WHEN v_is_consecutive THEN COALESCE(v_user.daily_streak, 0) + 1 ELSE 1 END;
  v_day_idx := ((v_new_streak - 1) % 7) + 1;
  v_reward := v_rewards[v_day_idx];
  v_new_balance := round(COALESCE(v_user.balance, 0)::numeric(18, 6) + v_reward, 6);

  UPDATE public.users
  SET
    balance = v_new_balance,
    daily_streak = v_new_streak,
    last_claim = v_now_ms,
    updated_at = now()
  WHERE tg_id = p_tg_id;

  INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
  VALUES (p_tg_id, 'daily_checkin_day_' || v_day_idx::text, v_reward, now());

  RETURN jsonb_build_object(
    'ok', true,
    'day', v_day_idx,
    'daily_streak', v_new_streak,
    'last_claim', v_now_ms,
    'reward', v_reward,
    'new_balance', v_new_balance,
    'server_now_ms', v_now_ms
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_claim_ad_reward_atomic(
  p_tg_id bigint,
  p_ticket_id text,
  p_ad_type text,
  p_require_s2s boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_ticket public.orx_ad_tickets%ROWTYPE;
  v_now_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  v_window_24h bigint := 86400000;
  v_cooldown_6h bigint := 21600000;
  v_next_count integer;
  v_next_reset bigint;
  v_new_balance numeric(18, 6);
BEGIN
  IF p_ad_type NOT IN ('boost_speed', 'royal_vision') THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_AD_TYPE');
  END IF;

  SELECT * INTO v_ticket FROM public.orx_ad_tickets WHERE ticket_id = p_ticket_id FOR UPDATE;
  IF NOT FOUND OR v_ticket.tg_id <> p_tg_id OR v_ticket.ad_type <> p_ad_type THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_AD_TICKET');
  END IF;

  IF v_ticket.used_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'AD_TICKET_ALREADY_USED');
  END IF;

  IF v_ticket.expires_at < now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'AD_TICKET_EXPIRED');
  END IF;

  IF p_require_s2s AND NOT COALESCE(v_ticket.s2s_confirmed, false) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'AD_S2S_PENDING');
  END IF;

  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  IF p_ad_type = 'boost_speed' THEN
    IF COALESCE(v_user.boost_reset, 0) <= v_now_ms THEN
      v_next_count := 1;
      v_next_reset := v_now_ms + v_window_24h;
    ELSE
      IF COALESCE(v_user.boost_count, 0) >= 30 THEN
        RETURN jsonb_build_object('ok', false, 'code', 'BOOST_LIMIT_REACHED');
      END IF;
      v_next_count := COALESCE(v_user.boost_count, 0) + 1;
      v_next_reset := v_user.boost_reset;
    END IF;

    UPDATE public.orx_ad_tickets SET used_at = now() WHERE ticket_id = p_ticket_id;

    UPDATE public.users
    SET boost_count = v_next_count, boost_reset = v_next_reset, updated_at = now()
    WHERE tg_id = p_tg_id;

    INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
    VALUES (p_tg_id, 'boost_speed', 1.5, now());

    RETURN jsonb_build_object(
      'ok', true,
      'ad_type', 'boost_speed',
      'boost_count', v_next_count,
      'boost_reset', v_next_reset,
      'server_now_ms', v_now_ms
    );
  ELSE
    IF COALESCE(v_user.ad_reward_reset, 0) > v_now_ms THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'VISION_COOLDOWN_ACTIVE',
        'ad_reward_reset', v_user.ad_reward_reset
      );
    END IF;

    v_next_reset := v_now_ms + v_cooldown_6h;
    v_new_balance := round(COALESCE(v_user.balance, 0)::numeric(18, 6) + 0.010000, 6);

    UPDATE public.orx_ad_tickets SET used_at = now() WHERE ticket_id = p_ticket_id;

    UPDATE public.users
    SET balance = v_new_balance, ad_reward_reset = v_next_reset, updated_at = now()
    WHERE tg_id = p_tg_id;

    INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
    VALUES (p_tg_id, 'royal_vision', 0.01, now());

    RETURN jsonb_build_object(
      'ok', true,
      'ad_type', 'royal_vision',
      'reward', 0.01,
      'new_balance', v_new_balance,
      'ad_reward_reset', v_next_reset,
      'server_now_ms', v_now_ms
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_verify_sovereign_atomic(
  p_tg_id bigint,
  p_tx_hash text,
  p_wallet_address text,
  p_amount_nano bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_clean_hash text := trim(COALESCE(p_tx_hash, ''));
  v_clean_wallet text := trim(COALESCE(p_wallet_address, ''));
BEGIN
  IF length(v_clean_hash) < 16 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_TX_HASH');
  END IF;
  IF COALESCE(p_amount_nano, 0) < 50000000 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INSUFFICIENT_TX_AMOUNT');
  END IF;

  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  IF COALESCE(v_user.is_verified, false) = true THEN
    RETURN jsonb_build_object('ok', true, 'already_verified', true, 'is_verified', true);
  END IF;

  IF EXISTS (SELECT 1 FROM public.orx_sovereign_tx_hashes WHERE tx_hash = v_clean_hash) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'TX_HASH_ALREADY_USED');
  END IF;

  INSERT INTO public.orx_sovereign_tx_hashes (tx_hash, tg_id, wallet_address, amount_nano)
  VALUES (v_clean_hash, p_tg_id, v_clean_wallet, p_amount_nano);

  UPDATE public.users
  SET
    is_verified = true,
    wallet_address = CASE WHEN COALESCE(trim(wallet_address), '') = '' AND length(v_clean_wallet) > 20 THEN v_clean_wallet ELSE wallet_address END,
    sovereign_tx_hash = v_clean_hash,
    sovereign_verified_at = now(),
    updated_at = now()
  WHERE tg_id = p_tg_id;

  INSERT INTO public.user_logs (tg_id, action_type, amount, details, created_at)
  VALUES (p_tg_id, 'sovereign_verification', 0.05, 'tx:' || v_clean_hash, now());

  RETURN jsonb_build_object(
    'ok', true,
    'is_verified', true,
    'tx_hash', v_clean_hash
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.orx_submit_withdrawal_atomic(
  p_tg_id bigint,
  p_gross numeric,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user public.users%ROWTYPE;
  v_existing public.withdrawals%ROWTYPE;
  v_clean_key text := NULLIF(trim(COALESCE(p_idempotency_key, '')), '');
  v_gross numeric(18, 6) := round(COALESCE(p_gross, 0)::numeric, 6);
  v_fee numeric(18, 6);
  v_net numeric(18, 6);
  v_new_balance numeric(18, 6);
  v_inserted public.withdrawals%ROWTYPE;
BEGIN
  IF v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.withdrawals
    WHERE tg_id = p_tg_id AND idempotency_key = v_clean_key
    LIMIT 1;
    IF FOUND THEN
      SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id;
      RETURN jsonb_build_object(
        'ok', true,
        'idempotent_replay', true,
        'withdrawal', to_jsonb(v_existing),
        'new_balance', COALESCE(v_user.balance, 0)
      );
    END IF;
  END IF;

  SELECT * INTO v_user FROM public.users WHERE tg_id = p_tg_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'USER_NOT_FOUND');
  END IF;

  IF COALESCE(trim(v_user.wallet_address), '') = '' OR COALESCE(v_user.is_verified, false) = false THEN
    RETURN jsonb_build_object('ok', false, 'code', 'SOVEREIGN_REQUIRED');
  END IF;

  IF v_gross < 10.00 OR v_gross > 200.00 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'WITHDRAW_OUT_OF_RANGE');
  END IF;

  IF COALESCE(v_user.balance, 0)::numeric(18, 6) < v_gross THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INSUFFICIENT_BALANCE');
  END IF;

  v_fee := round(v_gross * 0.05, 6);
  v_net := round(v_gross - v_fee, 6);
  v_new_balance := round(COALESCE(v_user.balance, 0)::numeric(18, 6) - v_gross, 6);

  UPDATE public.users
  SET balance = v_new_balance, updated_at = now()
  WHERE tg_id = p_tg_id;

  INSERT INTO public.withdrawals (
    tg_id,
    wallet_address,
    gross_amount,
    fee_amount,
    net_amount,
    status,
    notified,
    idempotency_key
  )
  VALUES (
    p_tg_id,
    v_user.wallet_address,
    v_gross,
    v_fee,
    v_net,
    'PENDING',
    false,
    v_clean_key
  )
  RETURNING * INTO v_inserted;

  INSERT INTO public.user_logs (tg_id, action_type, amount, details, created_at)
  VALUES (p_tg_id, 'withdrawal_request', v_gross, 'ref:' || COALESCE(v_inserted.reference_code, ''), now());

  RETURN jsonb_build_object(
    'ok', true,
    'withdrawal', to_jsonb(v_inserted),
    'new_balance', v_new_balance
  );
END;
$$;

-- Revoke public execution on all privileged RPCs; grant ONLY to service_role
REVOKE ALL ON FUNCTION public.claim_orx_notification_batch(integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_orx_notification_delivery(text, boolean, integer, bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_check_rate_limit(bigint, text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_record_risk_signal(bigint, text, integer, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_boot_or_sync_user(bigint, text, text, text, bigint, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_start_mining_atomic(bigint, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_claim_mining_atomic(bigint, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_claim_daily_checkin_atomic(bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_claim_ad_reward_atomic(bigint, text, text, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_verify_sovereign_atomic(bigint, text, text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.orx_submit_withdrawal_atomic(bigint, numeric, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_orx_notification_batch(integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_orx_notification_delivery(text, boolean, integer, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_check_rate_limit(bigint, text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_record_risk_signal(bigint, text, integer, text, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_boot_or_sync_user(bigint, text, text, text, bigint, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_start_mining_atomic(bigint, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_claim_mining_atomic(bigint, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_claim_daily_checkin_atomic(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_claim_ad_reward_atomic(bigint, text, text, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_verify_sovereign_atomic(bigint, text, text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.orx_submit_withdrawal_atomic(bigint, numeric, text) TO service_role;
