-- 되돌리기: 20261207_privacy_step1_add.sql
-- 주의: 2단계(20261207_privacy_step2_restrict.sql)가 실행돼 있으면 먼저 2단계 되돌리기를 실행한다.
--       화면 코드가 user_cards·get_my_pro_private·is_phone_registered 를 쓰고 있으면 화면도 함께 되돌려야 한다.
begin;
drop view if exists public.user_cards;
drop function if exists public.get_my_pro_private();
drop function if exists public.is_phone_registered(text);
commit;
