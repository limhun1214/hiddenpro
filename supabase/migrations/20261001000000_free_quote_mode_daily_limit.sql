-- =====================================================================
-- 2026-10-01 무료 견적 운영(1단계) + 고수 하루 견적 한도 + 유료 전환 대비
--
-- 실행: Supabase SQL Editor에서 이 파일 "전체"를 한 번에 실행하세요.
--       (BEGIN/COMMIT 단일 트랜잭션 — 중간 실패 시 아무것도 바뀌지 않음, 재실행 안전)
-- 배포 순서: ① 이 SQL 실행 → ② 프론트엔드 배포
-- 되돌리기: database/rollback/20261001_free_quote_mode_rollback.sql
--
-- 변경 요약
--   1. platform_settings 신규 키
--        quote_free_mode   = 1  (1: 견적 무료, 0: 유료 과금)
--        daily_quote_limit = 10 (고수 1명 하루 견적 수, 필리핀 시간 자정 초기화, 0 = 무제한)
--        payment_enabled   = 0  (1: 고수 앱에 충전 화면 노출 — 결제 연동 전까지 0)
--   2. send_quote_and_deduct_cash 재작성
--        - 견적 비용을 서버가 직접 산정 (앱이 보낸 p_deduct_amount 는 무시, 하위호환용으로만 유지)
--        - 로그인 본인 확인, 정지 계정 차단, 중복 발송·48시간 마감·정원·하루 한도 검사
--        - 오류 메시지 앞에 [코드] 부여 → 앱이 코드로 안내 문구를 고른다
--   3. get_quote_send_status: 고수 화면용 (비용·무료 여부·오늘 남은 견적·잔액) 단일 조회
--   4. admin_get_quote_usage_today: 관리자 화면용 오늘 견적 현황
--   5. update_platform_setting: 관리자 권한 검사·값 검증·변경 이력 기록 추가
--        (기존 함수는 권한 검사가 없어 누구나 견적 비용을 바꿀 수 있었음)
--   6. charge_pro_cash: 일반 사용자 실행 권한 회수 (가상 충전으로 캐시를 만들 수 있던 구멍)
--   7. 기존 함수 정의 백업 테이블(db_function_backups), 설정 변경 이력(platform_settings_history)
-- =====================================================================

BEGIN;

-- ─────────────────────────────────────────────────────────────────────
-- 0. 사전 점검: 이 SQL이 참조하는 컬럼이 실제 DB에 모두 있는지 확인
-- ─────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_missing TEXT := '';
  r RECORD;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('platform_settings', 'key'), ('platform_settings', 'value'),
      ('platform_settings', 'description'), ('platform_settings', 'updated_at'),
      ('pro_profiles', 'pro_id'), ('pro_profiles', 'current_cash'), ('pro_profiles', 'bonus_cash'),
      ('match_requests', 'request_id'), ('match_requests', 'status'), ('match_requests', 'quote_count'),
      ('match_requests', 'category_id'), ('match_requests', 'created_at'),
      ('match_quotes', 'quote_id'), ('match_quotes', 'request_id'), ('match_quotes', 'pro_id'),
      ('match_quotes', 'cost_deducted'), ('match_quotes', 'created_at'), ('match_quotes', 'is_read'),
      ('match_quotes', 'is_matched'), ('match_quotes', 'price'), ('match_quotes', 'description'),
      ('match_quotes', 'image_url'),
      ('categories', 'id'), ('categories', 'base_price'),
      ('cash_ledger', 'pro_id'), ('cash_ledger', 'tx_type'), ('cash_ledger', 'amount'),
      ('cash_ledger', 'balance_snapshot'), ('cash_ledger', 'reference_id'),
      ('users', 'user_id'), ('users', 'role'), ('users', 'status'), ('users', 'suspended_until')
    ) AS t(tbl, col)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = r.tbl AND column_name = r.col
    ) THEN
      v_missing := v_missing || r.tbl || '.' || r.col || ' ';
    END IF;
  END LOOP;

  IF v_missing <> '' THEN
    RAISE EXCEPTION '사전 점검 실패 — 다음 컬럼이 없습니다: %. 아무것도 변경되지 않았습니다.', v_missing;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────
-- 1. 기존 함수 정의 백업 (되돌리기용)
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.db_function_backups (
  id            BIGSERIAL PRIMARY KEY,
  function_name TEXT        NOT NULL,
  identity_args TEXT        NOT NULL,
  definition    TEXT        NOT NULL,
  reason        TEXT,
  backed_up_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.db_function_backups ENABLE ROW LEVEL SECURITY; -- 정책 없음 = 일반 사용자 접근 불가
REVOKE ALL ON public.db_function_backups FROM anon, authenticated;

INSERT INTO public.db_function_backups (function_name, identity_args, definition, reason)
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid),
       pg_get_functiondef(p.oid),
       '2026-10-01 free_quote_mode'
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('send_quote_and_deduct_cash', 'update_platform_setting', 'charge_pro_cash')
  AND NOT EXISTS (  -- 재실행 시 "원본" 백업을 덮어쓰지 않도록 1회만 저장
    SELECT 1 FROM public.db_function_backups b
    WHERE b.reason = '2026-10-01 free_quote_mode' AND b.function_name = p.proname
  );

-- ─────────────────────────────────────────────────────────────────────
-- 2. 설정값
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO platform_settings (key, value, description) VALUES
  ('quote_free_mode',   1,  '1이면 견적 발송 무료(비용 0). 0이면 카테고리 단가 > quote_cost 순으로 과금'),
  ('daily_quote_limit', 10, '고수 1명이 하루(필리핀 시간 자정 기준)에 보낼 수 있는 견적 수. 0이면 무제한'),
  ('payment_enabled',   0,  '1이면 고수 앱에 캐시 충전(결제) 화면 노출. 실제 결제 연동 전에는 0 유지'),
  ('quote_cost',        500, '유료 모드에서 견적 1건당 차감 캐시 (카테고리 단가가 있으면 그 값 우선)'),
  ('max_quotes_per_request', 5, '요청서 1건당 받을 수 있는 최대 견적 수'),
  ('signup_bonus',      0,  '고수 신규 가입 시 자동 지급 보너스 캐시')
ON CONFLICT (key) DO NOTHING;

-- 설정 변경 이력
CREATE TABLE IF NOT EXISTS public.platform_settings_history (
  id         BIGSERIAL PRIMARY KEY,
  key        VARCHAR(100) NOT NULL,
  old_value  DECIMAL,
  new_value  DECIMAL      NOT NULL,
  changed_by UUID,
  changed_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_platform_settings_history_changed_at
  ON public.platform_settings_history (changed_at DESC);
ALTER TABLE public.platform_settings_history ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.platform_settings_history FROM anon, authenticated;
DROP POLICY IF EXISTS "admins_read_settings_history" ON public.platform_settings_history;
CREATE POLICY "admins_read_settings_history" ON public.platform_settings_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE user_id = auth.uid()
        AND UPPER(role::text) IN ('ADMIN', 'ADMIN_OPERATION', 'ADMIN_VIEWER')
    )
  );

-- ─────────────────────────────────────────────────────────────────────
-- 3. 인덱스: "오늘 보낸 견적 수" 집계용
-- ─────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_match_quotes_pro_created ON match_quotes (pro_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_match_quotes_created     ON match_quotes (created_at DESC);

-- ─────────────────────────────────────────────────────────────────────
-- 4. 공통 헬퍼
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.platform_setting_value(p_key TEXT, p_default DECIMAL)
RETURNS DECIMAL
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT value FROM platform_settings WHERE key = p_key), p_default);
$$;

-- 필리핀 시간 기준 "오늘 0시" (Asia/Manila, UTC+8, 서머타임 없음)
CREATE OR REPLACE FUNCTION public.manila_day_start(p_at TIMESTAMPTZ DEFAULT NOW())
RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT date_trunc('day', p_at AT TIME ZONE 'Asia/Manila') AT TIME ZONE 'Asia/Manila';
$$;

-- 견적 1건 비용: 무료 모드 → 0, 유료 모드 → 카테고리 단가(>0) 우선, 없으면 quote_cost
CREATE OR REPLACE FUNCTION public.get_quote_cost(p_request_id UUID)
RETURNS DECIMAL
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base DECIMAL;
BEGIN
  IF platform_setting_value('quote_free_mode', 0) = 1 THEN
    RETURN 0;
  END IF;

  SELECT c.base_price INTO v_base
  FROM match_requests r
  LEFT JOIN categories c ON c.id = r.category_id
  WHERE r.request_id = p_request_id;

  IF v_base IS NOT NULL AND v_base > 0 THEN
    RETURN v_base;
  END IF;

  RETURN GREATEST(platform_setting_value('quote_cost', 0), 0);
END;
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 5. 고수 화면용 견적 발송 상태 조회
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_quote_send_status(p_request_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid       UUID        := auth.uid();
  v_day_start TIMESTAMPTZ := manila_day_start();
  v_limit     INT;
  v_sent      INT;
  v_cash      DECIMAL;
  v_bonus     DECIMAL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '[NOT_AUTHENTICATED] 로그인이 필요합니다.';
  END IF;

  v_limit := GREATEST(platform_setting_value('daily_quote_limit', 0), 0)::INT;

  SELECT COUNT(*) INTO v_sent
  FROM match_quotes
  WHERE pro_id = v_uid AND created_at >= v_day_start;

  SELECT COALESCE(current_cash, 0), COALESCE(bonus_cash, 0)
  INTO v_cash, v_bonus
  FROM pro_profiles
  WHERE pro_id = v_uid;

  RETURN jsonb_build_object(
    'free_mode',              platform_setting_value('quote_free_mode', 0) = 1,
    'payment_enabled',        platform_setting_value('payment_enabled', 0) = 1,
    'cost',                   CASE WHEN p_request_id IS NULL THEN NULL ELSE get_quote_cost(p_request_id) END,
    'daily_limit',            v_limit,
    'sent_today',             v_sent,
    'remaining_today',        CASE WHEN v_limit = 0 THEN NULL ELSE GREATEST(v_limit - v_sent, 0) END,
    'resets_at',              v_day_start + INTERVAL '1 day',
    'max_quotes_per_request', GREATEST(platform_setting_value('max_quotes_per_request', 5), 1)::INT,
    'cash',                   COALESCE(v_cash, 0),
    'bonus_cash',             COALESCE(v_bonus, 0),
    'balance',                COALESCE(v_cash, 0) + COALESCE(v_bonus, 0)
  );
END;
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 6. 견적 발송 + 캐시 차감 (원자적 단일 트랜잭션)
--    기존 오버로드를 모두 제거 후 재생성 (모호한 호출 방지)
-- ─────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'send_quote_and_deduct_cash'
  LOOP
    EXECUTE 'DROP FUNCTION ' || r.sig::text;
  END LOOP;
END $$;

CREATE FUNCTION public.send_quote_and_deduct_cash(
  p_pro_id        UUID,
  p_request_id    UUID,
  p_deduct_amount DECIMAL DEFAULT NULL, -- 하위호환용. 무시됨 (비용은 서버가 get_quote_cost 로 결정)
  p_price         DECIMAL DEFAULT NULL,
  p_description   TEXT    DEFAULT NULL,
  p_image_url     TEXT    DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claims_role      TEXT := COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  v_uid              UUID := auth.uid();
  v_user_status      TEXT;
  v_suspended_until  TIMESTAMPTZ;
  v_current_cash     DECIMAL;
  v_bonus_cash       DECIMAL;
  v_cost             DECIMAL;
  v_bonus_deduct     DECIMAL;
  v_real_deduct      DECIMAL;
  v_balance_snapshot DECIMAL;
  v_request_status   TEXT;
  v_request_created  TIMESTAMPTZ;
  v_quote_count      INT;
  v_max_quotes       INT;
  v_daily_limit      INT;
  v_sent_today       INT;
  v_quote_id         UUID;
BEGIN
  -- 1. 본인 확인 (service_role 키로 실행하는 테스트 스크립트는 허용)
  IF v_claims_role <> 'service_role' AND (v_uid IS NULL OR v_uid <> p_pro_id) THEN
    RAISE EXCEPTION '[NOT_OWNER] 본인 계정으로만 견적을 보낼 수 있습니다.';
  END IF;

  -- 2. 입력 검증
  IF p_price IS NOT NULL AND p_price <= 0 THEN
    RAISE EXCEPTION '[INVALID_PRICE] 견적 금액은 0보다 커야 합니다.';
  END IF;

  -- 3. 정지 계정 차단 (기간 정지는 만료 시각까지만)
  SELECT status::text, suspended_until INTO v_user_status, v_suspended_until
  FROM users WHERE user_id = p_pro_id;
  IF v_user_status = 'SUSPENDED' AND (v_suspended_until IS NULL OR v_suspended_until > NOW()) THEN
    RAISE EXCEPTION '[SUSPENDED] 이용이 정지된 계정은 견적을 보낼 수 없습니다.';
  END IF;

  -- 4. 고수 잔액 행 잠금 — 같은 고수의 동시 발송을 직렬화 (하루 한도 경합 방지)
  SELECT COALESCE(current_cash, 0), COALESCE(bonus_cash, 0)
  INTO v_current_cash, v_bonus_cash
  FROM pro_profiles WHERE pro_id = p_pro_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[PRO_NOT_FOUND] 고수 프로필을 찾을 수 없습니다.';
  END IF;

  -- 5. 중복 발송 차단
  IF EXISTS (SELECT 1 FROM match_quotes WHERE request_id = p_request_id AND pro_id = p_pro_id) THEN
    RAISE EXCEPTION '[ALREADY_SENT] 이미 견적을 발송한 요청입니다.';
  END IF;

  -- 6. 하루 견적 한도 (필리핀 시간 자정 초기화, 0 = 무제한)
  v_daily_limit := GREATEST(platform_setting_value('daily_quote_limit', 0), 0)::INT;
  IF v_daily_limit > 0 THEN
    SELECT COUNT(*) INTO v_sent_today
    FROM match_quotes
    WHERE pro_id = p_pro_id AND created_at >= manila_day_start();
    IF v_sent_today >= v_daily_limit THEN
      RAISE EXCEPTION '[DAILY_LIMIT] 오늘 보낼 수 있는 견적 수(%건)를 모두 사용했습니다.', v_daily_limit;
    END IF;
  END IF;

  -- 7. 요청서 행 잠금 + 상태·마감·정원 검사
  SELECT status::text, quote_count, created_at
  INTO v_request_status, v_quote_count, v_request_created
  FROM match_requests WHERE request_id = p_request_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[REQUEST_NOT_FOUND] 요청서를 찾을 수 없습니다.';
  END IF;
  IF v_request_status IS DISTINCT FROM 'OPEN' THEN
    RAISE EXCEPTION '[REQUEST_CLOSED] 정원이 마감된 요청서입니다. (상태: %)', v_request_status;
  END IF;
  IF v_request_created IS NOT NULL AND v_request_created + INTERVAL '48 hours' <= NOW() THEN
    RAISE EXCEPTION '[REQUEST_EXPIRED] 48시간이 지나 마감된 요청서입니다.';
  END IF;

  v_max_quotes := GREATEST(platform_setting_value('max_quotes_per_request', 5), 1)::INT;
  IF COALESCE(v_quote_count, 0) >= v_max_quotes THEN
    RAISE EXCEPTION '[SLOTS_FULL] 이미 초과된 견적 요청건입니다.';
  END IF;

  -- 8. 비용 산정(서버) + 잔액 검사 + 보너스 우선 차감
  v_cost := get_quote_cost(p_request_id);
  IF (v_bonus_cash + v_current_cash) < v_cost THEN
    RAISE EXCEPTION '[INSUFFICIENT_BALANCE] 잔액이 부족합니다. (필요: %)', v_cost;
  END IF;

  IF v_cost > 0 THEN
    v_bonus_deduct := LEAST(v_bonus_cash, v_cost);
    v_real_deduct  := v_cost - v_bonus_deduct;

    UPDATE pro_profiles
    SET bonus_cash   = v_bonus_cash   - v_bonus_deduct,
        current_cash = v_current_cash - v_real_deduct
    WHERE pro_id = p_pro_id;

    v_balance_snapshot := (v_bonus_cash - v_bonus_deduct) + (v_current_cash - v_real_deduct);

    IF v_bonus_deduct > 0 THEN
      INSERT INTO cash_ledger (pro_id, tx_type, amount, balance_snapshot, reference_id)
      VALUES (p_pro_id, 'DEDUCT_BONUS_QUOTE', -v_bonus_deduct, v_balance_snapshot, p_request_id);
    END IF;
    IF v_real_deduct > 0 THEN
      INSERT INTO cash_ledger (pro_id, tx_type, amount, balance_snapshot, reference_id)
      VALUES (p_pro_id, 'DEDUCT_QUOTE', -v_real_deduct, v_balance_snapshot, p_request_id);
    END IF;
  END IF;

  -- 9. 견적 생성 (cost_deducted = 0 이면 미열람 환급 트리거가 자동으로 건너뜀)
  INSERT INTO match_quotes (request_id, pro_id, cost_deducted, is_read, is_matched, price, description, image_url)
  VALUES (p_request_id, p_pro_id, v_cost, false, false, p_price, p_description, p_image_url)
  RETURNING quote_id INTO v_quote_id;

  -- 10. 요청서 견적 수 증가
  UPDATE match_requests
  SET quote_count = COALESCE(quote_count, 0) + 1
  WHERE request_id = p_request_id;

  RETURN v_quote_id;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 7. 관리자용 오늘 견적 현황
-- ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_get_quote_usage_today()
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role   TEXT;
  v_limit  INT;
  v_start  TIMESTAMPTZ := manila_day_start();
  v_result JSONB;
BEGIN
  SELECT UPPER(role::text) INTO v_role FROM users WHERE user_id = auth.uid();
  IF v_role IS NULL OR v_role NOT IN ('ADMIN', 'ADMIN_OPERATION', 'ADMIN_VIEWER') THEN
    RAISE EXCEPTION '[FORBIDDEN] 관리자만 조회할 수 있습니다.';
  END IF;

  v_limit := GREATEST(platform_setting_value('daily_quote_limit', 0), 0)::INT;

  WITH per_pro AS (
    SELECT pro_id, COUNT(*) AS sent
    FROM match_quotes
    WHERE created_at >= v_start
    GROUP BY pro_id
  )
  SELECT jsonb_build_object(
    'quotes_today',      COALESCE(SUM(sent), 0),
    'active_pros_today', COUNT(*),
    'pros_at_limit',     CASE WHEN v_limit > 0 THEN COUNT(*) FILTER (WHERE sent >= v_limit) ELSE 0 END,
    'daily_limit',       v_limit,
    'day_start',         v_start,
    'resets_at',         v_start + INTERVAL '1 day'
  )
  INTO v_result
  FROM per_pro;

  RETURN v_result;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 8. 설정 변경: 관리자 권한 검사 + 값 검증 + 이력 기록
--    ADMIN: 모든 키 / ADMIN_OPERATION: 과금 외 키(추천인 등)만
-- ─────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'update_platform_setting'
  LOOP
    EXECUTE 'DROP FUNCTION ' || r.sig::text;
  END LOOP;
END $$;

CREATE FUNCTION public.update_platform_setting(
  p_key   VARCHAR,
  p_value DECIMAL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claims_role TEXT := COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  v_role        TEXT;
  v_old         DECIMAL;
  c_billing_keys CONSTANT TEXT[] := ARRAY[
    'quote_cost', 'quote_free_mode', 'daily_quote_limit', 'payment_enabled',
    'max_quotes_per_request', 'signup_bonus'
  ];
  c_flag_keys CONSTANT TEXT[] := ARRAY['quote_free_mode', 'payment_enabled', 'referral_enabled'];
BEGIN
  IF v_claims_role <> 'service_role' THEN
    SELECT UPPER(role::text) INTO v_role FROM users WHERE user_id = auth.uid();
    IF v_role IS NULL OR v_role NOT IN ('ADMIN', 'ADMIN_OPERATION') THEN
      RAISE EXCEPTION '[FORBIDDEN] 관리자만 설정을 변경할 수 있습니다.';
    END IF;
    IF p_key = ANY (c_billing_keys) AND v_role <> 'ADMIN' THEN
      RAISE EXCEPTION '[FORBIDDEN] 과금 설정은 최고 관리자(ADMIN)만 변경할 수 있습니다.';
    END IF;
  END IF;

  IF p_value IS NULL OR p_value < 0 THEN
    RAISE EXCEPTION '[INVALID_VALUE] 0 이상의 값을 입력하세요.';
  END IF;
  IF p_key = ANY (c_flag_keys) AND p_value NOT IN (0, 1) THEN
    RAISE EXCEPTION '[INVALID_VALUE] 켜기(1) 또는 끄기(0)만 허용됩니다.';
  END IF;
  IF p_key = 'daily_quote_limit' AND (p_value <> TRUNC(p_value) OR p_value > 1000) THEN
    RAISE EXCEPTION '[INVALID_VALUE] 하루 견적 한도는 0~1000 사이의 정수여야 합니다. (0 = 무제한)';
  END IF;
  IF p_key = 'max_quotes_per_request' AND (p_value <> TRUNC(p_value) OR p_value < 1 OR p_value > 50) THEN
    RAISE EXCEPTION '[INVALID_VALUE] 요청서당 최대 견적 수는 1~50 사이의 정수여야 합니다.';
  END IF;

  SELECT value INTO v_old FROM platform_settings WHERE key = p_key FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '[UNKNOWN_SETTING] 존재하지 않는 설정입니다: %', p_key;
  END IF;

  UPDATE platform_settings SET value = p_value, updated_at = NOW() WHERE key = p_key;

  IF v_old IS DISTINCT FROM p_value THEN
    INSERT INTO platform_settings_history (key, old_value, new_value, changed_by)
    VALUES (p_key, v_old, p_value, auth.uid());
  END IF;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────
-- 9. 실행 권한 정리
-- ─────────────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.send_quote_and_deduct_cash(UUID, UUID, DECIMAL, DECIMAL, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_quote_and_deduct_cash(UUID, UUID, DECIMAL, DECIMAL, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_quote_send_status(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quote_send_status(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_quote_usage_today() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_quote_usage_today() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.update_platform_setting(VARCHAR, DECIMAL) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_platform_setting(VARCHAR, DECIMAL) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_quote_cost(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_quote_cost(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.platform_setting_value(TEXT, DECIMAL) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.platform_setting_value(TEXT, DECIMAL) TO service_role;

-- 가상 충전 함수: 일반 사용자 실행 금지 (실제 결제 연동 시 서버(service_role)만 호출)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'charge_pro_cash'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;

COMMIT;

-- ─────────────────────────────────────────────────────────────────────
-- 10. 결과 확인 (아래 표가 나오면 정상 적용)
-- ─────────────────────────────────────────────────────────────────────
SELECT key, value, description
FROM platform_settings
WHERE key IN ('quote_free_mode', 'daily_quote_limit', 'payment_enabled',
              'quote_cost', 'max_quotes_per_request', 'signup_bonus')
ORDER BY key;
