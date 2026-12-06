-- 되돌리기: 20261207_privacy_step2_restrict.sql (실행 직전 운영 상태로)
begin;

grant select on public.pro_profiles to anon, authenticated;

drop policy if exists users_select_pro_matched_customers on public.users;
create policy users_select_pro_matched_customers on public.users
  for select to authenticated
  using (
    (role = 'CUSTOMER'::user_role)
    and ((select public.get_user_role(auth.uid())) = 'PRO')
    and (
      exists (
        select 1 from public.match_quotes mq
        join public.match_requests mr on mr.request_id = mq.request_id
        where mr.customer_id = users.user_id and mq.pro_id = (select auth.uid()))
      or exists (
        select 1 from public.match_requests mr
        where mr.customer_id = users.user_id and mr.status = 'OPEN'::request_status
          and mr.created_at > now() - interval '48 hours')
    )
  );

drop policy if exists users_select_customer_matched_pros on public.users;
create policy users_select_customer_matched_pros on public.users
  for select to authenticated
  using (
    (role = 'PRO'::user_role)
    and exists (
      select 1 from public.match_requests mr
      join public.match_quotes mq on mq.request_id = mr.request_id
      where mq.pro_id = users.user_id and mr.customer_id = (select auth.uid()))
  );

commit;
