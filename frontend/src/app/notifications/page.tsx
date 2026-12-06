"use client";
export const runtime = "edge";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import AppIcon from "@/components/common/AppIcon";

export default function NotificationsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    let notifChannel: any;

    const fetchNotifications = async () => {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      const sessionUser = authData?.user;

      if (authError || !sessionUser) {
        router.replace("/");
        return;
      }
      setCurrentUser({ id: sessionUser.id });

      const threeDaysAgo = new Date();
      threeDaysAgo.setHours(threeDaysAgo.getHours() - 72);

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", sessionUser.id)
        .not("type", "in", '("CHAT","MATCH","QUOTE")')
        .gte("created_at", threeDaysAgo.toISOString())
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const senderIds = Array.from(
          new Set(data.map((n) => n.sender_id).filter(Boolean)),
        );

        if (senderIds.length > 0) {
          const { data: usersData } = await supabase
            .from("user_cards")
            .select("user_id, name, nickname, avatar_url")
            .in("user_id", senderIds);

          if (usersData) {
            const senderMap: Record<string, any> = {};

            usersData.forEach((u) => {
              senderMap[u.user_id] = {
                name:
                  u.nickname && u.nickname.trim() !== ""
                    ? u.nickname
                    : u.name || "Unknown",
                avatar: u.avatar_url || null,
              };
            });

            const enrichedData = data.map((n) => ({
              ...n,
              sender: n.sender_id ? senderMap[n.sender_id] : null,
            }));

            setNotifications(enrichedData);
            setLoading(false);
            return;
          }
        }

        setNotifications(data);
      }
      setLoading(false);

      // Supabase 구독: UPDATE만 수신 (INSERT는 ClientLayout의 CustomEvent로 수신 → 이중 구독 방지)
      notifChannel = supabase
        .channel("realtime:notifications_page")
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${sessionUser.id}`,
          },
          (payload) => {
            const updatedNotif = payload.new as any;
            setNotifications((prev) =>
              prev.map((n) =>
                n.id === updatedNotif.id ? { ...n, ...updatedNotif } : n,
              ),
            );
          },
        )
        .subscribe();
    };

    // ClientLayout에서 브로드캐스트된 새 알림 수신 (단일 이벤트 소스 패턴)
    const handleNewNotification = async (e: Event) => {
      const newNotif = (e as CustomEvent).detail;
      if (!newNotif || ["CHAT", "MATCH", "QUOTE"].includes(newNotif.type))
        return;

      // sender_id가 있고 아직 sender 객체가 매핑되지 않은 경우 DB에서 즉시 조회
      if (newNotif.sender_id && !newNotif.sender) {
        const { data: userData } = await supabase
          .from("user_cards")
          .select("name, nickname, avatar_url")
          .eq("user_id", newNotif.sender_id)
          .single();

        if (userData) {
          newNotif.sender = {
            name:
              userData.nickname && userData.nickname.trim() !== ""
                ? userData.nickname
                : userData.name || "Unknown",
            avatar: userData.avatar_url || null,
          };
        }
      }

      setNotifications((prev) => {
        // 중복 방지
        if (prev.some((n) => n.id === newNotif.id)) return prev;
        return [newNotif, ...prev];
      });
    };

    window.addEventListener("notification-inserted", handleNewNotification);
    fetchNotifications();

    return () => {
      if (notifChannel) {
        supabase.removeChannel(notifChannel);
      }
      window.removeEventListener(
        "notification-inserted",
        handleNewNotification,
      );
    };
  }, []);

  const markAsRead = async (id: string) => {
    if (!currentUser) return;

    await supabase.from("notifications").update({ is_read: true }).eq("id", id);

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    );
    window.dispatchEvent(new Event("notifications-updated"));
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }

    // [핵심] 알림 클릭 시 관련 GNB 뱃지도 연동 소멸
    if (notif.type === "MATCH") {
      window.dispatchEvent(new Event("requests-read")); // 받은요청 뱃지 소멸
    } else if (notif.type === "QUOTE") {
      window.dispatchEvent(new Event("quotes-read")); // 받은견적 뱃지 소멸
    }

    if (!notif.reference_id) {
      console.error(
        "Routing failed: reference_id is missing for notification",
        notif.id,
      );
      return;
    }

    // 라우팅 로직
    if (notif.type === "MATCH") {
      router.push(`/pro/requests/${notif.reference_id}`);
    } else if (notif.type === "QUOTE") {
      router.push(`/quotes/received?requestId=${notif.reference_id}`);
    } else if (notif.type === "MATCH_SUCCESS") {
      // reference_id = request_id → 해당 채팅방 조회 후 이동
      const { data: room } = await supabase
        .from("chat_rooms")
        .select("room_id")
        .eq("request_id", notif.reference_id)
        .single();
      if (room?.room_id) {
        router.push(`/chat/${room.room_id}`);
      } else {
        router.push("/chat");
      }
    } else if (
      notif.type === "SYSTEM" &&
      (notif.message?.includes("리뷰를 남겼습니다") ||
        /left a .*review/i.test(notif.message || ""))
    ) {
      router.push("/pro/reviews");
    } else if (
      notif.type === "SYSTEM" &&
      notif.message?.includes("1:1 문의 답변")
    ) {
      router.push("/support/inquiry?tab=history");
    }
  };

  const deleteNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", id);
    if (!error) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
    setOpenMenuId(null);
  };

  const toggleMenu = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setOpenMenuId((prev) => (prev === id ? null : id));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "MATCH":
        return <AppIcon name="requests" />;
      case "QUOTE":
        return <AppIcon name="quotes" />;
      case "MATCH_SUCCESS":
        return <AppIcon name="chat" />;
      default:
        return <AppIcon name="bell" />;
    }
  };

  return (
    <div
      className="min-h-full bg-[#f7f8f2] flex flex-col max-w-3xl mx-auto w-full"
      onClick={() => setOpenMenuId(null)}
    >
      {/* 헤더 */}
      <header className="px-4 pt-5 pb-1 sm:px-8 lg:pt-8">
        <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#142522] lg:text-[28px]">
          {t("notifications.title")}
        </h1>
      </header>

      <div className="flex-1 px-4 pt-3 pb-24 relative sm:px-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 border-2 border-[#dde3da] border-t-[#176b57] rounded-full animate-spin" />
            <p className="text-[15px] text-[#56665f]">
              {t("notifications.loading")}
            </p>
          </div>
        ) : !currentUser ? (
          <div className="mt-2 rounded-[20px] border border-[#dde3da] bg-white py-10 text-center text-[15px] text-[#56665f]">
            <p>{t("notifications.loginRequired")}</p>
          </div>
        ) : notifications.length === 0 ? (
          /* 빈 상태 */
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="max-w-md w-full text-center">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f3ed] text-[#176b57]">
                <AppIcon name="bell" size={36} />
              </div>
              <h2 className="mb-2 text-xl font-bold text-[#142522]">
                {t("notifications.empty")}
              </h2>
              <p className="mx-auto max-w-xs text-[15px] leading-relaxed text-[#56665f]">
                {t("notifications.emptySubtext")}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="ds-btn ds-btn--secondary mt-7"
              >
                {t("notifications.refresh")}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[20px] border border-[#dde3da] bg-white">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`relative flex cursor-pointer gap-3 border-b border-[#eef1ec] py-3.5 pl-4 pr-12 transition-colors first:rounded-t-[20px] last:rounded-b-[20px] last:border-b-0 hover:bg-[#f7f8f2] ${
                  notif.is_read ? "bg-white" : "bg-[#f1f8f4]"
                }`}
              >
                <div className="flex-shrink-0 relative mt-1">
                  {notif.sender?.avatar ? (
                    <img
                      src={notif.sender.avatar}
                      alt={t("common.profileImage")}
                      className="w-11 h-11 rounded-full object-cover border border-[#dde3da]"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#e8f3ed] text-[#176b57] flex items-center justify-center">
                      {getIcon(notif.type)}
                    </div>
                  )}

                  {!notif.is_read && (
                    <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-[#176b57] rounded-full border-2 border-white" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  {notif.sender && (
                    <p className="text-[15px] font-bold text-[#142522] mb-0.5 truncate">
                      {notif.sender.name}
                    </p>
                  )}

                  <p
                    className={`text-[15px] leading-snug line-clamp-2 ${
                      notif.is_read
                        ? "text-[#56665f]"
                        : "text-[#142522] font-medium"
                    }`}
                  >
                    {notif.type === "MATCH_SUCCESS"
                      ? t("notifications.matchSuccess")
                      : notif.message}
                  </p>

                  <p className="text-[13px] text-[#6b7872] mt-1">
                    {new Date(notif.created_at).toLocaleString(
                      locale === "ko" ? "ko-KR" : "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
                  </p>
                </div>

                {/* 점 3개 메뉴 버튼 */}
                <button
                  onClick={(e) => toggleMenu(e, notif.id)}
                  aria-label={t("notifications.delete")}
                  aria-expanded={openMenuId === notif.id}
                  className="absolute right-1 top-2 flex h-11 w-11 items-center justify-center rounded-full text-[#56665f] transition-colors hover:bg-[#eef1ec]"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <circle cx="12" cy="5.5" r="1.75" />
                    <circle cx="12" cy="12" r="1.75" />
                    <circle cx="12" cy="18.5" r="1.75" />
                  </svg>
                </button>

                {/* 삭제 팝업 */}
                {openMenuId === notif.id && (
                  <div className="absolute right-3 top-12 z-20 min-w-[120px] rounded-[12px] border border-[#dde3da] bg-white py-1 shadow-lg">
                    <button
                      onClick={(e) => deleteNotification(e, notif.id)}
                      className="flex min-h-[44px] w-full items-center px-4 text-left text-[15px] font-semibold text-[#b42318] transition-colors hover:bg-[#f7f8f2]"
                    >
                      {t("notifications.delete")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
