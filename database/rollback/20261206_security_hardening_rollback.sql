-- 2026-12-06 보안 강화 되돌리기 (원래 함수·정책 그대로 복원)
begin;

-- 새로 만든 정책 삭제

drop policy if exists "users_select_self_or_staff" on public.users;
drop policy if exists "users_select_pro_matched_customers" on public.users;
drop policy if exists "users_select_customer_matched_pros" on public.users;
drop policy if exists "match_requests_select_quoted_pro" on public.match_requests;
drop policy if exists "chat_rooms_insert_customer_quoted" on public.chat_rooms;
drop policy if exists "reviews_insert_matched_customer_only" on public.reviews;
drop policy if exists "qi_anon_request_upload" on storage.objects;
drop policy if exists "qi_user_insert" on storage.objects;
drop policy if exists "qi_owner_select" on storage.objects;
drop policy if exists "qi_owner_update" on storage.objects;
drop policy if exists "qi_staff_all" on storage.objects;
drop policy if exists "avatars_own_update" on storage.objects;
drop policy if exists "chat_messages_insert_participant" on public.chat_messages;
drop policy if exists "chat_messages_insert_staff" on public.chat_messages;
drop policy if exists "chat_messages_update_read" on public.chat_messages;
drop policy if exists "notifications_insert_staff" on public.notifications;
drop policy if exists "Users can insert their own inquiries" on public.inquiries;
drop policy if exists "신고 등록 본인만" on public.reports;
drop policy if exists "Anyone can insert search_fail_logs" on public.search_fail_logs;

-- 원래 정책·설정 복원

create policy "admin_search_users_by_email" on public.users as permissive for SELECT to authenticated using ((COALESCE((((current_setting('request.jwt.claims'::text, true))::jsonb -> 'app_metadata'::text) ->> 'role'::text), (((current_setting('request.jwt.claims'::text, true))::jsonb -> 'user_metadata'::text) ->> 'role'::text)) = ANY (ARRAY['ADMIN'::text, 'ADMIN_OPERATION'::text, 'ADMIN_VIEWER'::text])));

create policy "users_select_jwt_safe" on public.users as permissive for SELECT to authenticated using (((user_id = auth.uid()) OR (COALESCE((((current_setting('request.jwt.claims'::text, true))::jsonb -> 'app_metadata'::text) ->> 'role'::text), (((current_setting('request.jwt.claims'::text, true))::jsonb -> 'user_metadata'::text) ->> 'role'::text)) = ANY (ARRAY['ADMIN'::text, 'ADMIN_OPERATION'::text, 'ADMIN_VIEWER'::text]))));

create policy "users_select_pro_matched_customers" on public.users as permissive for SELECT to public using (((role = 'CUSTOMER'::user_role) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'PRO'::text) OR (COALESCE((((current_setting('request.jwt.claims'::text, true))::jsonb -> 'app_metadata'::text) ->> 'role'::text), (((current_setting('request.jwt.claims'::text, true))::jsonb -> 'user_metadata'::text) ->> 'role'::text)) = 'PRO'::text)) AND ((EXISTS ( SELECT 1
   FROM (match_requests mr
     JOIN match_quotes mq ON ((mq.request_id = mr.request_id)))
  WHERE ((mr.customer_id = users.user_id) AND (mq.pro_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM match_requests mr
  WHERE ((mr.customer_id = users.user_id) AND (mr.status = 'OPEN'::request_status)))))));

create policy "users_select_customer_matched_pros" on public.users as permissive for SELECT to public using (((role = 'PRO'::user_role) AND (((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'CUSTOMER'::text) AND (EXISTS ( SELECT 1
   FROM (match_requests mr
     JOIN match_quotes mq ON ((mq.request_id = mr.request_id)))
  WHERE ((mq.pro_id = users.user_id) AND (mr.customer_id = auth.uid()))))));

drop trigger if exists trg_sync_role_to_app_metadata on public.users;
drop function if exists public.sync_role_to_app_metadata();

grant execute on function public.update_nickname(uuid, text, boolean), public.update_pro_services(uuid, text, text, text, jsonb),
  public.update_avatar_with_cooldown(uuid, text, integer), public.update_nickname_with_cooldown(uuid, text, integer) to public, anon, authenticated;

grant execute on function public.confirm_match(uuid, uuid) to public, anon, authenticated;

create policy "chat_rooms_insert_participant" on public.chat_rooms as permissive for INSERT to authenticated with check (((customer_id = auth.uid()) OR (pro_id = auth.uid())));

create policy "chat_rooms_update_participant" on public.chat_rooms as permissive for UPDATE to authenticated using (((customer_id = auth.uid()) OR (pro_id = auth.uid())));

create policy "reviews_insert_matched_customer_only" on public.reviews as permissive for INSERT to authenticated with check (((customer_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM chat_rooms cr
  WHERE ((cr.room_id = reviews.room_id) AND (cr.customer_id = auth.uid()) AND (cr.status = 'MATCHED'::room_status))))));

alter table public.reviews drop constraint if exists reviews_rating_range;
drop index if exists public.chat_rooms_request_pro_uniq;
grant execute on function public.submit_verified_review(uuid, uuid, numeric, text) to public, anon, authenticated;

create policy "Allow public INSERT on quote_images" on storage.objects as permissive for INSERT to public with check ((bucket_id = 'quote_images'::text));

create policy "Allow public SELECT on quote_images" on storage.objects as permissive for SELECT to public using ((bucket_id = 'quote_images'::text));

create policy "Allow public UPDATE on quote_images" on storage.objects as permissive for UPDATE to public using ((bucket_id = 'quote_images'::text));

create policy "Pro Update Access" on storage.objects as permissive for UPDATE to public using ((bucket_id = 'quote_images'::text));

create policy "Pro Upload Access" on storage.objects as permissive for INSERT to public with check ((bucket_id = 'quote_images'::text));

create policy "Public Access" on storage.objects as permissive for SELECT to public using ((bucket_id = 'quote_images'::text));

create policy "Avatar auth update" on storage.objects as permissive for UPDATE to public using (((bucket_id = 'avatars'::text) AND (auth.role() = 'authenticated'::text)));

create policy "Avatar auth upload" on storage.objects as permissive for INSERT to public with check (((bucket_id = 'avatars'::text) AND (auth.role() = 'authenticated'::text)));

update storage.buckets set file_size_limit = null, allowed_mime_types = null where id = 'service_images';

create trigger trg_track_noshow after update on public.match_requests for each row execute function public.fn_track_user_noshow();

create policy "chat_messages_insert_participant" on public.chat_messages as permissive for INSERT to authenticated with check (((sender_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM chat_rooms cr
  WHERE ((cr.room_id = chat_messages.room_id) AND ((cr.customer_id = auth.uid()) OR (cr.pro_id = auth.uid()))))) AND (NOT (EXISTS ( SELECT 1
   FROM users u
  WHERE ((u.user_id = auth.uid()) AND (u.status = 'SUSPENDED'::user_status) AND ((u.suspended_until IS NULL) OR (u.suspended_until > now()))))))));

create policy "chat_messages_update_read" on public.chat_messages as permissive for UPDATE to authenticated using ((EXISTS ( SELECT 1
   FROM chat_rooms cr
  WHERE ((cr.room_id = chat_messages.room_id) AND ((cr.customer_id = auth.uid()) OR (cr.pro_id = auth.uid())))))) with check ((EXISTS ( SELECT 1
   FROM chat_rooms cr
  WHERE ((cr.room_id = chat_messages.room_id) AND ((cr.customer_id = auth.uid()) OR (cr.pro_id = auth.uid()))))));

grant update on public.chat_messages to anon, authenticated;

create policy "notifications_insert_as_sender" on public.notifications as permissive for INSERT to authenticated with check (((sender_id IS NULL) OR (sender_id = auth.uid())));

drop trigger if exists trg_notify_pros_on_new_request on public.match_requests;
drop trigger if exists trg_notify_customer_on_new_quote on public.match_quotes;
drop trigger if exists trg_notify_on_chat_message on public.chat_messages;
drop trigger if exists trg_notify_pro_on_review on public.reviews;
drop function if exists public.notify_pros_on_new_request(), public.notify_customer_on_new_quote(), public.notify_on_chat_message(), public.notify_pro_on_review();

select cron.unschedule(jobid) from cron.job where jobname in ('auto-close-expired-requests', 'purge-old-notifications');
grant execute on function public.auto_close_expired_requests(), public.auto_detect_noshow(), public.expire_bonus_cash() to public, anon, authenticated;

drop trigger if exists trg_normalize_new_request on public.match_requests;
drop function if exists public.normalize_new_request();

grant execute on function public.mark_quote_as_read(text), public.mark_messages_as_read(uuid, uuid) to public, anon, authenticated;

grant execute on function public.reset_test_transaction_data() to authenticated;

create policy "Users can insert their own inquiries" on public.inquiries as permissive for INSERT to public with check ((auth.uid() = user_id));

create policy "신고 등록 본인만" on public.reports as permissive for INSERT to public with check ((auth.uid() = reporter_id));

create policy "Anyone can insert search_fail_logs" on public.search_fail_logs as permissive for INSERT to public with check (true);

drop index if exists public.idx_notifications_user_unread_type, public.idx_notifications_user_created, public.idx_notifications_reference_user,
  public.idx_chat_messages_room_created, public.idx_chat_messages_receiver_unread, public.idx_chat_rooms_customer_created, public.idx_chat_rooms_pro_created,
  public.idx_match_requests_customer_created, public.idx_match_requests_open_created, public.idx_match_requests_open_category,
  public.idx_reviews_pro_created, public.idx_reviews_customer, public.idx_cash_ledger_pro_created, public.idx_cash_ledger_ref_pro_type, public.idx_users_referred_by;

-- 원래 함수 본문

-- get_all_pro_profiles (원래 본문)
CREATE OR REPLACE FUNCTION public.get_all_pro_profiles()
 RETURNS SETOF pro_profiles
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY SELECT * FROM pro_profiles;
END;
$function$;

-- get_user_emails (원래 본문)
CREATE OR REPLACE FUNCTION public.get_user_emails(p_user_ids uuid[])
 RETURNS TABLE(user_id uuid, email text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    RETURN QUERY
    SELECT au.id AS user_id, au.email::TEXT AS email
    FROM auth.users au
    WHERE au.id = ANY(p_user_ids);
END;
$function$;

-- get_user_last_sign_in (원래 본문)
CREATE OR REPLACE FUNCTION public.get_user_last_sign_in(p_user_ids uuid[])
 RETURNS TABLE(user_id uuid, last_sign_in_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    RETURN QUERY
    SELECT au.id AS user_id,
           COALESCE(au.last_sign_in_at, au.updated_at) AS last_sign_in_at
    FROM auth.users au
    WHERE au.id = ANY(p_user_ids);
END;
$function$;

-- get_admin_unread_counts (원래 본문)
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

-- upsert_admin_read_marker (원래 본문)
CREATE OR REPLACE FUNCTION public.upsert_admin_read_marker(p_marker_key text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO admin_read_markers (admin_id, marker_key, last_checked_at)
  VALUES (auth.uid(), p_marker_key, now())
  ON CONFLICT (admin_id, marker_key)
  DO UPDATE SET last_checked_at = now();
END;
$function$;

-- map_search_tag_to_category (원래 본문)
CREATE OR REPLACE FUNCTION public.map_search_tag_to_category(target_keyword character varying, target_category character varying)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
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

-- ignore_search_fail_keyword (원래 본문)
CREATE OR REPLACE FUNCTION public.ignore_search_fail_keyword(target_keyword character varying)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    -- 해당 키워드 완전히 삭제
    DELETE FROM public.search_fail_logs WHERE keyword = target_keyword;
END;
$function$;

-- update_nickname (원래 본문)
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
BEGIN
    IF NOT p_is_admin THEN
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

-- admin_process_payout (원래 본문)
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
  -- 1. 관리자 권한 검증
  SELECT role INTO v_admin_role FROM users WHERE user_id = p_admin_id;
  IF v_admin_role IS NULL OR UPPER(v_admin_role) != 'ADMIN' THEN
    RAISE EXCEPTION '권한 없음';
  END IF;

  -- 2. 출금 신청 조회
  SELECT * INTO v_payout
  FROM payout_requests
  WHERE id = p_payout_id;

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

-- cancel_request_and_invalidate (원래 본문)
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

-- confirm_match_and_close_others (원래 본문)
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

-- auto_detect_noshow (원래 본문)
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
          AND mr.status = 'OPEN'
          AND mq.created_at < NOW() - INTERVAL '48 hours'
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

-- mark_quote_as_read (원래 본문)
CREATE OR REPLACE FUNCTION public.mark_quote_as_read(p_quote_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_updated_rows integer;
BEGIN
  UPDATE match_quotes
  SET is_read = true
  WHERE quote_id::text = p_quote_id; -- 텍스트로 강제 변환하여 100% 매칭 보장

  GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
  
  -- 실제 업데이트된 데이터가 있으면 true, 없으면 false 반환
  IF v_updated_rows > 0 THEN
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$function$;

revoke all on function public.is_staff(boolean), public.assert_staff(boolean), public.pro_quoted_request(uuid) from authenticated;

drop function if exists public.assert_staff(boolean), public.is_staff(boolean), public.pro_quoted_request(uuid);

commit;
