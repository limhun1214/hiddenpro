"use client";
export const runtime = "edge";

import React, { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { getChatSystemKind } from "@/lib/chatSystemMessages";
import { NavStateContext } from "@/context/NavStateContext";

export default function ChatListPage() {
  const t = useTranslations();
  const router = useRouter();
  const { isProUser } = useContext(NavStateContext);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [lastMessageMap, setLastMessageMap] = useState<Record<string, string>>(
    {},
  );
  const [searchQuery, setSearchQuery] = useState("");

  const formatChatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } else if (isYesterday) {
      return t("chatList.yesterday");
    } else {
      return `${date.getMonth() + 1}/${date.getDate()}`;
    }
  };

  const fetchChatRooms = React.useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const sessionUser = authData?.user;

    if (authError || !sessionUser) {
      router.replace("/");
      return;
    }

    const userId = sessionUser.id;
    setCurrentUserId(userId);

    const { data: roomsData, error: roomsError } = await supabase
      .from("chat_rooms")
      .select(`room_id, status, created_at, customer_id, pro_id`)
      .or(`customer_id.eq.${userId},pro_id.eq.${userId}`)
      .order("created_at", { ascending: false });

    if (roomsError) {
      console.error("채팅방 목록 로드 실패:", roomsError);
      setErrorMsg(roomsError.message);
      setLoading(false);
      return;
    }

    if (roomsData && roomsData.length > 0) {
      const userIds = new Set<string>();
      roomsData.forEach((r) => {
        if (r.customer_id) userIds.add(r.customer_id);
        if (r.pro_id) userIds.add(r.pro_id);
      });

      const { data: usersData } = await supabase
        .from("user_cards")
        .select("user_id, name, nickname, avatar_url") // avatar_url 추가
        .in("user_id", Array.from(userIds));

      const userMap: Record<string, string> = {};
      const avatarMap: Record<string, string | null> = {}; // 아바타 맵 추가
      if (usersData) {
        usersData.forEach((u) => {
          userMap[u.user_id] =
            u.nickname && u.nickname.trim() !== ""
              ? u.nickname
              : u.name || t("chatList.unknown");
          avatarMap[u.user_id] = u.avatar_url || null; // 아바타 저장
        });
      }

      // [추가 로직] 안 읽은 메시지 개수를 단일 쿼리로 일괄 조회
      const roomIds = roomsData.map((r) => r.room_id);

      const { data: unreadData } = await supabase
        .from("chat_messages")
        .select("room_id")
        .in("room_id", roomIds)
        .neq("sender_id", userId)
        .eq("is_read", false);

      const unreadMap: Record<string, number> = {};
      if (unreadData) {
        unreadData.forEach((msg) => {
          unreadMap[msg.room_id] = (unreadMap[msg.room_id] || 0) + 1;
        });
      }

      const mappedRooms = roomsData.map((room) => ({
        ...room,
        customer_name:
          userMap[room.customer_id] || t("chatList.defaultCustomer"),
        pro_name: userMap[room.pro_id] || t("chatList.defaultPro"),
        customer_avatar: avatarMap[room.customer_id] || null, // 고객 아바타 추가
        pro_avatar: avatarMap[room.pro_id] || null, // 고수 아바타 추가
        unread_count: unreadMap[room.room_id] || 0,
      }));

      // 각 채팅방의 마지막 메시지 일괄 조회 (N+1 방지)
      const { data: lastMsgsData } = await supabase
        .from("chat_messages")
        .select("room_id, content, message_type, created_at")
        .in("room_id", roomIds)
        .order("created_at", { ascending: false });

      const lastMsgMap: Record<string, string> = {};
      if (lastMsgsData) {
        lastMsgsData.forEach((msg) => {
          if (!lastMsgMap[msg.room_id]) {
            // 시스템 메시지는 별도 표시 (확정/종료 안내는 번역된 문구)
            const sysKind = getChatSystemKind(msg);
            if (sysKind === "MATCHED") {
              lastMsgMap[msg.room_id] = t("chatRoom.systemMatched");
            } else if (sysKind === "CLOSED_OTHER") {
              lastMsgMap[msg.room_id] = t("chatRoom.systemClosedOther");
            } else if (
              msg.message_type === "SYSTEM" ||
              msg.message_type === "SYSTEM_MATCHED" ||
              msg.message_type === "SYSTEM_CLOSE" ||
              msg.message_type === "SYSTEM_REVIEWED" ||
              msg.message_type === "SYSTEM_PRIVATE"
            ) {
              lastMsgMap[msg.room_id] = t("chatList.systemMessage");
            } else if (msg.content === "IMAGE") {
              lastMsgMap[msg.room_id] = t("chatList.imageMessage");
            } else {
              lastMsgMap[msg.room_id] = msg.content || "";
            }
          }
        });
      }
      setLastMessageMap(lastMsgMap);

      mappedRooms.sort((a, b) => {
        if (a.unread_count > 0 && b.unread_count === 0) return -1;
        if (a.unread_count === 0 && b.unread_count > 0) return 1;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });

      setRooms(mappedRooms);
    } else {
      setRooms([]);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchChatRooms();
  }, [fetchChatRooms]);

  // [추가 로직] 채팅방에서 읽고 목록으로 복귀 시 unread_count 갱신
  useEffect(() => {
    const handleChatRead = () => {
      fetchChatRooms();
    };
    window.addEventListener("chat-read", handleChatRead);
    return () => {
      window.removeEventListener("chat-read", handleChatRead);
    };
  }, [fetchChatRooms]);

  // [추가 로직] 새 메시지 감지 및 UI 자동 재정렬
  // ClientLayout 의 단일 chat_messages 구독이 보내는 window 이벤트를 쓴다 (중복 구독 제거)
  useEffect(() => {
    if (!currentUserId) return;
    const handleIncoming = (e: Event) => {
      const roomId = (e as CustomEvent).detail?.roomId;
      if (!roomId) return;
      setRooms((prevRooms) => {
        // 1. 해당 방의 unread_count 증가
        const updatedRooms = prevRooms.map((room) =>
          room.room_id === roomId
            ? { ...room, unread_count: (room.unread_count || 0) + 1 }
            : room,
        );

        // 2. 안 읽은 방을 최상단으로 즉시 재정렬
        return updatedRooms.sort((a, b) => {
          if (a.unread_count > 0 && b.unread_count === 0) return -1;
          if (a.unread_count === 0 && b.unread_count > 0) return 1;
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        });
      });
    };
    window.addEventListener("chat-message-received", handleIncoming);
    return () =>
      window.removeEventListener("chat-message-received", handleIncoming);
  }, [currentUserId]);

  if (loading)
    return (
      <div className="min-h-[60vh] bg-[#f7f8f2] flex items-center justify-center">
        <div role="status" className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#dde3da] border-t-[#176b57] rounded-full animate-spin" />
          <p className="text-[15px] text-[#56665f]">{t("chatList.loading")}</p>
        </div>
      </div>
    );

  const filteredRooms = rooms.filter((room) => {
    if (!searchQuery.trim()) return true;
    const partnerName =
      room.pro_id === currentUserId
        ? room.customer_name || t("chatList.unknown")
        : room.pro_name || t("chatList.unknown");
    return partnerName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="min-h-full bg-[#f7f8f2] pb-16">
      {/* TopAppBar */}
      <header className="relative w-full">
        <div className="max-w-3xl mx-auto flex items-center gap-2 px-4 pt-5 pb-1 sm:px-8 lg:pt-8">
          <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#142522] lg:text-[28px]">
            {t("chatList.title")}
          </h1>
          <span className="ds-badge">{rooms.length}</span>
        </div>
      </header>

      <section
        aria-label={t("chatList.title")}
        className="pt-3 px-4 sm:px-8 max-w-3xl mx-auto"
      >
        {/* Error */}
        {errorMsg && (
          <div className="mb-4 rounded-[14px] border border-[#f3c5c0] bg-[#fdecea] p-3 text-sm font-semibold text-[#b42318]">
            {t("chatList.dataError")}
            {errorMsg}
          </div>
        )}

        {/* Search Bar */}
        <div className="mb-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-[#56665f]">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[22px]"
              >
                search
              </span>
            </div>
            <input
              className="ds-input !rounded-full !border-transparent !bg-[#eef1ec] !pl-12 placeholder:text-[#6b7872] focus:!bg-white"
              aria-label={t("chatList.searchPlaceholder")}
              placeholder={t("chatList.searchPlaceholder")}
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Chat List or Empty State */}
        {!errorMsg && rooms.length === 0 ? (
          <div className="flex flex-col pt-2 pb-20">
            {/* Security Notice 배너 */}
            <div className="mb-10 flex items-start gap-3 rounded-[16px] bg-[#e8f3ed] p-4">
              <span
                aria-hidden="true"
                className="material-symbols-outlined flex-shrink-0 text-[22px] text-[#176b57]"
                style={{ fontVariationSettings: "'FILL' 1, 'wght' 400" }}
              >
                lightbulb
              </span>
              <div className="flex flex-col">
                <p className="mb-0.5 text-sm font-bold text-[#124c40]">
                  {t("chatList.bannerLabel")}
                </p>
                <p className="text-sm leading-relaxed text-[#2f3f3a]">
                  {t("chatList.banner")}
                </p>
              </div>
            </div>

            {/* 아이콘 + 텍스트 + CTA */}
            <div className="flex flex-col items-center justify-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f3ed] text-[#176b57]">
                <svg
                  aria-hidden="true"
                  className="h-9 w-9"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinejoin="round"
                >
                  <path d="M12 4.25c4.56 0 8.25 3.05 8.25 6.95S16.56 18.15 12 18.15c-.86 0-1.69-.1-2.47-.3L5.2 19.9l1.12-3.45C4.86 15.2 3.75 13.3 3.75 11.2 3.75 7.3 7.44 4.25 12 4.25z" />
                </svg>
              </div>
              <div className="text-center max-w-xs">
                <h2 className="mb-2 text-xl font-bold text-[#142522]">
                  {t("chatList.noRooms")}
                </h2>
                <p className="text-[15px] leading-relaxed text-[#56665f]">
                  {t("chatList.noRoomsSub")}
                </p>
              </div>
              <button
                onClick={() =>
                  router.push(isProUser ? "/pro/requests" : "/request")
                }
                className="ds-btn ds-btn--primary mt-7"
              >
                {t(
                  isProUser ? "pcTopNav.requests" : "chatList.exploreServices",
                )}
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14m-5-5 5 5-5 5" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[20px] border border-[#dde3da] bg-white">
            {filteredRooms.map((room) => {
              const partnerName =
                room.pro_id === currentUserId
                  ? room.customer_name || t("chatList.unknown")
                  : room.pro_name || t("chatList.unknown");
              const partnerAvatar =
                room.pro_id === currentUserId
                  ? room.customer_avatar
                  : room.pro_avatar;
              const unread = room.unread_count || 0;
              const isClosed = room.status === "CLOSED";

              const lastMessage = isClosed
                ? lastMessageMap[room.room_id] || t("chatList.closedMsg")
                : lastMessageMap[room.room_id] ||
                  (room.status === "MATCHED"
                    ? t("chatList.matched")
                    : t("chatList.startChat"));

              return (
                <Link
                  key={room.room_id}
                  href={`/chat/${room.room_id}`}
                  className="block border-b border-[#eef1ec] last:border-b-0"
                >
                  <div className="flex min-h-[76px] items-center gap-3 px-4 py-3 transition-colors hover:bg-[#f7f8f2] active:bg-[#eef1ec]">
                    {/* 아바타 */}
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-[52px] h-[52px] rounded-full overflow-hidden bg-[#eef1ec] flex items-center justify-center ${isClosed ? "opacity-50 grayscale" : ""}`}
                      >
                        {partnerAvatar ? (
                          <img
                            src={partnerAvatar}
                            alt={t("common.profileImage")}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <svg
                            className="w-7 h-7 text-[#8a958f]"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                          </svg>
                        )}
                      </div>
                      {/* 종료됨 오버레이 */}
                      {isClosed && (
                        <span className="sr-only">
                          {t("chatList.closedOverlay")}
                        </span>
                      )}
                    </div>

                    {/* 이름 + 마지막 메시지 영역 */}
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-baseline mb-0.5">
                        <h3
                          className={`text-base font-bold truncate ${isClosed ? "text-[#6b7872]" : "text-[#142522]"}`}
                        >
                          {partnerName}
                          {t("chatList.proSuffix")}
                        </h3>
                        <span className="ml-2 flex-shrink-0 text-[13px] text-[#56665f]">
                          {formatChatTime(room.created_at)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <p
                          className={`text-sm truncate ${unread > 0 ? "font-semibold text-[#142522]" : "text-[#56665f]"}`}
                        >
                          {lastMessage}
                        </p>
                        {/* 배지 영역 */}
                        {unread > 0 ? (
                          <span className="flex h-[22px] min-w-[22px] flex-shrink-0 items-center justify-center rounded-full bg-[#176b57] px-1.5 text-[13px] font-bold text-white">
                            {unread > 99 ? "99+" : unread}
                          </span>
                        ) : room.status === "MATCHED" ? (
                          <span className="ds-badge flex-shrink-0">
                            {t("chatList.matchedBadge")}
                          </span>
                        ) : isClosed ? (
                          <span className="ds-badge flex-shrink-0">
                            {t("chatList.closedBadge")}
                          </span>
                        ) : (
                          <span className="ds-badge ds-badge--green flex-shrink-0">
                            {t("chatList.inProgress")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
