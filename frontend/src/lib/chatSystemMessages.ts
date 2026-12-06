/**
 * 채팅 시스템 메시지 분류.
 * 새 방식: message_type = SYSTEM_MATCHED / SYSTEM_CLOSE + 코드 content (MATCH_CONFIRMED, ROOM_CLOSED_OTHER_MATCHED)
 * 옛 방식(한글 본문)도 호환한다.
 */
export type ChatSystemKind = "MATCHED" | "CLOSED_OTHER";

const LEGACY_MATCH_TEXT = "진행하기로 확정하셨습니다";
const LEGACY_CLOSE_TEXT = "다른 고수님과 매칭이 확정되어";

export function getChatSystemKind(msg: {
  message_type?: string | null;
  content?: string | null;
}): ChatSystemKind | null {
  const type = msg?.message_type;
  const content = msg?.content || "";
  if (type === "SYSTEM_MATCHED" || content === "MATCH_CONFIRMED") {
    return "MATCHED";
  }
  if (type === "SYSTEM_CLOSE" && content === "ROOM_CLOSED_OTHER_MATCHED") {
    return "CLOSED_OTHER";
  }
  // 옛 한글 행 (legacy fallback)
  if (type === "SYSTEM_CLOSE" && content.includes(LEGACY_CLOSE_TEXT)) {
    return "CLOSED_OTHER";
  }
  if (type === "TEXT" && content.includes(LEGACY_MATCH_TEXT)) {
    return "MATCHED";
  }
  return null;
}
