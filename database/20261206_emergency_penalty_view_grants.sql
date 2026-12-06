-- 2026-12-06 긴급: 노쇼 통계 뷰(user_penalty_stats) 쓰기 권한 회수
-- 뷰가 소유자 권한(RLS 우회)으로 동작하고, anon·authenticated 에 INSERT/UPDATE/DELETE 까지 열려 있었다.
-- 뷰는 users 를 그대로 비추므로 이 권한으로 고객 회원 정보를 바꾸거나 지울 수 있었다.
-- 화면(고수 요청 목록)은 SELECT 만 쓴다 → 로그인 사용자 SELECT 만 남긴다.
-- 되돌리기: database/rollback/20261206_emergency_penalty_view_grants_rollback.sql
begin;
revoke all on public.user_penalty_stats from anon, authenticated;
grant select on public.user_penalty_stats to authenticated;
commit;
