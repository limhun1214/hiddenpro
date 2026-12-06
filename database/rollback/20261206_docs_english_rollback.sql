-- =====================================================================
-- 되돌리기: 2026-12-06 고객지원 문서·약관 영어 본문 (database/20261206_docs_english.sql)
-- 고객지원 분류·문서 제목을 원래(영어)로 되돌리고 영어 칸을 지운다.
-- 화면 코드는 영어 칸이 없어도 기본 칸으로 동작하므로 이 SQL만 실행해도 된다.
-- 주의: 실행하면 관리자 화면에서 입력한 영어 본문도 함께 지워진다.
-- =====================================================================
BEGIN;
UPDATE public.support_categories SET title = title_en WHERE title_en IS NOT NULL;
UPDATE public.support_pages SET title = title_en WHERE title_en IS NOT NULL;
ALTER TABLE public.support_categories DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.support_pages DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.support_pages DROP COLUMN IF EXISTS content_en;
ALTER TABLE public.legal_documents DROP COLUMN IF EXISTS title_en;
ALTER TABLE public.legal_documents DROP COLUMN IF EXISTS content_en;
COMMIT;
