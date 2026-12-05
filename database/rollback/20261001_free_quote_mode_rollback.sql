-- =====================================================================
-- [되돌리기 전용] 20261001000000_free_quote_mode_daily_limit.sql 원복
--
-- ⚠️ 문제가 생겼을 때만 실행하세요. 평소에는 실행하지 않습니다.
-- 실행: Supabase SQL Editor에서 파일 전체 실행 (단일 트랜잭션)
--
-- 동작
--   1. 새로 만든 send_quote_and_deduct_cash / update_platform_setting 제거
--   2. db_function_backups 에 저장된 "원래" 함수 정의로 복원
--   3. charge_pro_cash 실행 권한을 로그인 사용자에게 다시 부여
--   4. 무료 모드·하루 한도 끄기 (설정 행과 이력 테이블은 남겨 둠)
-- =====================================================================

BEGIN;

DO $$
DECLARE
  r RECORD;
  v_restored INT := 0;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.db_function_backups WHERE reason = '2026-10-01 free_quote_mode') THEN
    RAISE EXCEPTION '백업이 없습니다. 원본 마이그레이션이 실행되지 않았거나 백업이 삭제되었습니다.';
  END IF;

  -- 1. 새 함수 제거
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('send_quote_and_deduct_cash', 'update_platform_setting')
  LOOP
    EXECUTE 'DROP FUNCTION ' || r.sig::text;
  END LOOP;

  -- 2. 원래 정의 복원 (charge_pro_cash 는 정의를 바꾸지 않았으므로 제외)
  FOR r IN
    SELECT definition
    FROM public.db_function_backups
    WHERE reason = '2026-10-01 free_quote_mode'
      AND function_name IN ('send_quote_and_deduct_cash', 'update_platform_setting')
    ORDER BY id
  LOOP
    EXECUTE r.definition;
    v_restored := v_restored + 1;
  END LOOP;

  -- 3. 가상 충전 권한 복원
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'charge_pro_cash'
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig);
  END LOOP;

  RAISE NOTICE '복원된 함수 정의: %개', v_restored;
END $$;

-- 4. 무료 모드·한도 끄기
UPDATE platform_settings SET value = 0, updated_at = NOW()
WHERE key IN ('quote_free_mode', 'daily_quote_limit');

COMMIT;

SELECT key, value FROM platform_settings
WHERE key IN ('quote_free_mode', 'daily_quote_limit', 'payment_enabled', 'quote_cost')
ORDER BY key;
