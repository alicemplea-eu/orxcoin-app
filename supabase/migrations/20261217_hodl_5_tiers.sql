-- ============================================================================
-- ORXcoin ($ORX) - 5-Tier Daily HODL System Migration
-- Canonical Tiers: 10 / 25 / 50 / 100 / 250 $ORX (0.35% daily, 3 decimals)
-- Independent 24-hour rolling cooldown per tier per user
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.hodl_claim_cooldowns (
  tg_id bigint NOT NULL REFERENCES public.users(tg_id) ON DELETE CASCADE,
  tier_id text NOT NULL CHECK (tier_id IN ('hodl_10', 'hodl_25', 'hodl_50', 'hodl_100', 'hodl_250')),
  required_orx numeric(18, 6) NOT NULL,
  reward_orx numeric(18, 6) NOT NULL,
  wallet_address text,
  verified_wallet_balance numeric(18, 6) NOT NULL DEFAULT 0,
  last_claimed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tg_id, tier_id)
);

CREATE INDEX IF NOT EXISTS idx_hodl_claim_cooldowns_tg_claimed
  ON public.hodl_claim_cooldowns (tg_id, last_claimed_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_logs_tg_action_created
  ON public.user_logs (tg_id, action_type, created_at DESC);

ALTER TABLE public.hodl_claim_cooldowns ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hodl_claim_cooldowns FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_orx_hodl_task(
  p_tg_id bigint,
  p_tier_id text,
  p_wallet_address text,
  p_verified_orx_balance numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_required_orx numeric(18, 6);
  v_reward_orx numeric(18, 6);
  v_now timestamptz := now();
  v_cutoff timestamptz := v_now - interval '24 hours';
  v_current_balance numeric(18, 6);
  v_new_balance numeric(18, 6);
  v_table_claimed_at timestamptz;
  v_log_claimed_at timestamptz;
  v_last_claimed_at timestamptz;
BEGIN
  CASE p_tier_id
    WHEN 'hodl_10' THEN
      v_required_orx := 10;
      v_reward_orx := 0.035;
    WHEN 'hodl_25' THEN
      v_required_orx := 25;
      v_reward_orx := 0.088;
    WHEN 'hodl_50' THEN
      v_required_orx := 50;
      v_reward_orx := 0.175;
    WHEN 'hodl_100' THEN
      v_required_orx := 100;
      v_reward_orx := 0.350;
    WHEN 'hodl_250' THEN
      v_required_orx := 250;
      v_reward_orx := 0.875;
    ELSE
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'INVALID_TIER',
        'error', 'Unsupported HODL tier'
      );
  END CASE;

  IF p_wallet_address IS NULL OR length(trim(p_wallet_address)) <= 20 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'WALLET_NOT_CONNECTED',
      'error', 'Connected TON wallet required'
    );
  END IF;

  IF COALESCE(p_verified_orx_balance, 0) < v_required_orx THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INSUFFICIENT_HODL_BALANCE',
      'required_orx', v_required_orx,
      'verified_balance', COALESCE(p_verified_orx_balance, 0)
    );
  END IF;

  -- Lock user row to prevent concurrent race conditions on the same user
  SELECT COALESCE(balance, 0)::numeric(18, 6)
  INTO v_current_balance
  FROM public.users
  WHERE tg_id = p_tg_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'USER_NOT_FOUND',
      'error', 'User record does not exist'
    );
  END IF;

  -- Check both hodl_claim_cooldowns and canonical user_logs (ignores legacy hodl_1..5)
  SELECT last_claimed_at
  INTO v_table_claimed_at
  FROM public.hodl_claim_cooldowns
  WHERE tg_id = p_tg_id
    AND tier_id = p_tier_id;

  SELECT max(created_at)
  INTO v_log_claimed_at
  FROM public.user_logs
  WHERE tg_id = p_tg_id
    AND action_type = p_tier_id
    AND created_at > v_cutoff;

  v_last_claimed_at := GREATEST(v_table_claimed_at, v_log_claimed_at);

  IF v_last_claimed_at IS NOT NULL AND v_last_claimed_at > v_cutoff THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'HODL_COOLDOWN_ACTIVE',
      'tier_id', p_tier_id,
      'last_claimed_at', v_last_claimed_at,
      'next_available_at', v_last_claimed_at + interval '24 hours'
    );
  END IF;

  INSERT INTO public.hodl_claim_cooldowns (
    tg_id,
    tier_id,
    required_orx,
    reward_orx,
    wallet_address,
    verified_wallet_balance,
    last_claimed_at,
    updated_at
  )
  VALUES (
    p_tg_id,
    p_tier_id,
    v_required_orx,
    v_reward_orx,
    trim(p_wallet_address),
    p_verified_orx_balance,
    v_now,
    v_now
  )
  ON CONFLICT (tg_id, tier_id) DO UPDATE
  SET
    required_orx = EXCLUDED.required_orx,
    reward_orx = EXCLUDED.reward_orx,
    wallet_address = EXCLUDED.wallet_address,
    verified_wallet_balance = EXCLUDED.verified_wallet_balance,
    last_claimed_at = v_now,
    updated_at = v_now;

  v_new_balance := round(v_current_balance + v_reward_orx, 6);

  UPDATE public.users
  SET balance = v_new_balance
  WHERE tg_id = p_tg_id;

  INSERT INTO public.user_logs (tg_id, action_type, amount, created_at)
  VALUES (p_tg_id, p_tier_id, v_reward_orx, v_now);

  RETURN jsonb_build_object(
    'ok', true,
    'tier_id', p_tier_id,
    'required_orx', v_required_orx,
    'reward_orx', v_reward_orx,
    'new_balance', v_new_balance,
    'claimed_at', v_now,
    'next_available_at', v_now + interval '24 hours'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_orx_hodl_task(bigint, text, text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_orx_hodl_task(bigint, text, text, numeric) TO service_role;
