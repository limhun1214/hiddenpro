-- 2026-12-06 2단계: 매칭 확정·요청 취소의 한국어 문장을 영어/코드로 (필리핀 사용자에게 한국어가 보이던 문제)
-- 매칭 확정 채팅 메시지는 message_type 'SYSTEM_MATCHED' + 내용 'MATCH_CONFIRMED', 다른 방 종료는 'ROOM_CLOSED_OTHER_MATCHED' 코드로 저장하고
-- 화면이 사용자 언어로 번역해 보여 준다. 새 화면 배포 뒤에 실행한다. 되돌리기: database/rollback/20261206_system_messages_english_rollback.sql
begin;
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
    RAISE EXCEPTION '[NOT_FOUND] This request does not exist.';
  END IF;

  IF v_owner_id != p_customer_id THEN
    RAISE EXCEPTION '[NOT_OWNER] Only the request owner can cancel it.';
  END IF;

  IF v_current_status != 'OPEN' THEN
    RAISE EXCEPTION '[ALREADY_PROCESSED] This request can no longer be canceled (status: %).', v_current_status;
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
    RAISE EXCEPTION '[NOT_FOUND] This chat room does not exist.';
  END IF;

  IF v_room.customer_id != p_customer_id THEN
    RAISE EXCEPTION '[FORBIDDEN] Only the customer of this chat can confirm the match.';
  END IF;

  IF (SELECT customer_id FROM match_requests WHERE request_id = v_room.request_id) IS DISTINCT FROM p_customer_id THEN
    RAISE EXCEPTION '[FORBIDDEN] Only the request owner can confirm the match.';
  END IF;
  IF v_room.status != 'OPEN' THEN
    RAISE EXCEPTION '[ALREADY_PROCESSED] This chat room is already closed or matched (status: %).', v_room.status;
  END IF;

  SELECT status INTO v_request_status
  FROM match_requests
  WHERE request_id = v_room.request_id
  FOR UPDATE;

  IF v_request_status = 'MATCHED' THEN
    RAISE EXCEPTION '[ALREADY_MATCHED] This request is already matched with another pro.';
  END IF;

  IF v_request_status != 'OPEN' THEN
    RAISE EXCEPTION '[NOT_OPEN] This request can no longer be matched (status: %).', v_request_status;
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
    RAISE EXCEPTION '[QUOTE_NOT_FOUND] No quote from this pro was found.';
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
    'ROOM_CLOSED_OTHER_MATCHED',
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
    'The customer confirmed the service with you. Coordinate the schedule in chat.',
    v_room.request_id,
    false
  );

  INSERT INTO chat_messages (room_id, sender_id, receiver_id, content, message_type)
  VALUES (
    p_room_id,
    p_customer_id,
    v_room.pro_id,
    'MATCH_CONFIRMED',
    'SYSTEM_MATCHED'
  );

  RETURN jsonb_build_object(
    'success', true,
    'matched_quote_id', v_quote_id,
    'rejected_quotes', v_rejected_quotes,
    'closed_orphan_rooms', v_closed_rooms
  );
END;
$function$;
commit;
