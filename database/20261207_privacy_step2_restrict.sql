-- 2026-12-07 개인정보 노출 막기 2단계 (옛 통로 닫기)
-- 먼저: 1단계(20261207_privacy_step1_add.sql) 실행 + 화면 코드(user_cards·PRO_PUBLIC_COLUMNS·get_my_pro_private) 운영 배포 확인.
-- H6. pro_profiles: 전화·사업자번호·잔액·보너스 칸은 브라우저(anon·authenticated)가 직접 못 읽게 칼럼 권한으로 막는다.
--     본인은 get_my_pro_private(), 관리자는 get_all_pro_profiles() (둘 다 SECURITY DEFINER) 로 읽는다.
--     행 쓰기(UPDATE·INSERT) 권한과 RLS 정책은 그대로다.
-- H7. users: 다른 사람의 users 행 전체(전화·이메일·기기 토큰)를 열어 주던 두 정책을 지운다.
--     다른 사람의 이름·사진은 user_cards 보기로만 읽는다. 본인 행과 직원(is_staff) 읽기는 그대로다.
-- 되돌리기: database/rollback/20261207_privacy_step2_restrict_rollback.sql

begin;

revoke select on public.pro_profiles from anon, authenticated;
grant select (
  pro_id, intro, detailed_intro, region, services, average_rating, review_count,
  is_phone_verified, facebook_url, nickname, avatar_url, is_accepting_requests,
  category_ids, is_verified, updated_at
) on public.pro_profiles to authenticated;

drop policy if exists users_select_pro_matched_customers on public.users;
drop policy if exists users_select_customer_matched_pros on public.users;

commit;

-- 확인
select 'pro_cols_for_authenticated' as k, string_agg(column_name, ', ' order by column_name) as v
from information_schema.column_privileges
where table_schema = 'public' and table_name = 'pro_profiles' and grantee = 'authenticated' and privilege_type = 'SELECT'
union all
select 'pro_table_select_anon_auth', coalesce(string_agg(grantee, ', '), 'none')
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'pro_profiles' and grantee in ('anon', 'authenticated') and privilege_type = 'SELECT'
union all
select 'users_select_policies', string_agg(policyname, ', ')
from pg_policies where schemaname = 'public' and tablename = 'users' and cmd in ('SELECT', 'ALL');
