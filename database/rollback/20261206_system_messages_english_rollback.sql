-- 2단계 되돌리기: 두 함수의 이전 본문(보안 강화 적용 후, 한국어 문장)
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
commit;
