-- =====================================================================
-- [되돌리기 전용] 20261001000100_security_hardening.sql 원복
-- ⚠️ 문제가 생겼을 때만 실행하세요. (보안 구멍이 다시 열립니다)
-- =====================================================================

BEGIN;

DROP TRIGGER IF EXISTS trg_guard_users_protected_columns ON public.users;
DROP TRIGGER IF EXISTS trg_guard_pro_profiles_protected_columns ON public.pro_profiles;

-- admin_manage_cash(6개 인자), request_payout 원래 정의 복원
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT definition FROM public.db_function_backups
    WHERE reason = '2026-10-01 security_hardening'
      AND function_name IN ('admin_manage_cash', 'request_payout')
    ORDER BY id
  LOOP
    EXECUTE r.definition;
  END LOOP;
END $$;

GRANT EXECUTE ON FUNCTION public.admin_manage_cash(uuid, uuid, numeric, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_cash(uuid, uuid, integer, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_payout(uuid, integer, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_unread_quotes(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_test_transaction_data() TO anon, authenticated;

CREATE POLICY "pro_insert_own_payout" ON public.payout_requests
  FOR INSERT WITH CHECK (pro_id = auth.uid());

-- 추천인 재개 (원할 때만 아래 두 블록 실행)
-- UPDATE platform_settings SET value = 1 WHERE key = 'referral_enabled';
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('process_referral_reward', 'redeem_coupon', 'get_referrer_user_id', 'get_my_referrals')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', r.sig);
  END LOOP;
END $$;

ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
GRANT ALL ON public.notifications TO anon;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['categories', 'legal_documents', 'support_pages', 'support_categories', 'banned_keywords']
  LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t);
      EXECUTE format('GRANT INSERT, UPDATE, DELETE ON public.%I TO anon', t);
    END IF;
  END LOOP;
END $$;

COMMIT;
