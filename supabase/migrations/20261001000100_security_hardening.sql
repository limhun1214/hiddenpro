-- =====================================================================
-- 2026-10-01 보안 강화 (운영 DB 점검 결과 발견된 권한 구멍 일괄 차단)
--
-- 선행: 20261001000000_free_quote_mode_daily_limit.sql
-- 실행: 파일 전체를 한 번에 실행 (단일 트랜잭션, 재실행 안전)
-- 되돌리기: database/rollback/20261001_security_hardening_rollback.sql
--
-- 발견된 문제 → 조치
--   1. users: 본인 행을 아무 컬럼이나 수정 가능 → 스스로 ADMIN 승격·정지 해제 가능
--        → 보호 트리거(역할은 CUSTOMER→PRO만, 정지·제재·추천 컬럼 본인 변경 금지, 가입 시 ADMIN 금지)
--   2. pro_profiles: 본인 행 수정 가능 → 캐시 잔액·평점·인증 여부 직접 조작 가능
--        → 보호 트리거(잔액·평점·리뷰 수·인증 컬럼은 서버 함수/관리자만)
--   3. admin_manage_cash(5개 인자 구버전): 관리자 검사 없음 / 6개 인자: p_admin_id 를 그대로 신뢰
--        → 구버전 실행 권한 회수, 신버전은 auth.uid() 가 ADMIN 인지 검사 + 입력 검증
--   4. request_payout: 본인 확인 없음 → 타인 캐시 출금 신청 가능
--        → auth.uid() 본인 확인 + 결제 비활성(payment_enabled=0) 기간 출금 차단 + 직접 INSERT 정책 제거
--   5. 추천인·쿠폰(process_referral_reward, redeem_coupon, get_referrer_user_id, get_my_referrals)
--        → 프로그램 폐기: referral_enabled = 0 + 일반 사용자 실행 권한 회수
--   6. RLS 꺼진 테이블: notifications(타인 알림 열람·삭제 가능), categories / legal_documents /
--      support_pages / support_categories / banned_keywords(누구나 수정·삭제 가능),
--      backup_*_temp 13개(채팅·캐시 백업 누구나 열람)
--        → RLS 활성화 + 최소 권한 정책
--   7. 모든 SECURITY DEFINER 금융 함수가 비로그인(anon)에게도 실행 허용 → anon 회수
-- =====================================================================

BEGIN;

-- ─────────────────────────────────────────────────────────────────────
-- 0. 백업 (되돌리기용) — 선행 마이그레이션의 db_function_backups 사용
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO public.db_function_backups (function_name, identity_args, definition, reason)
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid),
       pg_get_functiondef(p.oid),
       '2026-10-01 security_hardening'
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('admin_manage_cash', 'request_payout')
  AND NOT EXISTS (
    SELECT 1 FROM public.db_function_backups b
    WHERE b.reason = '2026-10-01 security_hardening'
      AND b.function_name = p.proname
      AND b.identity_args = pg_get_function_identity_arguments(p.oid)
  );

-- 클라이언트(브라우저) 직접 요청 여부: PostgREST 로 들어온 요청은 anon/authenticated 역할로 실행된다.
-- SECURITY DEFINER 함수·service_role·SQL Editor 는 다른 역할이므로 보호 트리거를 통과한다.
CREATE OR REPLACE FUNCTION public.is_client_request()
RETURNS BOOLEAN
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT current_user IN ('anon', 'authenticated');
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 1. users 보호 트리거
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.guard_users_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT;
BEGIN
  -- 서버 함수·다른 트리거 내부·service_role 은 통과
  IF NOT is_client_request() OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  v_caller_role := UPPER(COALESCE(get_user_role(auth.uid()), ''));

  IF v_caller_role = 'ADMIN' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role::text NOT IN ('CUSTOMER', 'PRO') THEN
      RAISE EXCEPTION '[FORBIDDEN_ROLE] 가입 시 선택할 수 없는 역할입니다.';
    END IF;
    NEW.status            := 'ACTIVE';
    NEW.suspension_reason := NULL;
    NEW.suspension_type   := NULL;
    NEW.suspended_until   := NULL;
    NEW.is_flagged        := false;
    NEW.flagged_at        := NULL;
    NEW.admin_level       := NULL;
    NEW.referred_by       := NULL; -- 추천인 프로그램 폐기
    RETURN NEW;
  END IF;

  -- UPDATE: 운영 관리자(ADMIN_OPERATION)가 타인 계정을 처리하는 경우
  IF v_caller_role = 'ADMIN_OPERATION' AND OLD.user_id IS DISTINCT FROM auth.uid() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.admin_level IS DISTINCT FROM OLD.admin_level THEN
      RAISE EXCEPTION '[FORBIDDEN] 역할 변경은 최고 관리자만 할 수 있습니다.';
    END IF;
    IF OLD.role::text IN ('ADMIN', 'ADMIN_OPERATION', 'ADMIN_VIEWER') THEN
      RAISE EXCEPTION '[FORBIDDEN] 관리자 계정은 최고 관리자만 변경할 수 있습니다.';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: 본인 계정
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION '[FORBIDDEN] 계정 ID는 변경할 수 없습니다.';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT (OLD.role::text = 'CUSTOMER' AND NEW.role::text = 'PRO') THEN
    RAISE EXCEPTION '[FORBIDDEN_ROLE] 역할을 변경할 수 없습니다.';
  END IF;

  -- 상태: 탈퇴(ACTIVE→DELETED)와 재가입(DELETED→ACTIVE)만 본인 허용. 정지 상태는 본인이 못 바꿈
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (
       (OLD.status::text = 'ACTIVE'  AND NEW.status::text = 'DELETED') OR
       (OLD.status::text = 'DELETED' AND NEW.status::text = 'ACTIVE')
     ) THEN
    RAISE EXCEPTION '[FORBIDDEN] 계정 상태를 변경할 수 없습니다.';
  END IF;

  IF NEW.suspension_reason  IS DISTINCT FROM OLD.suspension_reason
     OR NEW.suspension_type IS DISTINCT FROM OLD.suspension_type
     OR NEW.suspended_until IS DISTINCT FROM OLD.suspended_until
     OR NEW.is_flagged      IS DISTINCT FROM OLD.is_flagged
     OR NEW.flagged_at      IS DISTINCT FROM OLD.flagged_at
     OR NEW.consecutive_noshow IS DISTINCT FROM OLD.consecutive_noshow
     OR NEW.total_noshow    IS DISTINCT FROM OLD.total_noshow
     OR NEW.admin_level     IS DISTINCT FROM OLD.admin_level
     OR NEW.referral_code   IS DISTINCT FROM OLD.referral_code
     OR NEW.referred_by     IS DISTINCT FROM OLD.referred_by THEN
    RAISE EXCEPTION '[FORBIDDEN] 본인이 변경할 수 없는 항목이 포함되어 있습니다.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_users_protected_columns ON public.users;
CREATE TRIGGER trg_guard_users_protected_columns
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_users_protected_columns();

-- ─────────────────────────────────────────────────────────────────────
-- 2. pro_profiles 보호 트리거 (잔액·평점·인증은 서버 함수/관리자만)
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.guard_pro_profiles_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT is_client_request() OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF UPPER(COALESCE(get_user_role(auth.uid()), '')) IN ('ADMIN', 'ADMIN_OPERATION') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF COALESCE(NEW.current_cash, 0) <> 0
       OR COALESCE(NEW.bonus_cash, 0) <> 0
       OR COALESCE(NEW.average_rating, 0) <> 0
       OR COALESCE(NEW.review_count, 0) <> 0
       OR COALESCE(NEW.is_verified, false)
       OR NEW.bonus_expires_at IS NOT NULL THEN
      RAISE EXCEPTION '[FORBIDDEN] 잔액·평점·인증 항목은 직접 설정할 수 없습니다.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.pro_id           IS DISTINCT FROM OLD.pro_id
     OR NEW.current_cash  IS DISTINCT FROM OLD.current_cash
     OR NEW.bonus_cash    IS DISTINCT FROM OLD.bonus_cash
     OR NEW.bonus_expires_at IS DISTINCT FROM OLD.bonus_expires_at
     OR NEW.average_rating IS DISTINCT FROM OLD.average_rating
     OR NEW.review_count  IS DISTINCT FROM OLD.review_count
     OR NEW.is_verified   IS DISTINCT FROM OLD.is_verified THEN
    RAISE EXCEPTION '[FORBIDDEN] 잔액·평점·인증 항목은 직접 변경할 수 없습니다.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_pro_profiles_protected_columns ON public.pro_profiles;
CREATE TRIGGER trg_guard_pro_profiles_protected_columns
  BEFORE INSERT OR UPDATE ON public.pro_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_pro_profiles_protected_columns();

-- ─────────────────────────────────────────────────────────────────────
-- 3. 관리자 캐시 지급/차감
-- ─────────────────────────────────────────────────────────────────────
-- 3-1. 5개 인자 구버전(관리자 검사 없음): 앱에서 사용하지 않음 → 일반 사용자 실행 금지
REVOKE ALL ON FUNCTION public.admin_manage_cash(uuid, uuid, numeric, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_cash(uuid, uuid, numeric, text, text) TO service_role;

-- 3-2. 6개 인자(관리자 화면 사용): 호출자 본인이 ADMIN 인지 검사 + 입력 검증 추가, 나머지 로직 동일
CREATE OR REPLACE FUNCTION public.admin_manage_cash(
  p_admin_id uuid, p_target_pro_id uuid, p_amount integer, p_tx_type text, p_cash_type text,
  p_description text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_claims_role  TEXT := COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  v_admin_role   TEXT;
  v_current_cash INTEGER;
  v_bonus_cash   INTEGER;
  v_new_balance  INTEGER;
  v_final_tx_type TEXT;
  v_final_desc   TEXT;
  v_expiry_days  INTEGER;
  v_result       JSONB;
BEGIN
  -- 권한 검증: 파라미터가 아니라 실제 로그인 사용자 기준
  IF v_claims_role <> 'service_role' THEN
    IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_admin_id THEN
      RAISE EXCEPTION '[FORBIDDEN] 권한 없음';
    END IF;
  END IF;
  SELECT role INTO v_admin_role FROM users WHERE user_id = p_admin_id;
  IF v_admin_role IS NULL OR UPPER(v_admin_role) != 'ADMIN' THEN
    RAISE EXCEPTION '[FORBIDDEN] 권한 없음';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION '[INVALID_VALUE] 금액은 0보다 커야 합니다.';
  END IF;
  IF p_tx_type NOT IN ('ADMIN_CHARGE', 'ADMIN_REFUND') THEN
    RAISE EXCEPTION '[INVALID_VALUE] 허용되지 않은 거래 유형입니다: %', p_tx_type;
  END IF;
  IF p_cash_type NOT IN ('REAL', 'BONUS') THEN
    RAISE EXCEPTION '[INVALID_VALUE] 허용되지 않은 캐시 유형입니다: %', p_cash_type;
  END IF;

  -- 잔액 조회 (행 잠금)
  SELECT current_cash, COALESCE(bonus_cash, 0)
  INTO v_current_cash, v_bonus_cash
  FROM pro_profiles
  WHERE pro_id = p_target_pro_id
  FOR UPDATE;

  IF v_current_cash IS NULL THEN
    RAISE EXCEPTION '대상 고수를 찾을 수 없습니다.';
  END IF;

  IF p_cash_type = 'BONUS' THEN
    IF p_tx_type = 'ADMIN_CHARGE' THEN
      v_new_balance   := v_bonus_cash + p_amount;
      v_final_tx_type := 'ADMIN_BONUS_CHARGE';

      SELECT COALESCE(
        (SELECT value::integer FROM platform_settings WHERE key = 'bonus_expiry_days'), 30
      ) INTO v_expiry_days;

      UPDATE pro_profiles
      SET bonus_cash       = v_new_balance,
          bonus_expires_at = NOW() + (v_expiry_days || ' days')::INTERVAL
      WHERE pro_id = p_target_pro_id;
    ELSE
      v_new_balance   := v_bonus_cash - p_amount;
      v_final_tx_type := 'ADMIN_BONUS_REFUND';
      IF v_new_balance < 0 THEN
        RAISE EXCEPTION '차감 후 보너스 잔액이 0 미만이 됩니다.';
      END IF;
      UPDATE pro_profiles SET bonus_cash = v_new_balance WHERE pro_id = p_target_pro_id;
    END IF;
  ELSE
    IF p_tx_type = 'ADMIN_CHARGE' THEN
      v_new_balance   := v_current_cash + p_amount;
      v_final_tx_type := 'ADMIN_CHARGE';
    ELSE
      v_new_balance   := v_current_cash - p_amount;
      v_final_tx_type := 'ADMIN_REFUND';
    END IF;
    IF v_new_balance < 0 THEN
      RAISE EXCEPTION '차감 후 잔액이 0 미만이 됩니다.';
    END IF;
    UPDATE pro_profiles SET current_cash = v_new_balance WHERE pro_id = p_target_pro_id;
  END IF;

  v_final_desc := COALESCE(NULLIF(p_description, ''),
    CASE
      WHEN v_final_tx_type = 'ADMIN_CHARGE'       THEN '관리자 수동 충전'
      WHEN v_final_tx_type = 'ADMIN_REFUND'       THEN '관리자 수동 환불/차감'
      WHEN v_final_tx_type = 'ADMIN_BONUS_CHARGE' THEN '관리자 보너스 캐시 지급 (유효기간 ' || v_expiry_days || '일)'
      WHEN v_final_tx_type = 'ADMIN_BONUS_REFUND' THEN '관리자 보너스 캐시 차감'
    END
  );

  INSERT INTO cash_ledger (pro_id, tx_type, amount, balance_snapshot, description)
  VALUES (
    p_target_pro_id,
    v_final_tx_type::tx_type,
    CASE WHEN p_tx_type = 'ADMIN_CHARGE' THEN p_amount ELSE -p_amount END,
    CASE WHEN p_cash_type = 'BONUS' THEN v_current_cash + v_new_balance
         ELSE v_new_balance + v_bonus_cash END,
    v_final_desc
  );

  v_result := jsonb_build_object(
    'success',          true,
    'pro_id',           p_target_pro_id,
    'tx_type',          v_final_tx_type,
    'cash_type',        p_cash_type,
    'amount',           p_amount,
    'previous_balance', CASE WHEN p_cash_type = 'BONUS' THEN v_bonus_cash ELSE v_current_cash END,
    'new_balance',      v_new_balance,
    'description',      v_final_desc
  );
  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_manage_cash(uuid, uuid, integer, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manage_cash(uuid, uuid, integer, text, text, text) TO authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────
-- 4. 출금 신청: 본인 확인 + 결제 비활성 기간 차단
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.request_payout(
  p_pro_id uuid, p_amount integer, p_bank_name text, p_account_number text, p_account_holder text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_claims_role     TEXT := COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  v_current_cash    INTEGER;
  v_last_charge_at  TIMESTAMP WITH TIME ZONE;
  v_hold_days       INTEGER := 7;
  v_payout_id       UUID;
  v_status          TEXT;
  v_hold_reason     TEXT;
BEGIN
  IF v_claims_role <> 'service_role' AND (auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_pro_id) THEN
    RAISE EXCEPTION '[NOT_OWNER] 본인 계정으로만 출금을 신청할 수 있습니다.';
  END IF;
  IF COALESCE((SELECT value FROM platform_settings WHERE key = 'payment_enabled'), 0) <> 1 THEN
    RAISE EXCEPTION '[PAYOUT_DISABLED] 현재 출금 신청을 받지 않습니다.';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION '[INVALID_VALUE] 출금 금액은 0보다 커야 합니다.';
  END IF;

  SELECT current_cash INTO v_current_cash
  FROM pro_profiles WHERE pro_id = p_pro_id
  FOR UPDATE;

  IF v_current_cash IS NULL THEN
    RAISE EXCEPTION '고수 프로필을 찾을 수 없습니다.';
  END IF;

  IF v_current_cash < p_amount THEN
    RAISE EXCEPTION '출금 가능 잔액이 부족합니다. (보유: %, 신청: %)', v_current_cash, p_amount;
  END IF;

  IF EXISTS (SELECT 1 FROM payout_requests WHERE pro_id = p_pro_id AND status = 'PENDING') THEN
    RAISE EXCEPTION '이미 처리 중인 출금 신청이 있습니다.';
  END IF;

  SELECT MAX(created_at) INTO v_last_charge_at
  FROM cash_ledger
  WHERE pro_id = p_pro_id AND tx_type IN ('CHARGE', 'ADMIN_CHARGE');

  IF v_last_charge_at IS NOT NULL
     AND v_last_charge_at > NOW() - (v_hold_days || ' days')::INTERVAL THEN
    v_status      := 'HELD';
    v_hold_reason := '최근 충전일(' || TO_CHAR(v_last_charge_at, 'YYYY-MM-DD') ||
                     ')로부터 ' || v_hold_days || '일 미경과. ' ||
                     TO_CHAR(v_last_charge_at + (v_hold_days || ' days')::INTERVAL, 'YYYY-MM-DD') ||
                     ' 이후 승인 가능.';
  ELSE
    v_status := 'PENDING';
  END IF;

  INSERT INTO payout_requests (
    pro_id, amount, status, bank_name, account_number, account_holder, hold_reason, requested_at
  ) VALUES (
    p_pro_id, p_amount, v_status, p_bank_name, p_account_number, p_account_holder, v_hold_reason, NOW()
  )
  RETURNING id INTO v_payout_id;

  RETURN jsonb_build_object(
    'success', true, 'payout_id', v_payout_id, 'status', v_status,
    'hold_reason', v_hold_reason, 'amount', p_amount
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.request_payout(uuid, integer, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_payout(uuid, integer, text, text, text) TO authenticated, service_role;

-- 출금 신청은 위 함수로만 (직접 INSERT 시 잔액·보류 검사를 우회할 수 있었음)
DROP POLICY IF EXISTS "pro_insert_own_payout" ON public.payout_requests;

-- ─────────────────────────────────────────────────────────────────────
-- 5. 추천인·쿠폰 프로그램 폐기
-- ─────────────────────────────────────────────────────────────────────
UPDATE platform_settings SET value = 0, updated_at = NOW() WHERE key = 'referral_enabled';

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
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────────────
-- 6. RLS 꺼진 테이블 보호
-- ─────────────────────────────────────────────────────────────────────
-- 6-1. 알림: 본인 것만 조회·읽음·삭제, 발신자는 본인으로만 기록
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR UPPER(COALESCE(get_user_role(auth.uid()), '')) IN ('ADMIN', 'ADMIN_OPERATION', 'ADMIN_VIEWER')
  );

DROP POLICY IF EXISTS "notifications_insert_as_sender" ON public.notifications;
CREATE POLICY "notifications_insert_as_sender" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (sender_id IS NULL OR sender_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR UPPER(COALESCE(get_user_role(auth.uid()), '')) = 'ADMIN');

REVOKE ALL ON public.notifications FROM anon;

-- 6-2. 공개 콘텐츠: 누구나 읽기, 최고 관리자만 쓰기
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['categories', 'legal_documents', 'support_pages', 'support_categories', 'banned_keywords']
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      CONTINUE;
    END IF;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_public_read', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)',
                   t || '_public_read', t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_write', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated '
      'USING (UPPER(COALESCE(get_user_role(auth.uid()), '''')) = ''ADMIN'') '
      'WITH CHECK (UPPER(COALESCE(get_user_role(auth.uid()), '''')) = ''ADMIN'')',
      t || '_admin_write', t);

    EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon', t);
  END LOOP;
END $$;

-- 6-3. 과거 백업 테이블: 앱에서 읽지 않음 → 일반 사용자 접근 완전 차단
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'backup\_%\_temp'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.relname);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', r.relname);
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────────────
-- 7. 금융·관리 함수: 비로그인(anon) 실행 금지
-- ─────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('refund_unread_quotes', 'reset_test_transaction_data')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', r.sig);
  END LOOP;
END $$;

-- 미열람 환급은 요청서 마감 트리거가 서버에서 호출 → 일반 사용자가 직접 부를 이유 없음
REVOKE EXECUTE ON FUNCTION public.refund_unread_quotes(uuid) FROM authenticated;

COMMIT;

-- 결과 확인
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
  AND c.relname IN ('notifications', 'categories', 'legal_documents', 'support_pages',
                    'support_categories', 'banned_keywords', 'users', 'pro_profiles')
ORDER BY 1;
