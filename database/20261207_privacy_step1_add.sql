-- 2026-12-07 개인정보 노출 막기 1단계 (추가만, 기존 동작 그대로)
-- 배경 (docs/supabase_schema.md 2-A, 보안 점검 H6·H7):
--   H6. 로그인한 누구나 모든 고수의 전화·잔액·사업자번호를 읽을 수 있다 (pro_profiles USING (true), 칼럼 제한 없음)
--   H7. 고수는 48시간 안 열린 요청을 낸 모든 고객의 users 행 전체(전화·이메일·기기 토큰)를,
--       고객은 견적을 보낸 고수의 users 행 전체를 읽을 수 있다
-- 이 파일은 새 창구만 만든다. 화면 코드가 새 창구로 바뀐 뒤 2단계(20261207_privacy_step2_restrict.sql)로 옛 통로를 닫는다.
-- 되돌리기: database/rollback/20261207_privacy_step1_add_rollback.sql

begin;

-- 1) 내 고수 민감 정보 (본인만): 전화·사업자번호·잔액·보너스
create or replace function public.get_my_pro_private()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'phone', p.phone,
    'business_registration_no', p.business_registration_no,
    'current_cash', p.current_cash,
    'bonus_cash', p.bonus_cash,
    'bonus_expires_at', p.bonus_expires_at
  )
  from public.pro_profiles p
  where p.pro_id = auth.uid();
$$;
revoke all on function public.get_my_pro_private() from public, anon;
grant execute on function public.get_my_pro_private() to authenticated;

-- 2) 전화번호 중복 확인 (1계정 1번호): 다른 계정·고수 프로필·탈퇴 기록에 같은 번호가 있는지 참/거짓만 돌려준다
create or replace function public.is_phone_registered(p_phone text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s\-]', '', 'g');
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED: login required';
  end if;
  if length(v_phone) < 7 or length(v_phone) > 20 then
    return false;
  end if;
  return exists (select 1 from public.users u where u.phone = v_phone and u.user_id <> v_uid)
      or exists (select 1 from public.pro_profiles p where p.phone = v_phone and p.pro_id <> v_uid)
      or exists (select 1 from public.withdrawal_logs w where w.phone = v_phone and w.user_id is distinct from v_uid);
end;
$$;
revoke all on function public.is_phone_registered(text) from public, anon;
grant execute on function public.is_phone_registered(text) to authenticated;

-- 3) 다른 사람에게 보여 줘도 되는 칸만 담은 회원 카드
--    보이는 행: 나 / 직원 / 내 요청에 견적을 보낸 고수 / (고수일 때) 내가 견적 보낸 고객·48시간 안 열린 요청 고객 /
--              숨기지 않은 후기를 쓴 고객(후기 작성자 이름)
--    security_barrier: 사용자가 건 조건이 이 WHERE 보다 먼저 돌지 않게 한다.
create or replace view public.user_cards
with (security_barrier = true)
as
select u.user_id, u.role, u.name, u.nickname, u.avatar_url, u.is_phone_verified
from public.users u
where u.user_id = (select auth.uid())
   or (select public.is_staff())
   or (u.role = 'PRO' and exists (
         select 1 from public.match_quotes mq
         join public.match_requests mr on mr.request_id = mq.request_id
         where mq.pro_id = u.user_id and mr.customer_id = (select auth.uid())))
   or (u.role = 'CUSTOMER'
       and (select public.get_user_role(auth.uid())) = 'PRO'
       and (exists (
              select 1 from public.match_quotes mq
              join public.match_requests mr on mr.request_id = mq.request_id
              where mr.customer_id = u.user_id and mq.pro_id = (select auth.uid()))
            or exists (
              select 1 from public.match_requests mr
              where mr.customer_id = u.user_id and mr.status = 'OPEN'
                and mr.created_at > now() - interval '48 hours')))
   or exists (
         select 1 from public.reviews r
         where r.customer_id = u.user_id and coalesce(r.is_hidden, false) = false);

revoke all on public.user_cards from public, anon;
grant select on public.user_cards to authenticated;

commit;

-- 확인
select 'fn' as k, proname as v from pg_proc where proname in ('get_my_pro_private', 'is_phone_registered')
union all select 'view', relname from pg_class where relname = 'user_cards';
