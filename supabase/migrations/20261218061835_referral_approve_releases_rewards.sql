CREATE OR REPLACE FUNCTION public.admin_referral_action(p_action text, p_args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE k text; v integer; r public.referrals; c record; lid bigint;
BEGIN
  IF NOT public.credit_is_exempt(auth.uid()) OR public.view_as_requested() THEN RAISE EXCEPTION 'admins only' USING errcode = '42501'; END IF;
  IF p_action = 'set_setting' THEN
    k := p_args->>'key'; v := (p_args->>'value')::integer;
    IF k NOT IN ('referral_enabled', 'referral_cash_rate_pct', 'referral_credit_rate_pct', 'referral_hold_days',
                 'referral_min_payout_cents', 'referral_window_days', 'referral_gift_credits') OR v IS NULL OR v < 0 THEN
      RAISE EXCEPTION 'bad setting';
    END IF;
    INSERT INTO public.credit_settings (key, value) VALUES (k, v) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
  ELSIF p_action = 'affiliate' THEN
    UPDATE public.referral_affiliates SET
      status = COALESCE(p_args->>'status', status),
      custom_cash_rate_pct = CASE WHEN (p_args->>'clear_rates')::boolean THEN NULL ELSE COALESCE((p_args->>'cash_rate')::integer, custom_cash_rate_pct) END,
      custom_credit_rate_pct = CASE WHEN (p_args->>'clear_rates')::boolean THEN NULL ELSE COALESCE((p_args->>'credit_rate')::integer, custom_credit_rate_pct) END,
      updated_at = now()
    WHERE user_id = (p_args->>'user_id')::uuid;
    IF p_args->>'status' = 'banned' THEN
      UPDATE public.referral_commissions SET status = 'void', reverse_reason = 'referrer banned', reversed_at = now()
       WHERE user_id = (p_args->>'user_id')::uuid AND status IN ('held', 'payable');
    END IF;
  ELSIF p_action = 'approve' THEN
    UPDATE public.referrals SET status = CASE WHEN first_paid_at IS NULL THEN 'trialing' ELSE 'active' END,
      reject_reason = NULL, updated_at = now()
    WHERE id = (p_args->>'referral_id')::uuid AND status = 'review'
    RETURNING * INTO r;
    IF FOUND AND r.first_paid_at IS NOT NULL THEN
      -- Approval releases what the review held back: credit rewards at once, and the invited
      -- member's gift. (Before 2026-12-18 these waited for the NEXT paid invoice, or forever.)
      FOR c IN SELECT id, user_id, credits, stripe_invoice_id FROM public.referral_commissions
                WHERE referral_id = r.id AND reward = 'credits' AND status = 'held' LOOP
        lid := public.grant_referral_credits(c.user_id, c.credits, 'ref:' || c.stripe_invoice_id);
        UPDATE public.referral_commissions SET status = 'credited', credit_ledger_id = lid WHERE id = c.id;
      END LOOP;
      v := public.referral_setting('referral_gift_credits', 50);
      IF r.gift_granted_at IS NULL AND r.referred_user_id IS NOT NULL AND v > 0 THEN
        PERFORM public.grant_referral_credits(r.referred_user_id, v, 'gift:' || r.id);
        UPDATE public.referrals SET gift_granted_at = now() WHERE id = r.id;
      END IF;
    END IF;
  ELSIF p_action = 'reject' THEN
    UPDATE public.referrals SET status = 'rejected', reject_reason = COALESCE(p_args->>'reason', 'rejected by admin'), updated_at = now()
    WHERE id = (p_args->>'referral_id')::uuid;
    UPDATE public.referral_commissions SET status = 'void', reverse_reason = 'referral rejected', reversed_at = now()
    WHERE referral_id = (p_args->>'referral_id')::uuid AND status IN ('held', 'payable');
  ELSE
    RAISE EXCEPTION 'unknown action';
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$function$

;
