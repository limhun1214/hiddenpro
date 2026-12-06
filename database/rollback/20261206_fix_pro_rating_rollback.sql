-- 되돌리기: 이전 update_pro_rating (SECURITY INVOKER, 숨긴 후기 포함)
begin;
create or replace function public.update_pro_rating() returns trigger language plpgsql as $function$
declare
    target_pro_id uuid;
begin
    if tg_op = 'DELETE' then target_pro_id := old.pro_id; else target_pro_id := new.pro_id; end if;
    update pro_profiles
    set average_rating = coalesce((select round(avg(rating)::numeric, 1) from reviews where pro_id = target_pro_id), 0.0),
        review_count = coalesce((select count(*) from reviews where pro_id = target_pro_id), 0)
    where pro_id = target_pro_id;
    return null;
end;
$function$;
grant execute on function public.update_pro_rating() to public, anon, authenticated;
commit;
