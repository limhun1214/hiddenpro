-- 2026-12-07 전체 기능 점검 때 운영 DB 에 만든 테스트 데이터 정리
-- 대상: 테스트 고객(limhun7112) 요청 2건과 거기 딸린 견적·채팅·후기·신고(외래키 cascade),
--       테스트 중 생긴 알림 7건, 고수(bapzocs) 테스트 견적 템플릿, 고객 테스트 전화번호
-- 되돌리기: database/rollback/20261207_full_test_cleanup_rollback.sql
-- 고수 bapzocs 계정 자체와 저장소 이미지 1개(templates/…png)는 남긴다.
begin;

delete from public.match_requests
where request_id in ('28e1900e-2129-45ac-8241-5f5fd5d24014', '284c9194-49ca-432f-8c6b-41c50c5c4f72')
  and customer_id = '8674fd8b-189e-42d4-a748-ded2d7b1f3da';

delete from public.notifications
where id in ('bcc17ae3-5c58-4c79-9eb8-cc744e4f4197', '5796c78d-bbfb-4ff1-b976-c18c5d4194b7', 'a7415ef2-e89d-4ef3-83be-ad97f6a34110', '149e0265-a919-43f1-a10c-244de84ae9c4', 'ad9d85f5-d7b9-4c09-adb2-c52e3e11bb2b', 'a729e955-3a80-47b8-bd5c-6f12bebaa9e5', '19dda477-0100-4046-8960-65d74e61328f')
  and user_id in ('8674fd8b-189e-42d4-a748-ded2d7b1f3da', '1c52b052-3e15-4d81-9992-034bfd688f67');

-- 되살려 화면을 확인할 때 트리거가 새로 만든 알림까지 (두 테스트 계정, 2026-12-06 이후)
delete from public.notifications
where user_id in ('8674fd8b-189e-42d4-a748-ded2d7b1f3da', '1c52b052-3e15-4d81-9992-034bfd688f67')
  and created_at >= timestamptz '2026-12-06 00:00:00+00';

delete from public.pro_quote_templates
where id in (8)
  and pro_id = '1c52b052-3e15-4d81-9992-034bfd688f67';

update public.users
set phone = null, is_phone_verified = false, nickname_updated_at = null
where user_id = '8674fd8b-189e-42d4-a748-ded2d7b1f3da' and phone = '09000000001';

commit;

-- 확인
select 'requests_left' as k, count(*)::text as v from public.match_requests where request_id in ('28e1900e-2129-45ac-8241-5f5fd5d24014', '284c9194-49ca-432f-8c6b-41c50c5c4f72')
union all select 'notifs_left', count(*)::text from public.notifications where id in ('bcc17ae3-5c58-4c79-9eb8-cc744e4f4197', '5796c78d-bbfb-4ff1-b976-c18c5d4194b7', 'a7415ef2-e89d-4ef3-83be-ad97f6a34110', '149e0265-a919-43f1-a10c-244de84ae9c4', 'ad9d85f5-d7b9-4c09-adb2-c52e3e11bb2b', 'a729e955-3a80-47b8-bd5c-6f12bebaa9e5', '19dda477-0100-4046-8960-65d74e61328f')
union all select 'recent_notifs_left', count(*)::text from public.notifications where user_id in ('8674fd8b-189e-42d4-a748-ded2d7b1f3da', '1c52b052-3e15-4d81-9992-034bfd688f67') and created_at >= timestamptz '2026-12-06 00:00:00+00'
union all select 'templates_left', count(*)::text from public.pro_quote_templates where id in (8)
union all select 'cust_phone', coalesce(phone, 'null') || ' / ' || is_phone_verified::text from public.users where user_id = '8674fd8b-189e-42d4-a748-ded2d7b1f3da'
union all select 'pro_rating', coalesce(average_rating::text, 'null') || ' / ' || coalesce(review_count::text, 'null') from public.pro_profiles where pro_id = '1c52b052-3e15-4d81-9992-034bfd688f67';
