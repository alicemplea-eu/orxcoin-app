-- ============================================================================
-- ORXcoin ($ORX) - Smart Dual-Channel Notification System Migration
-- Channels: Web Push (VAPID) + Telegram Bot API (hyper-worker Edge Function)
-- Safe & Idempotent: Preserves all existing mining, referral & wallet tables
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Notification preference columns & mining-due index on public.users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS push_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS tg_notify_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notifications_updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_users_mining_due
  ON public.users (mining_end)
  WHERE mining_end > 0 AND notified = false;

-- 2. Reference code & failure reason columns on public.withdrawals
ALTER TABLE public.withdrawals
  ADD COLUMN IF NOT EXISTS reference_code text,
  ADD COLUMN IF NOT EXISTS failure_reason text,
  ADD COLUMN IF NOT EXISTS tx_ref text,
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz;

UPDATE public.withdrawals
SET reference_code = 'ORX-' || upper(substr(replace(id::text, '-', ''), 1, 8))
WHERE reference_code IS NULL;

-- 3. Web Push subscriptions table (multiple devices per user supported)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tg_id bigint NOT NULL REFERENCES public.users(tg_id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  platform text,
  is_active boolean NOT NULL DEFAULT true,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_tg_active
  ON public.push_subscriptions (tg_id, is_active);

-- 4. Idempotent notification events queue / audit table
CREATE TABLE IF NOT EXISTS public.notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  event_type text NOT NULL CHECK (
    event_type IN (
      'mining_completed',
      'referral_new',
      'referral_unverified',
      'referral_verified',
      'withdrawal_pending',
      'withdrawal_completed',
      'withdrawal_rejected',
      'withdrawal_failed'
    )
  ),
  tg_id bigint NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'PENDING',
  push_sent_count integer NOT NULL DEFAULT 0,
  tg_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_notification_events_tg_created
  ON public.notification_events (tg_id, created_at DESC);

-- 5. Technical delivery logs per channel (Telegram & Web Push)
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL,
  event_type text NOT NULL,
  tg_id bigint NOT NULL,
  channel text NOT NULL CHECK (channel IN ('telegram', 'web_push')),
  endpoint text,
  success boolean NOT NULL,
  http_status integer,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_logs_event_key
  ON public.notification_logs (event_key);

-- 6. Internal worker configuration table (stores URL + internal trigger secret)
CREATE TABLE IF NOT EXISTS public.orx_internal_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.orx_internal_settings (key, value)
VALUES (
  'hyper_worker_url',
  'https://ijsempvvoalvngmutjzf.supabase.co/functions/v1/hyper-worker'
)
ON CONFLICT (key) DO NOTHING;

-- 7. Strict Row Level Security (prevent anon/client reads or spoofing)
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orx_internal_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.push_subscriptions FROM anon, authenticated;
REVOKE ALL ON public.notification_events FROM anon, authenticated;
REVOKE ALL ON public.notification_logs FROM anon, authenticated;
REVOKE ALL ON public.orx_internal_settings FROM anon, authenticated;

-- 8. Helper to enqueue idempotent events & notify hyper-worker via pg_net (if enabled)
CREATE OR REPLACE FUNCTION public.dispatch_orx_notification_event(
  p_event_key text,
  p_event_type text,
  p_tg_id bigint,
  p_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_worker_url text;
  v_internal_secret text;
  v_inserted_id uuid;
BEGIN
  IF p_tg_id IS NULL OR p_event_key IS NULL OR p_event_type IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.notification_events (event_key, event_type, tg_id, payload)
  VALUES (p_event_key, p_event_type, p_tg_id, COALESCE(p_payload, '{}'::jsonb))
  ON CONFLICT (event_key) DO NOTHING
  RETURNING id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    RETURN;
  END IF;

  SELECT value INTO v_worker_url
  FROM public.orx_internal_settings
  WHERE key = 'hyper_worker_url';

  SELECT value INTO v_internal_secret
  FROM public.orx_internal_settings
  WHERE key = 'internal_cron_secret';

  IF v_worker_url IS NOT NULL AND v_internal_secret IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_namespace WHERE nspname = 'net'
  ) THEN
    PERFORM net.http_post(
      url := v_worker_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-orx-internal-secret', v_internal_secret
      ),
      body := jsonb_build_object(
        'action', 'process_db_event',
        'event_key', p_event_key
      )
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Never block user registration, verification, or withdrawals on push dispatch failure
    NULL;
END;
$$;

-- 9. Referral triggers:
--    (a) New user inserted with referred_by -> notify referrer (new referral + unverified reminder)
CREATE OR REPLACE FUNCTION public.trg_fn_orx_referral_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref_id bigint;
  v_display text;
BEGIN
  v_ref_id := NEW.referred_by;
  IF v_ref_id IS NULL OR v_ref_id = NEW.tg_id THEN
    RETURN NEW;
  END IF;

  v_display := COALESCE(NULLIF(NEW.nickname, ''), NULLIF('@' || NULLIF(NEW.username, ''), '@'), 'Miner #' || NEW.tg_id::text);

  PERFORM public.dispatch_orx_notification_event(
    'ref_new:' || v_ref_id::text || ':' || NEW.tg_id::text,
    'referral_new',
    v_ref_id,
    jsonb_build_object('referred_tg_id', NEW.tg_id, 'referred_name', v_display)
  );

  IF COALESCE(NEW.is_verified, false) = false THEN
    PERFORM public.dispatch_orx_notification_event(
      'ref_unverified:' || v_ref_id::text || ':' || NEW.tg_id::text,
      'referral_unverified',
      v_ref_id,
      jsonb_build_object('referred_tg_id', NEW.tg_id, 'referred_name', v_display)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orx_referral_insert ON public.users;
CREATE TRIGGER trg_orx_referral_insert
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_orx_referral_insert();

--    (b) Referral verification completed (is_verified false -> true)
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
  v_ref_id := NEW.referred_by;
  IF v_ref_id IS NULL OR v_ref_id = NEW.tg_id THEN
    RETURN NEW;
  END IF;

  IF COALESCE(OLD.is_verified, false) = false AND NEW.is_verified = true THEN
    v_display := COALESCE(NULLIF(NEW.nickname, ''), NULLIF('@' || NULLIF(NEW.username, ''), '@'), 'Miner #' || NEW.tg_id::text);
    PERFORM public.dispatch_orx_notification_event(
      'ref_verified:' || v_ref_id::text || ':' || NEW.tg_id::text,
      'referral_verified',
      v_ref_id,
      jsonb_build_object('referred_tg_id', NEW.tg_id, 'referred_name', v_display)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orx_referral_verified ON public.users;
CREATE TRIGGER trg_orx_referral_verified
  AFTER UPDATE OF is_verified ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_orx_referral_verified();

-- 10. Withdrawal triggers:
--     (a) Assign reference_code BEFORE INSERT if missing
CREATE OR REPLACE FUNCTION public.trg_fn_orx_withdrawal_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.reference_code IS NULL OR length(trim(NEW.reference_code)) = 0 THEN
    NEW.reference_code := 'ORX-' || upper(substr(replace(COALESCE(NEW.id, gen_random_uuid())::text, '-', ''), 1, 8));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orx_withdrawal_before_insert ON public.withdrawals;
CREATE TRIGGER trg_orx_withdrawal_before_insert
  BEFORE INSERT ON public.withdrawals
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_orx_withdrawal_before_insert();

--     (b) AFTER INSERT / UPDATE OF status -> strict state mapping
--         NOTE: 'APPROVED' does NOT trigger withdrawal_completed; only actual execution
--         ('COMPLETED', 'CONFIRMED', 'SUCCESS') triggers withdrawal_completed.
CREATE OR REPLACE FUNCTION public.trg_fn_orx_withdrawal_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
  v_old_status text;
  v_payload jsonb;
BEGIN
  v_status := upper(COALESCE(NEW.status, 'PENDING'));
  v_old_status := CASE WHEN TG_OP = 'UPDATE' THEN upper(COALESCE(OLD.status, '')) ELSE '' END;

  IF TG_OP = 'UPDATE' AND v_status = v_old_status THEN
    RETURN NEW;
  END IF;

  v_payload := jsonb_build_object(
    'withdrawal_id', NEW.id,
    'reference_code', COALESCE(NEW.reference_code, 'ORX-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 8))),
    'gross_amount', NEW.gross_amount,
    'net_amount', NEW.net_amount,
    'status', v_status,
    'failure_reason', COALESCE(NEW.failure_reason, ''),
    'tx_ref', COALESCE(NEW.tx_ref, '')
  );

  IF v_status = 'PENDING' AND TG_OP = 'INSERT' THEN
    PERFORM public.dispatch_orx_notification_event(
      'wd_pending:' || NEW.id::text,
      'withdrawal_pending',
      NEW.tg_id,
      v_payload
    );
  ELSIF v_status IN ('COMPLETED', 'CONFIRMED', 'SUCCESS') THEN
    PERFORM public.dispatch_orx_notification_event(
      'wd_completed:' || NEW.id::text,
      'withdrawal_completed',
      NEW.tg_id,
      v_payload
    );
  ELSIF v_status IN ('REJECTED', 'CANCELLED') THEN
    PERFORM public.dispatch_orx_notification_event(
      'wd_rejected:' || NEW.id::text,
      'withdrawal_rejected',
      NEW.tg_id,
      v_payload
    );
  ELSIF v_status IN ('FAILED', 'ERROR') THEN
    PERFORM public.dispatch_orx_notification_event(
      'wd_failed:' || NEW.id::text,
      'withdrawal_failed',
      NEW.tg_id,
      v_payload
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orx_withdrawal_status ON public.withdrawals;
CREATE TRIGGER trg_orx_withdrawal_status
  AFTER INSERT OR UPDATE OF status ON public.withdrawals
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_orx_withdrawal_status();

-- 11. 1-minute Cron Job to scan finished 8h mining sessions server-side
--     Requires pg_cron + pg_net extensions enabled AND internal_cron_secret stored in orx_internal_settings.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    PERFORM cron.unschedule('orx-mining-completion-notifier')
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'orx-mining-completion-notifier');

    PERFORM cron.schedule(
      'orx-mining-completion-notifier',
      '* * * * *',
      $cron$
        SELECT net.http_post(
          url := (SELECT value FROM public.orx_internal_settings WHERE key = 'hyper_worker_url'),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'x-orx-internal-secret', (SELECT value FROM public.orx_internal_settings WHERE key = 'internal_cron_secret')
          ),
          body := '{"action":"cron_check_mining_completed"}'::jsonb
        );
      $cron$
    );
  END IF;
END;
$$;
