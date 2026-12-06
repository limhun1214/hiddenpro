-- 2026-12-06 출시 전 보안 강화 (보안 점검 C1~C3, H1~H5, H9, M1~M5, M7, M8, M10, L2, L12, L13 + 고수 견적 요청 읽기 + 색인)
-- 지금 화면 코드와 함께 동작한다(화면 변경 없이 적용 가능). 되돌리기: database/rollback/20261206_security_hardening_rollback.sql
begin;

-- ── 0. 도우미 함수 ──
create or replace function public.is_staff(p_write boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select upper(u.role::text) = any (case when p_write then array['ADMIN','ADMIN_OPERATION'] else array['ADMIN','ADMIN_OPERATION','ADMIN_VIEWER'] end)
                   from public.users u where u.user_id = auth.uid()), false);
$$;
create or replace function public.assert_staff(p_write boolean default false) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff(p_write) then raise exception '[FORBIDDEN] staff only'; end if;
end $$;
-- 견적을 보낸 고수인지 (RLS 재귀를 피하려고 SECURITY DEFINER)
create or replace function public.pro_quoted_request(p_request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.match_quotes q where q.request_id = p_request_id and q.pro_id = auth.uid());
$$;
revoke all on function public.is_staff(boolean), public.assert_staff(boolean), public.pro_quoted_request(uuid) from public, anon;
grant execute on function public.is_staff(boolean), public.assert_staff(boolean), public.pro_quoted_request(uuid) to authenticated;


-- ── C1. users 읽기 규칙: 사용자가 바꿀 수 있는 user_metadata 역할을 믿지 않는다 ──
drop policy if exists "admin_search_users_by_email" on public.users;
drop policy if exists "users_select_jwt_safe" on public.users;
drop policy if exists "users_select_pro_matched_customers" on public.users;
drop policy if exists "users_select_customer_matched_pros" on public.users;
drop policy if exists "users_select_self_or_staff" on public.users;
create policy "users_select_self_or_staff" on public.users for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "users_select_pro_matched_customers" on public.users;
create policy "users_select_pro_matched_customers" on public.users for select to authenticated using (
    role = 'CUSTOMER' and (select public.get_user_role(auth.uid())) = 'PRO'
    and (exists (select 1 from public.match_quotes mq join public.match_requests mr on mr.request_id = mq.request_id
                 where mr.customer_id = users.user_id and mq.pro_id = (select auth.uid()))
      or exists (select 1 from public.match_requests mr
                 where mr.customer_id = users.user_id and mr.status = 'OPEN' and mr.created_at > now() - interval '48 hours')));
drop policy if exists "users_select_customer_matched_pros" on public.users;
create policy "users_select_customer_matched_pros" on public.users for select to authenticated using (
    role = 'PRO' and exists (select 1 from public.match_requests mr join public.match_quotes mq on mq.request_id = mr.request_id
                             where mq.pro_id = users.user_id and mr.customer_id = (select auth.uid())));
-- app_metadata(사용자가 못 바꾸는 값)에 DB 역할·상태를 맞춰 둔다 → 화면 코드는 app_metadata 만 믿는다
create or replace function public.sync_role_to_app_metadata() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
         || jsonb_build_object('role', new.role::text, 'status', new.status::text)
  where id = new.user_id;
  return new;
end $$;
revoke all on function public.sync_role_to_app_metadata() from public, anon, authenticated;
drop trigger if exists trg_sync_role_to_app_metadata on public.users;
create trigger trg_sync_role_to_app_metadata after insert or update of role, status on public.users
  for each row execute function public.sync_role_to_app_metadata();
update auth.users au set raw_app_meta_data = coalesce(au.raw_app_meta_data, '{}'::jsonb)
       || jsonb_build_object('role', u.role::text, 'status', u.status::text)
from public.users u where u.user_id = au.id;

-- ── 고수가 견적을 보낸 요청서는 OPEN 이 아니어도 읽을 수 있다 (매칭된 일이 목록에서 사라지던 문제) ──
drop policy if exists "match_requests_select_quoted_pro" on public.match_requests;
create policy "match_requests_select_quoted_pro" on public.match_requests for select to authenticated using ((select public.pro_quoted_request(request_id)));

-- ── C2·M8. 관리자 전용 함수: 관리자 확인 + 비로그인 실행 금지 ──
-- get_all_pro_profiles
CREATE OR REPLACE FUNCTION public.get_all_pro_profiles()
 RETURNS SETOF pro_profiles
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  PERFORM public.assert_staff();
  RETURN QUERY SELECT * FROM pro_profiles;
END;
$function$;

-- get_user_emails
CREATE OR REPLACE FUNCTION public.get_user_emails(p_user_ids uuid[])
 RETURNS TABLE(user_id uuid, email text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  PERFORM public.assert_staff();
    RETURN QUERY
    SELECT au.id AS user_id, au.email::TEXT AS email
    FROM auth.users au
    WHERE au.id = ANY(p_user_ids);
END;
$function$;

-- get_user_last_sign_in
CREATE OR REPLACE FUNCTION public.get_user_last_sign_in(p_user_ids uuid[])
 RETURNS TABLE(user_id uuid, last_sign_in_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  PERFORM public.assert_staff();
    RETURN QUERY
    SELECT au.id AS user_id,
           COALESCE(au.last_sign_in_at, au.updated_at) AS last_sign_in_at
    FROM auth.users au
    WHERE au.id = ANY(p_user_ids);
END;
$function$;

-- get_admin_unread_counts
CREATE OR REPLACE FUNCTION public.get_admin_unread_counts()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_admin_id UUID := auth.uid();
  v_inquiries_at TIMESTAMPTZ;
  v_abuse_at TIMESTAMPTZ;
  v_reports_at TIMESTAMPTZ;
  v_payout_at TIMESTAMPTZ;
  v_inquiries_count INT;
  v_abuse_count INT;
  v_reports_count INT;
  v_payout_count INT;
BEGIN
  PERFORM public.assert_staff();
  SELECT last_checked_at INTO v_inquiries_at
    FROM admin_read_markers WHERE admin_id = v_admin_id AND marker_key = 'inquiries';
  IF v_inquiries_at IS NULL THEN v_inquiries_at := '1970-01-01'::timestamptz; END IF;

  SELECT last_checked_at INTO v_abuse_at
    FROM admin_read_markers WHERE admin_id = v_admin_id AND marker_key = 'abuse';
  IF v_abuse_at IS NULL THEN v_abuse_at := '1970-01-01'::timestamptz; END IF;

  SELECT last_checked_at INTO v_reports_at
    FROM admin_read_markers WHERE admin_id = v_admin_id AND marker_key = 'reports';
  IF v_reports_at IS NULL THEN v_reports_at := '1970-01-01'::timestamptz; END IF;

  SELECT last_checked_at INTO v_payout_at
    FROM admin_read_markers WHERE admin_id = v_admin_id AND marker_key = 'payout';
  IF v_payout_at IS NULL THEN v_payout_at := '1970-01-01'::timestamptz; END IF;

  SELECT COUNT(*) INTO v_inquiries_count
    FROM inquiries
    WHERE status != 'resolved' AND admin_reply IS NULL
      AND created_at > v_inquiries_at;

  SELECT COUNT(*) INTO v_abuse_count
    FROM user_penalty_stats
    WHERE is_flagged = true
      AND flagged_at > v_abuse_at;

  SELECT COUNT(*) INTO v_reports_count
    FROM reports
    WHERE status = 'pending'
      AND created_at > v_reports_at;

  SELECT COUNT(*) INTO v_payout_count
    FROM payout_requests
    WHERE status = 'PENDING'
      AND requested_at > v_payout_at;

  RETURN jsonb_build_object(
    'inquiries', v_inquiries_count,
    'abuse', v_abuse_count,
    'reports', v_reports_count,
    'payout', v_payout_count
  );
END;
$function$;

-- upsert_admin_read_marker
CREATE OR REPLACE FUNCTION public.upsert_admin_read_marker(p_marker_key text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.assert_staff();
  INSERT INTO admin_read_markers (admin_id, marker_key, last_checked_at)
  VALUES (auth.uid(), p_marker_key, now())
  ON CONFLICT (admin_id, marker_key)
  DO UPDATE SET last_checked_at = now();
END;
$function$;

-- map_search_tag_to_category
CREATE OR REPLACE FUNCTION public.map_search_tag_to_category(target_keyword character varying, target_category character varying)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  PERFORM public.assert_staff(true);
    -- 선택된 카테고리의 모든 서비스에 새 키워드를 동의어로 추가 (중복 방지)
    UPDATE public.detailed_services
    SET search_tags = ARRAY(
        SELECT DISTINCT unnest(search_tags || ARRAY[target_keyword]::TEXT[])
    )
    WHERE category_title = target_category;

    -- 처리 완료된 키워드를 로그에서 일괄 삭제
    DELETE FROM public.search_fail_logs WHERE keyword = target_keyword;
END;
$function$;

-- ignore_search_fail_keyword
CREATE OR REPLACE FUNCTION public.ignore_search_fail_keyword(target_keyword character varying)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  PERFORM public.assert_staff(true);
    -- 해당 키워드 완전히 삭제
    DELETE FROM public.search_fail_logs WHERE keyword = target_keyword;
END;
$function$;

revoke all on function public.get_all_pro_profiles(), public.get_user_emails(uuid[]), public.get_user_last_sign_in(uuid[]),
  public.get_admin_unread_counts(), public.upsert_admin_read_marker(text), public.get_search_fail_stats(integer),
  public.map_search_tag_to_category(character varying, character varying), public.ignore_search_fail_keyword(character varying) from public, anon;
grant execute on function public.get_all_pro_profiles(), public.get_user_emails(uuid[]), public.get_user_last_sign_in(uuid[]),
  public.get_admin_unread_counts(), public.upsert_admin_read_marker(text), public.get_search_fail_stats(integer),
  public.map_search_tag_to_category(character varying, character varying), public.ignore_search_fail_keyword(character varying) to authenticated;

-- ── C3. 남의 프로필·닉네임 바꾸기 차단 ──
-- update_nickname
CREATE OR REPLACE FUNCTION public.update_nickname(p_user_id uuid, p_nickname text, p_is_admin boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_cooldown_days INT := 30;
    v_last_updated TIMESTAMPTZ;
    v_diff_days FLOAT;
    v_duplicate_count INT;
    v_is_admin BOOLEAN := public.is_staff(true);
BEGIN
    IF auth.uid() IS NULL OR (auth.uid() <> p_user_id AND NOT v_is_admin) THEN
        RAISE EXCEPTION '[FORBIDDEN] You can only change your own nickname.';
    END IF;
    IF p_nickname IS NULL OR char_length(btrim(p_nickname)) NOT BETWEEN 2 AND 20 THEN
        RAISE EXCEPTION '[INVALID_NICKNAME] 2-20 characters.';
    END IF;
    IF NOT v_is_admin THEN
        SELECT nickname_updated_at INTO v_last_updated
        FROM public.users
        WHERE user_id = p_user_id;

        IF v_last_updated IS NOT NULL THEN
            v_diff_days := EXTRACT(EPOCH FROM (NOW() - v_last_updated)) / 86400;
            IF v_diff_days < v_cooldown_days THEN
                RETURN jsonb_build_object(
                    'success', false,
                    'error', 'cooldown',
                    'remaining_days', CEIL(v_cooldown_days - v_diff_days)
                );
            END IF;
        END IF;
    END IF;

    SELECT COUNT(*) INTO v_duplicate_count
    FROM public.users
    WHERE nickname = p_nickname
      AND user_id != p_user_id;

    IF v_duplicate_count > 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'duplicate');
    END IF;

    UPDATE public.users
    SET nickname = p_nickname,
        nickname_updated_at = NOW()
    WHERE user_id = p_user_id;

    UPDATE public.pro_profiles
    SET nickname = p_nickname
    WHERE pro_id = p_user_id;

    RETURN jsonb_build_object('success', true);
END;
$function$;

revoke all on function public.update_nickname(uuid, text, boolean) from public, anon;
grant execute on function public.update_nickname(uuid, text, boolean) to authenticated;
revoke all on function public.update_pro_services(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.update_avatar_with_cooldown(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.update_nickname_with_cooldown(uuid, text, integer) from public, anon, authenticated;

-- ── H1. 출금 처리: 호출자 본인이 관리자여야 하고, 같은 건을 두 번 승인하지 못하게 잠근다 ──
-- admin_process_payout
CREATE OR REPLACE FUNCTION public.admin_process_payout(p_admin_id uuid, p_payout_id uuid, p_action text, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_admin_role   TEXT;
  v_payout       RECORD;
  v_current_cash INTEGER;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_admin_id THEN
    RAISE EXCEPTION '[FORBIDDEN] admin only';
  END IF;
  -- 1. 관리자 권한 검증
  SELECT role INTO v_admin_role FROM users WHERE user_id = p_admin_id;
  IF v_admin_role IS NULL OR UPPER(v_admin_role) != 'ADMIN' THEN
    RAISE EXCEPTION '권한 없음';
  END IF;

  -- 2. 출금 신청 조회
  SELECT * INTO v_payout
  FROM payout_requests
  WHERE id = p_payout_id
  FOR UPDATE;

  IF v_payout IS NULL THEN
    RAISE EXCEPTION '출금 신청을 찾을 수 없습니다.';
  END IF;

  IF v_payout.status NOT IN ('PENDING', 'HELD') THEN
    RAISE EXCEPTION '이미 처리된 출금 신청입니다. (현재 상태: %)', v_payout.status;
  END IF;

  IF p_action NOT IN ('APPROVE', 'REJECT') THEN
    RAISE EXCEPTION '올바르지 않은 액션입니다. (APPROVE 또는 REJECT)';
  END IF;

  -- 3. 승인 처리
  IF p_action = 'APPROVE' THEN

    -- 고수 잔액 조회 (행 잠금)
    SELECT current_cash INTO v_current_cash
    FROM pro_profiles
    WHERE pro_id = v_payout.pro_id
    FOR UPDATE;

    IF v_current_cash < v_payout.amount THEN
      RAISE EXCEPTION '승인 시점 잔액 부족. (보유: %, 신청: %)', v_current_cash, v_payout.amount;
    END IF;

    -- 잔액 차감
    UPDATE pro_profiles
    SET current_cash = current_cash - v_payout.amount
    WHERE pro_id = v_payout.pro_id;

    -- 원장 기록
    INSERT INTO cash_ledger (pro_id, tx_type, amount, balance_snapshot, description)
    VALUES (
      v_payout.pro_id,
      'ADMIN_DEDUCT',
      -v_payout.amount,
      v_current_cash - v_payout.amount,
      '출금 승인 처리 (신청 ID: ' || p_payout_id || ')'
    );

    -- 신청 상태 업데이트
    UPDATE payout_requests
    SET status      = 'APPROVED',
        admin_id    = p_admin_id,
        admin_note  = p_note,
        reviewed_at = NOW()
    WHERE id = p_payout_id;

  -- 4. 거절 처리
  ELSE
    UPDATE payout_requests
    SET status      = 'REJECTED',
        admin_id    = p_admin_id,
        admin_note  = p_note,
        reviewed_at = NOW()
    WHERE id = p_payout_id;
  END IF;

  RETURN jsonb_build_object(
    'success',    true,
    'payout_id',  p_payout_id,
    'action',     p_action,
    'pro_id',     v_payout.pro_id,
    'amount',     v_payout.amount
  );
END;
$function$;

revoke all on function public.admin_process_payout(uuid, uuid, text, text) from public, anon;
grant execute on function public.admin_process_payout(uuid, uuid, text, text) to authenticated;

-- ── H2. 요청 취소는 요청서 주인만 ──
-- cancel_request_and_invalidate
CREATE OR REPLACE FUNCTION public.cancel_request_and_invalidate(p_request_id uuid, p_customer_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_current_status TEXT;
  v_owner_id UUID;
  v_remaining_quotes BIGINT;
  v_remaining_notifs BIGINT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_customer_id THEN
    RAISE EXCEPTION '[NOT_OWNER] Only the request owner can cancel it.';
  END IF;
  SELECT status, customer_id INTO v_current_status, v_owner_id
  FROM match_requests
  WHERE request_id = p_request_id
  FOR UPDATE;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION '존재하지 않는 요청서입니다.';
  END IF;

  IF v_owner_id != p_customer_id THEN
    RAISE EXCEPTION '본인의 요청서만 취소할 수 있습니다.';
  END IF;

  IF v_current_status != 'OPEN' THEN
    RAISE EXCEPTION '이미 처리된 요청서입니다. (상태: %)', v_current_status;
  END IF;

  UPDATE match_requests
  SET status = 'CANCELED'
  WHERE request_id = p_request_id;

  UPDATE match_quotes
  SET is_read = true
  WHERE request_id = p_request_id
    AND is_read = false;

  UPDATE notifications
  SET is_read = true
  WHERE reference_id = p_request_id
    AND type IN ('QUOTE', 'MATCH')
    AND user_id = p_customer_id
    AND is_read = false;

  SELECT COUNT(*) INTO v_remaining_quotes
  FROM match_quotes mq
  JOIN match_requests mr ON mr.request_id = mq.request_id
  WHERE mr.customer_id = p_customer_id
    AND mq.is_read = false;

  SELECT COUNT(*) INTO v_remaining_notifs
  FROM notifications
  WHERE user_id = p_customer_id
    AND is_read = false
    AND type NOT IN ('CHAT', 'MATCH', 'QUOTE');

  RETURN jsonb_build_object(
    'success', true,
    'remaining_unread_quotes', v_remaining_quotes,
    'remaining_unread_notifs', v_remaining_notifs
  );
END;
$function$;

revoke all on function public.cancel_request_and_invalidate(uuid, uuid) from public, anon;
grant execute on function public.cancel_request_and_invalidate(uuid, uuid) to authenticated;

-- ── H3. 매칭 확정은 요청서 주인(고객)만 ──
-- confirm_match_and_close_others
CREATE OR REPLACE FUNCTION public.confirm_match_and_close_others(p_room_id uuid, p_customer_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_room RECORD;
  v_request_status TEXT;
  v_quote_id UUID;
  v_closed_rooms INT := 0;
  v_rejected_quotes INT := 0;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_customer_id THEN
    RAISE EXCEPTION '[FORBIDDEN] Only the customer can confirm the match.';
  END IF;
  SELECT room_id, request_id, pro_id, customer_id, status
  INTO v_room
  FROM chat_rooms
  WHERE room_id = p_room_id
  FOR UPDATE;

  IF v_room IS NULL THEN
    RAISE EXCEPTION '존재하지 않는 채팅방입니다.';
  END IF;

  IF v_room.customer_id != p_customer_id THEN
    RAISE EXCEPTION '권한이 없습니다. 해당 채팅방의 고객만 매칭을 확정할 수 있습니다.';
  END IF;

  IF (SELECT customer_id FROM match_requests WHERE request_id = v_room.request_id) IS DISTINCT FROM p_customer_id THEN
    RAISE EXCEPTION '[FORBIDDEN] Only the request owner can confirm the match.';
  END IF;
  IF v_room.status != 'OPEN' THEN
    RAISE EXCEPTION '이미 처리된 채팅방입니다. (현재 상태: %)', v_room.status;
  END IF;

  SELECT status INTO v_request_status
  FROM match_requests
  WHERE request_id = v_room.request_id
  FOR UPDATE;

  IF v_request_status = 'MATCHED' THEN
    RAISE EXCEPTION '이미 다른 고수님과 매칭이 완료된 요청입니다.';
  END IF;

  IF v_request_status != 'OPEN' THEN
    RAISE EXCEPTION '매칭을 확정할 수 없는 요청 상태입니다. (현재: %)', v_request_status;
  END IF;

  UPDATE match_requests
  SET status = 'MATCHED'
  WHERE request_id = v_room.request_id;

  SELECT quote_id INTO v_quote_id
  FROM match_quotes
  WHERE request_id = v_room.request_id
    AND pro_id = v_room.pro_id
  LIMIT 1;

  IF v_quote_id IS NULL THEN
    RAISE EXCEPTION '해당 고수의 견적을 찾을 수 없습니다.';
  END IF;

  UPDATE match_quotes
  SET status = 'ACCEPTED'
  WHERE quote_id = v_quote_id;

  UPDATE chat_rooms
  SET status = 'MATCHED'
  WHERE room_id = p_room_id;

  UPDATE match_quotes
  SET status = 'REJECTED'
  WHERE request_id = v_room.request_id
    AND quote_id != v_quote_id;

  GET DIAGNOSTICS v_rejected_quotes = ROW_COUNT;

  -- ── 신규 추가: 패배 고수 방에 SYSTEM_CLOSE 메시지 INSERT (실시간 감지용) ──
  -- 반드시 아래 UPDATE보다 먼저 실행 (status = 'OPEN' 조건 매칭)
  INSERT INTO chat_messages (room_id, sender_id, receiver_id, content, message_type)
  SELECT
    cr.room_id,
    p_customer_id,
    cr.pro_id,
    '다른 고수님과 매칭이 확정되어 채팅방이 종료되었습니다.',
    'SYSTEM_CLOSE'
  FROM chat_rooms cr
  WHERE cr.request_id = v_room.request_id
    AND cr.room_id != p_room_id
    AND cr.status = 'OPEN';

  UPDATE chat_rooms
  SET status = 'CLOSED'
  WHERE request_id = v_room.request_id
    AND room_id != p_room_id
    AND status = 'OPEN';

  GET DIAGNOSTICS v_closed_rooms = ROW_COUNT;

  INSERT INTO notifications (user_id, sender_id, type, message, reference_id, is_read)
  VALUES (
    v_room.pro_id,
    p_customer_id,
    'MATCH_SUCCESS',
    '고객님과 매칭이 성사되었습니다.',
    v_room.request_id,
    false
  );

  INSERT INTO chat_messages (room_id, sender_id, receiver_id, content, message_type)
  VALUES (
    p_room_id,
    p_customer_id,
    v_room.pro_id,
    '🎉 고객님이 고수님과 서비스를 진행하기로 확정하셨습니다. 지금 바로 일정을 조율해보세요!',
    'TEXT'
  );

  RETURN jsonb_build_object(
    'success', true,
    'matched_quote_id', v_quote_id,
    'rejected_quotes', v_rejected_quotes,
    'closed_orphan_rooms', v_closed_rooms
  );
END;
$function$;

revoke all on function public.confirm_match_and_close_others(uuid, uuid) from public, anon;
grant execute on function public.confirm_match_and_close_others(uuid, uuid) to authenticated;
revoke all on function public.confirm_match(uuid, uuid) from public, anon, authenticated;

-- ── H4. 채팅방은 견적을 받은 고객만 OPEN 으로 만든다, 후기는 매칭된 방의 그 고수에게만 1~5점 ──
drop policy if exists "chat_rooms_insert_participant" on public.chat_rooms;
drop policy if exists "chat_rooms_update_participant" on public.chat_rooms;
drop policy if exists "chat_rooms_insert_customer_quoted" on public.chat_rooms;
create policy "chat_rooms_insert_customer_quoted" on public.chat_rooms for insert to authenticated with check (
    customer_id = (select auth.uid()) and status = 'OPEN'
    and exists (select 1 from public.match_requests mr join public.match_quotes mq on mq.request_id = mr.request_id
                where mr.request_id = chat_rooms.request_id and mr.customer_id = (select auth.uid()) and mq.pro_id = chat_rooms.pro_id));
drop policy if exists "reviews_insert_matched_customer_only" on public.reviews;
drop policy if exists "reviews_insert_matched_customer_only" on public.reviews;
create policy "reviews_insert_matched_customer_only" on public.reviews for insert to authenticated with check (
    customer_id = (select auth.uid()) and rating between 1 and 5
    and coalesce(is_hidden, false) = false and coalesce(is_featured_on_main, false) = false
    and exists (select 1 from public.chat_rooms cr join public.match_requests mr on mr.request_id = cr.request_id
                where cr.room_id = reviews.room_id and cr.customer_id = (select auth.uid()) and cr.pro_id = reviews.pro_id
                  and cr.status = 'MATCHED' and mr.customer_id = (select auth.uid()) and mr.status = 'MATCHED'));
alter table public.reviews drop constraint if exists reviews_rating_range;
alter table public.reviews add constraint reviews_rating_range check (rating between 1 and 5);
create unique index if not exists chat_rooms_request_pro_uniq on public.chat_rooms (request_id, pro_id);
revoke all on function public.submit_verified_review(uuid, uuid, numeric, text) from public, anon, authenticated;

-- ── H5·M7. 저장소: 비로그인은 요청서 사진(requests/)만 올릴 수 있고, 덮어쓰기·목록 보기는 본인 파일만. 배너 등은 관리자만 ──
drop policy if exists "Allow public INSERT on quote_images" on storage.objects;
drop policy if exists "Allow public SELECT on quote_images" on storage.objects;
drop policy if exists "Allow public UPDATE on quote_images" on storage.objects;
drop policy if exists "Pro Update Access" on storage.objects;
drop policy if exists "Pro Upload Access" on storage.objects;
drop policy if exists "Public Access" on storage.objects;
drop policy if exists "Avatar auth update" on storage.objects;
drop policy if exists "Avatar auth upload" on storage.objects;
drop policy if exists "qi_anon_request_upload" on storage.objects;
create policy "qi_anon_request_upload" on storage.objects for insert to anon with check (bucket_id = 'quote_images' and (storage.foldername(name))[1] = 'requests');
drop policy if exists "qi_user_insert" on storage.objects;
create policy "qi_user_insert" on storage.objects for insert to authenticated with check (bucket_id = 'quote_images'
    and (storage.foldername(name))[1] in ('quotes', 'templates', 'requests', 'inquiries') and coalesce((storage.foldername(name))[2], '') <> 'replies');
drop policy if exists "qi_owner_select" on storage.objects;
create policy "qi_owner_select" on storage.objects for select to authenticated using (bucket_id = 'quote_images' and owner = (select auth.uid()));
drop policy if exists "qi_owner_update" on storage.objects;
create policy "qi_owner_update" on storage.objects for update to authenticated using (bucket_id = 'quote_images' and owner = (select auth.uid())) with check (bucket_id = 'quote_images' and owner = (select auth.uid()));
drop policy if exists "qi_staff_all" on storage.objects;
create policy "qi_staff_all" on storage.objects for all to authenticated using (bucket_id = 'quote_images' and (select public.is_staff(true))) with check (bucket_id = 'quote_images' and (select public.is_staff(true)));
drop policy if exists "avatars_own_update" on storage.objects;
create policy "avatars_own_update" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'] where id = 'service_images';

-- ── H9. 요청 취소·만료를 항상 실패시키던 트리거 제거 (뷰에 없는 칸에 씀). 노쇼 집계는 auto_detect_noshow 가 users 에 직접 한다 ──
drop trigger if exists trg_track_noshow on public.match_requests;

-- ── M2. 채팅: 참여자는 일반 글(TEXT, 2000자 이하)만 쓰고, 상대 메시지의 읽음 표시만 바꾼다. 관리자 시스템 메시지 허용 ──
drop policy if exists "chat_messages_insert_participant" on public.chat_messages;
drop policy if exists "chat_messages_update_read" on public.chat_messages;
drop policy if exists "chat_messages_insert_participant" on public.chat_messages;
create policy "chat_messages_insert_participant" on public.chat_messages for insert to authenticated with check (
    sender_id = (select auth.uid()) and message_type = 'TEXT' and char_length(content) between 1 and 2000
    and exists (select 1 from public.chat_rooms cr where cr.room_id = chat_messages.room_id
                and (cr.customer_id = (select auth.uid()) or cr.pro_id = (select auth.uid())) and cr.status in ('OPEN', 'MATCHED'))
    and not exists (select 1 from public.users u where u.user_id = (select auth.uid()) and u.status = 'SUSPENDED'
                    and (u.suspended_until is null or u.suspended_until > now())));
drop policy if exists "chat_messages_insert_staff" on public.chat_messages;
create policy "chat_messages_insert_staff" on public.chat_messages for insert to authenticated with check (sender_id = (select auth.uid()) and (select public.is_staff(true)));
drop policy if exists "chat_messages_update_read" on public.chat_messages;
create policy "chat_messages_update_read" on public.chat_messages for update to authenticated
    using (sender_id is distinct from (select auth.uid()) and exists (select 1 from public.chat_rooms cr where cr.room_id = chat_messages.room_id
           and (cr.customer_id = (select auth.uid()) or cr.pro_id = (select auth.uid()))))
    with check (sender_id is distinct from (select auth.uid()));
revoke update on public.chat_messages from anon, authenticated;
grant update (is_read) on public.chat_messages to authenticated;

-- ── M1. 알림은 DB 트리거가 만든다 (브라우저가 남에게 알림을 못 쓰게). 고객 브라우저가 고수 알림을 보내던 방식도 대체 ──
create or replace function public.notify_pros_on_new_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_service text;
  v_main_region text := btrim(split_part(coalesce(new.region, ''), ',', 1));
begin
  select coalesce(nullif(c.name_en, ''), new.service_type) into v_service
  from public.categories c where c.id = new.category_id or c.name = new.service_type
  order by (c.id = new.category_id) desc limit 1;
  v_service := coalesce(v_service, new.service_type);
  if v_service is null then return new; end if;
  insert into public.notifications (user_id, sender_id, type, message, reference_id, is_read)
  select p.pro_id, null, 'MATCH', '[' || v_service || '] A new service request has arrived. Send your quote!', new.request_id, false
  from public.pro_profiles p
  join public.users u on u.user_id = p.pro_id and u.role = 'PRO'
  where p.is_accepting_requests is distinct from false
    and p.pro_id <> new.customer_id
    and jsonb_typeof(p.services) = 'array' and jsonb_array_length(p.services) > 0
    and btrim(coalesce(p.region, '')) <> ''
    and p.services ? v_service
    and (p.region like '%전체%' or v_main_region like '%전체%' or (v_main_region <> '' and position(v_main_region in p.region) > 0));
  return new;
end $$;
drop trigger if exists trg_notify_pros_on_new_request on public.match_requests;
create trigger trg_notify_pros_on_new_request after insert on public.match_requests
  for each row execute function public.notify_pros_on_new_request();

create or replace function public.notify_customer_on_new_quote() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, sender_id, type, message, reference_id, is_read)
  select mr.customer_id, new.pro_id, 'QUOTE', 'You have a new quote! Check it out now.', new.request_id, false
  from public.match_requests mr where mr.request_id = new.request_id;
  return new;
end $$;
drop trigger if exists trg_notify_customer_on_new_quote on public.match_quotes;
create trigger trg_notify_customer_on_new_quote after insert on public.match_quotes
  for each row execute function public.notify_customer_on_new_quote();

create or replace function public.notify_on_chat_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.message_type = 'TEXT' and new.sender_id is not null and new.receiver_id is not null and new.receiver_id <> new.sender_id then
    insert into public.notifications (user_id, sender_id, type, message, reference_id, is_read)
    values (new.receiver_id, new.sender_id, 'CHAT', 'You have a new chat message.', new.room_id, false);
  end if;
  return new;
end $$;
drop trigger if exists trg_notify_on_chat_message on public.chat_messages;
create trigger trg_notify_on_chat_message after insert on public.chat_messages
  for each row execute function public.notify_on_chat_message();

create or replace function public.notify_pro_on_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, sender_id, type, message, reference_id, is_read)
  select new.pro_id, new.customer_id, 'SYSTEM', 'A customer left a ⭐' || regexp_replace(new.rating::text, '[.]0+$', '') || '-star review.', cr.request_id, false
  from public.chat_rooms cr where cr.room_id = new.room_id;
  return new;
end $$;
drop trigger if exists trg_notify_pro_on_review on public.reviews;
create trigger trg_notify_pro_on_review after insert on public.reviews
  for each row execute function public.notify_pro_on_review();

revoke all on function public.notify_pros_on_new_request(), public.notify_customer_on_new_quote(), public.notify_on_chat_message(), public.notify_pro_on_review() from public, anon, authenticated;
drop policy if exists "notifications_insert_as_sender" on public.notifications;
drop policy if exists "notifications_insert_staff" on public.notifications;
create policy "notifications_insert_staff" on public.notifications for insert to authenticated with check ((select public.is_staff(true)));

-- ── M3. 48시간 지난 요청은 15분마다 자동 마감(CLOSED). 노쇼는 마감된 날 한 번만 센다. 예약 함수는 아무도 직접 못 부른다 ──
-- auto_detect_noshow
CREATE OR REPLACE FUNCTION public.auto_detect_noshow()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- 노쇼 감지: 견적 열람 후 48시간 내 매칭 없는 요청의 고객 노쇼 카운트 증가
    UPDATE public.users u
    SET 
        consecutive_noshow = u.consecutive_noshow + 1,
        total_noshow = u.total_noshow + 1
    WHERE u.user_id IN (
        SELECT DISTINCT mr.customer_id
        FROM match_requests mr
        JOIN match_quotes mq ON mq.request_id = mr.request_id
        WHERE mq.is_read = TRUE
          AND mq.is_matched = FALSE
          AND mr.status IN ('OPEN', 'CLOSED')
          AND mr.created_at + INTERVAL '48 hours' <= NOW()
          AND mr.created_at + INTERVAL '48 hours' > NOW() - INTERVAL '1 day'
          AND NOT EXISTS (
              SELECT 1 FROM match_quotes mq2
              WHERE mq2.request_id = mr.request_id
              AND mq2.is_matched = TRUE
          )
    );

    -- 어뷰저 자동 적발 (3-15-0 조건)
    UPDATE public.users u
    SET
        is_flagged = TRUE,
        flagged_at = NOW()
    WHERE u.role = 'CUSTOMER'
      AND u.is_flagged = FALSE
      AND u.consecutive_noshow >= 3
      AND (
          SELECT COUNT(*) FROM match_quotes mq
          JOIN match_requests mr ON mq.request_id = mr.request_id
          WHERE mr.customer_id = u.user_id AND mq.is_read = TRUE
      ) >= 15
      AND (
          SELECT COUNT(*) FROM match_requests
          WHERE customer_id = u.user_id
      ) >= 5
      AND (
          SELECT COUNT(*) FROM match_quotes mq
          JOIN match_requests mr ON mq.request_id = mr.request_id
          WHERE mr.customer_id = u.user_id AND mq.is_matched = TRUE
      ) = 0;
END;
$function$;

revoke all on function public.auto_close_expired_requests(), public.auto_detect_noshow(), public.expire_bonus_cash() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname in ('auto-close-expired-requests', 'purge-old-notifications');
select cron.schedule('auto-close-expired-requests', '*/15 * * * *', $cron$select public.auto_close_expired_requests();$cron$);
select cron.schedule('purge-old-notifications', '30 3 * * *', $cron$delete from public.notifications where (is_read and created_at < now() - interval '30 days') or created_at < now() - interval '90 days';$cron$);

-- ── M4. 새 요청서의 생성 시각·상태·견적 수는 DB 가 정한다. 정지 회원 차단, 하루 5건 제한 ──
create or replace function public.normalize_new_request() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.is_client_request() then
    new.created_at := now();
    new.status := 'OPEN';
    new.quote_count := 0;
    new.expires_at := now() + interval '48 hours';
    if exists (select 1 from public.users u where u.user_id = new.customer_id and u.status = 'SUSPENDED'
               and (u.suspended_until is null or u.suspended_until > now())) then
      raise exception '[SUSPENDED] Your account is suspended.';
    end if;
    if (select count(*) from public.match_requests r where r.customer_id = new.customer_id and r.created_at > now() - interval '24 hours') >= 5 then
      raise exception '[RATE_LIMIT] You can post up to 5 requests a day.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_normalize_new_request on public.match_requests;
create trigger trg_normalize_new_request before insert on public.match_requests
  for each row execute function public.normalize_new_request();

-- ── M5. 견적 읽음 표시는 그 요청서 주인만 (전체 검색 대신 기본키로) ──
-- mark_quote_as_read
CREATE OR REPLACE FUNCTION public.mark_quote_as_read(p_quote_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_updated_rows integer;
BEGIN
  UPDATE match_quotes mq
  SET is_read = true
  FROM match_requests mr
  WHERE mq.quote_id = p_quote_id::uuid
    AND mr.request_id = mq.request_id
    AND mr.customer_id = auth.uid(); -- 텍스트로 강제 변환하여 100% 매칭 보장

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  
  -- 실제 업데이트된 데이터가 있으면 true, 없으면 false 반환
  IF v_updated_rows > 0 THEN
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$function$;

revoke all on function public.mark_quote_as_read(text) from public, anon;
grant execute on function public.mark_quote_as_read(text) to authenticated;
revoke all on function public.mark_messages_as_read(uuid, uuid) from public, anon, authenticated;

-- ── M10. 운영 DB 전체를 지우는 시험용 함수 실행 금지 (함수는 남겨 둠) ──
revoke all on function public.reset_test_transaction_data() from public, anon, authenticated;

-- ── L2. 문의·신고를 쓸 때 관리자 답변·처리 칸은 비워야 한다. L13 검색 실패 기록 길이 제한 ──
drop policy if exists "Users can insert their own inquiries" on public.inquiries;
drop policy if exists "Users can insert their own inquiries" on public.inquiries;
create policy "Users can insert their own inquiries" on public.inquiries for insert to public with check (auth.uid() = user_id and admin_reply is null and admin_reply_images is null);
drop policy if exists "신고 등록 본인만" on public.reports;
drop policy if exists "신고 등록 본인만" on public.reports;
create policy "신고 등록 본인만" on public.reports for insert to public with check (auth.uid() = reporter_id and admin_note is null and reviewed_by is null and reviewed_at is null and coalesce(status, 'pending') = 'pending');
drop policy if exists "Anyone can insert search_fail_logs" on public.search_fail_logs;
drop policy if exists "Anyone can insert search_fail_logs" on public.search_fail_logs;
create policy "Anyone can insert search_fail_logs" on public.search_fail_logs for insert to public with check (char_length(keyword) between 1 and 100);

-- ── 색인 (자주 쓰는 조회: 알림 배지, 채팅, 요청 목록, 후기, 원장) ──
create index if not exists idx_notifications_user_unread_type on public.notifications (user_id, type) where is_read = false;
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists idx_notifications_reference_user on public.notifications (reference_id, user_id);
create index if not exists idx_chat_messages_room_created on public.chat_messages (room_id, created_at desc);
create index if not exists idx_chat_messages_receiver_unread on public.chat_messages (receiver_id, room_id) where is_read = false;
create index if not exists idx_chat_rooms_customer_created on public.chat_rooms (customer_id, created_at desc);
create index if not exists idx_chat_rooms_pro_created on public.chat_rooms (pro_id, created_at desc);
create index if not exists idx_match_requests_customer_created on public.match_requests (customer_id, created_at desc);
create index if not exists idx_match_requests_open_created on public.match_requests (created_at desc) where status = 'OPEN';
create index if not exists idx_match_requests_open_category on public.match_requests (category_id, created_at desc) where status = 'OPEN';
create index if not exists idx_reviews_pro_created on public.reviews (pro_id, created_at desc);
create index if not exists idx_reviews_customer on public.reviews (customer_id);
create index if not exists idx_cash_ledger_pro_created on public.cash_ledger (pro_id, created_at desc);
create index if not exists idx_cash_ledger_ref_pro_type on public.cash_ledger (reference_id, pro_id, tx_type);
create index if not exists idx_users_referred_by on public.users (referred_by);

commit;

