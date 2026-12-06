-- 2026-12-06 테스트용: 밥조(bapzocs@gmail.com) 계정을 고객 → 고수로 전환
-- 목적: 모바일 디자인 개편 3단계(고수 화면) 확인용 테스트 고수 계정
-- 실행: 디렉터가 Supabase SQL Editor에서 직접 실행
-- 하는 일: 가입 화면이 고수 가입 때 하는 것과 같은 두 가지만 한다.
--   1) users.role 을 'PRO' 로 바꿈 (지금 'CUSTOMER' 일 때만)
--   2) pro_profiles 에 빈 고수 프로필 1줄 추가 (보유 캐시 0)
-- 영향: 이 계정은 요청·견적·채팅이 0건이라 남는 고객 데이터가 없다. 결제·캐시 원장 기록 없음.
-- 실행 후: 이 계정으로 한 번 로그아웃 → 다시 로그인해야 화면 권한(role)이 고수로 맞춰진다.

begin;

update users
set role = 'PRO'
where email = 'bapzocs@gmail.com'
  and role = 'CUSTOMER';

insert into pro_profiles (pro_id, current_cash)
select user_id, 0
from users
where email = 'bapzocs@gmail.com'
on conflict (pro_id) do nothing;

commit;

-- 결과 확인
select u.email, u.role, (p.pro_id is not null) as has_pro_profile
from users u
left join pro_profiles p on p.pro_id = u.user_id
where u.email = 'bapzocs@gmail.com';

-- ───────────── 되돌리기 (확인이 끝나고 다시 고객으로 돌릴 때만 실행) ─────────────
-- begin;
-- delete from pro_profiles where pro_id = (select user_id from users where email = 'bapzocs@gmail.com');
-- update users set role = 'CUSTOMER' where email = 'bapzocs@gmail.com' and role = 'PRO';
-- commit;
