-- 2026-12-06 고수 평점이 오르지 않던 문제 수정
-- 원인: update_pro_rating 트리거가 후기를 쓴 고객 권한(SECURITY INVOKER)으로 돌아서,
--       RLS(pro_profiles_update_own: 본인만 수정)에 막혀 평점·후기 수가 0건 갱신되었다(오류 없이 무시).
-- 해결: SECURITY DEFINER 로 바꾸고, 관리자가 숨긴 후기(is_hidden)는 평점에서 뺀다. 모든 고수 평점을 한 번 다시 계산한다.
-- 되돌리기: database/rollback/20261206_fix_pro_rating_rollback.sql
begin;
create or replace function public.update_pro_rating() returns trigger
language plpgsql security definer set search_path = public as $function$
declare
  target_pro_id uuid;
begin
  if tg_op = 'DELETE' then
    target_pro_id := old.pro_id;
  else
    target_pro_id := new.pro_id;
  end if;
  update pro_profiles
  set average_rating = coalesce((select round(avg(rating)::numeric, 1) from reviews where pro_id = target_pro_id and coalesce(is_hidden, false) = false), 0.0),
      review_count = coalesce((select count(*) from reviews where pro_id = target_pro_id and coalesce(is_hidden, false) = false), 0)
  where pro_id = target_pro_id;
  if tg_op = 'UPDATE' and old.pro_id is distinct from new.pro_id then
    update pro_profiles
    set average_rating = coalesce((select round(avg(rating)::numeric, 1) from reviews where pro_id = old.pro_id and coalesce(is_hidden, false) = false), 0.0),
        review_count = coalesce((select count(*) from reviews where pro_id = old.pro_id and coalesce(is_hidden, false) = false), 0)
    where pro_id = old.pro_id;
  end if;
  return null;
end;
$function$;
revoke all on function public.update_pro_rating() from public, anon, authenticated;
-- 모든 고수 평점 다시 계산
update pro_profiles p
set average_rating = coalesce((select round(avg(r.rating)::numeric, 1) from reviews r where r.pro_id = p.pro_id and coalesce(r.is_hidden, false) = false), 0.0),
    review_count = coalesce((select count(*) from reviews r where r.pro_id = p.pro_id and coalesce(r.is_hidden, false) = false), 0);
commit;
