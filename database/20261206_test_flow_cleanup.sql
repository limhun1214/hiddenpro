-- 2026-12-06 화면 점검용 시험 데이터 정리
-- 시험 내용: 고객 limhun7112 가 요청서 2건(#A6F1A2 청소, #34C466 발전기)을 만들고,
--            고수 bapzocs 가 견적 1건(1500)을 보내고, 채팅 메시지 1개를 주고받았다.
-- 지우는 것:
--   1) limhun7112 의 요청서 2건 → 견적·채팅방·채팅 메시지·신고·후기는 FK on delete cascade 로 함께 지워진다
--   2) 이 시험으로 생긴 알림 3건 (요청·견적·채팅 알림)
--   3) 시험 중 넣은 휴대폰 번호 09000000001 과 인증 표시 (시험 전에는 비어 있었음)
-- 무료 운영 중이라 캐시 차감(cash_ledger)은 0건이었다.
-- 상태를 바꾸는 UPDATE 는 노쇼·환불 트리거가 돌 수 있어 쓰지 않고 DELETE 로 지운다.
-- bapzocs 의 고수 전환은 그대로 둔다 (되돌리기는 20261206_test_pro_bapzocs.sql 아래쪽 참고).

begin;

delete from notifications
where user_id in (select user_id from users where email in ('limhun7112@gmail.com', 'bapzocs@gmail.com'))
  and created_at >= '2026-12-06'
  and reference_id in (
    'edc33a20-5582-4762-993d-463dd3a6f1a2',
    'da083d48-27fa-4e9f-88ee-9b61e934c466',
    'afc94f46-083f-4833-bb5c-861ebb359418'
  );

delete from match_requests
where customer_id = (select user_id from users where email = 'limhun7112@gmail.com')
  and request_id in (
    'edc33a20-5582-4762-993d-463dd3a6f1a2',
    'da083d48-27fa-4e9f-88ee-9b61e934c466'
  );

update users
set phone = null, is_phone_verified = false
where email = 'limhun7112@gmail.com' and phone = '09000000001';

commit;

-- 확인 (모두 0 이어야 한다)
-- select
--   (select count(*) from match_requests where customer_id = (select user_id from users where email = 'limhun7112@gmail.com')) as requests,
--   (select count(*) from match_quotes where quote_id = 'a68d74b9-3d2e-4b86-9031-7b436610b421') as quotes,
--   (select count(*) from chat_rooms where room_id = 'afc94f46-083f-4833-bb5c-861ebb359418') as rooms,
--   (select count(*) from chat_messages where room_id = 'afc94f46-083f-4833-bb5c-861ebb359418') as msgs;
