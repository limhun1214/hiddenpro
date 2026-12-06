"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import BadgeCleaner from "@/components/BadgeCleaner";
import ProProfileDetailModal from "@/components/customer/ProProfileDetailModal";
import QuoteDetailModal from "@/components/customer/QuoteDetailModal";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/ui/Toast";
import { localizeServiceName } from "@/lib/serviceNameLocalizer";
import { formatRegionLabel } from "@/lib/regionLabel";
import {
  ChevronRightIcon,
  CloseIcon,
  PlusIcon,
  StarIcon,
} from "@/components/common/UiIcons";

export default function CustomerQuotesClient() {
  const t = useTranslations();
  const { showToast } = useToast();
  const locale =
    typeof document !== "undefined"
      ? (document.cookie
          .split("; ")
          .find((r) => r.startsWith("locale="))
          ?.split("=")[1] ?? "en")
      : "en";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [requests, setRequests] = useState<any[]>([]);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"IN_PROGRESS" | "CLOSED">(
    searchParams?.get("tab") === "CLOSED" ? "CLOSED" : "IN_PROGRESS",
  );
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [reviewedRoomIds, setReviewedRoomIds] = useState<Set<string>>(
    new Set(),
  );
  const [quoteRoomMap, setQuoteRoomMap] = useState<Record<string, string>>({});

  // 고수 프로필 상세 모달 상태
  const [profileModal, setProfileModal] = useState<{
    proId: string;
    requestId: string;
    isCompleted?: boolean;
  } | null>(null);

  // 견적 상세 모달 상태
  const [quoteDetailModal, setQuoteDetailModal] = useState<{
    quote: any;
    requestId: string;
    request?: any;
  } | null>(null);

  // URL 파라미터 기반 모달 오픈을 1회로 제한하는 플래그 (새로고침 시 자동 팝업 방지)
  const [initialParamConsumed, setInitialParamConsumed] = useState(false);

  // 리뷰 모달 상태
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  // ── [확장] 내 요청서 보기 모달 ──
  const [viewRequestModal, setViewRequestModal] = useState<{
    request: any;
  } | null>(null);
  // ── [확장] 요청 취소 확인 모달 ──
  const [cancelConfirmModal, setCancelConfirmModal] = useState<{
    request: any;
  } | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleGnbReset = () => setActiveTab("IN_PROGRESS");
    window.addEventListener("gnb-tab-reset", handleGnbReset);
    return () => window.removeEventListener("gnb-tab-reset", handleGnbReset);
  }, []);

  useEffect(() => {
    const fetchRequests = async () => {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      const sessionUser = authData?.user;

      if (authError || !sessionUser) {
        router.replace("/");
        return;
      }

      const customerId = sessionUser.id;
      setCustomerId(sessionUser.id);

      // 1. 내가(고수 권한으로) 견적을 보낸/매칭된 request_id 목록 조회
      const { data: myQuotes } = await supabase
        .from("match_quotes")
        .select("request_id")
        .eq("pro_id", customerId);

      const proRequestIds = myQuotes?.map((q) => q.request_id) || [];

      let query = supabase
        .from("match_requests")
        .select(
          `
                    request_id, status, dynamic_answers, customer_id, quote_count, created_at, updated_at,
                    service_type, region, category_id,
                    categories ( name, name_en ),
                    match_quotes (
                        quote_id, pro_id, created_at, status, price, description, image_url, is_read,
                        pro_profiles (pro_id, average_rating, review_count, is_phone_verified, facebook_url, intro, detailed_intro, users:user_cards (name, nickname, avatar_url))
                    )
                `,
        )
        // ── [핫픽스] 취소된 요청을 리패치에서 원천 차단 ──
        .not("status", "eq", "CANCELED")
        // ── [확장] DB 레벨 55일 버퍼 필터 (7일 숨김 + 여유 버퍼) — 불필요한 데이터 전송 차단 ──
        .gte(
          "created_at",
          new Date(Date.now() - 55 * 24 * 60 * 60 * 1000).toISOString(),
        );

      if (proRequestIds.length > 0) {
        // 고수로서 견적을 보낸 요청 OR 고객으로서 본인이 작성한 요청
        query = query.or(
          `customer_id.eq.${customerId},request_id.in.(${proRequestIds.join(",")})`,
        );
      } else {
        query = query.eq("customer_id", customerId);
      }

      const { data: customerRequests, error } = await query.order(
        "created_at",
        { ascending: false },
      );

      if (error) {
        console.error("요청서 패칭 에러:", error);
        setErrorMsg(error.message);
      } else if (customerRequests) {
        setRequests(customerRequests);
      }

      // 채팅방 매핑 조회: (request_id + pro_id) → room_id
      const { data: rooms } = await supabase
        .from("chat_rooms")
        .select("room_id, request_id, pro_id")
        .eq("customer_id", customerId);
      const roomMap: Record<string, string> = {};
      if (rooms) {
        rooms.forEach((r) => {
          roomMap[`${r.request_id} | ${r.pro_id}`] = r.room_id;
        });
        setQuoteRoomMap(roomMap);
      }

      // 이미 작성한 리뷰의 room_id 목록 조회 (개별 매칭 건 기준)
      const { data: myReviews } = await supabase
        .from("reviews")
        .select("room_id")
        .eq("customer_id", customerId);
      if (myReviews) {
        setReviewedRoomIds(new Set(myReviews.map((r) => r.room_id)));
      }

      setLoading(false);
    };

    fetchRequests();
  }, [refreshTrigger]);

  // 내 OPEN 요청 id (최대 100개) — match_quotes 실시간 필터용 (realtime in() 한도 100)
  const ownOpenIdsKey = requests
    .filter((r) => r.customer_id === customerId && r.status === "OPEN")
    .slice(0, 100)
    .map((r) => r.request_id)
    .join(",");

  useEffect(() => {
    if (!customerId) return;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    // 이벤트가 몰려도 1초에 한 번만 다시 불러온다
    const scheduleRefetch = () => {
      if (debounceTimer) return;
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        setRefreshTrigger((prev) => prev + 1);
      }, 1000);
    };

    let channel = supabase
      .channel(`customer_quotes_${customerId}`)
      // ── [확장] 요청 상태 변경(MATCHED 등) 실시간 감지 — 내 요청만, 전체 리패치 대신 부분 state 업데이트 ──
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "match_requests",
          filter: `customer_id=eq.${customerId}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (!updated?.request_id) return;
          setRequests((prev) =>
            prev.map((r) =>
              r.request_id === updated.request_id
                ? {
                    ...r,
                    status: updated.status,
                    quote_count: updated.quote_count,
                  }
                : r,
            ),
          );
        },
      )
      // 새 견적 도착 알림(DB 트리거가 내 QUOTE 알림을 만든다) — 내 알림만 구독
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${customerId}`,
        },
        (payload) => {
          if ((payload.new as any)?.type === "QUOTE") scheduleRefetch();
        },
      );

    // 알림 트리거 적용 전에도 동작하도록: 내 OPEN 요청의 견적 INSERT만 구독
    if (ownOpenIdsKey) {
      channel = channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "match_quotes",
          filter: `request_id=in.(${ownOpenIdsKey})`,
        },
        scheduleRefetch,
      );
    }
    channel.subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [customerId, ownOpenIdsKey]);

  const handleMarkAsRead = async (quoteId: string, requestId: string) => {
    // 롤백을 위한 이전 상태 백업
    const previousRequests = [...requests];

    // 1. 낙관적 UI 업데이트 (즉시 로컬 state만 변경 — 이벤트는 RPC 완료 후 발송)
    setRequests((prev) =>
      prev.map((req) => ({
        ...req,
        match_quotes: req.match_quotes?.map((q: any) =>
          q.quote_id === quoteId ? { ...q, is_read: true } : q,
        ),
      })),
    );

    // DB 업데이트 (RPC 호출)
    const { data, error } = await supabase.rpc("mark_quote_as_read", {
      p_quote_id: quoteId,
    });

    // 네트워크 에러이거나, 실제 업데이트된 행이 0개(false)일 경우 롤백
    if (error || data !== true) {
      console.error(
        "견적 읽음 DB 반영 실패 (타입 불일치 또는 데이터 없음):",
        error || "Updated rows: 0",
      );
      setRequests(previousRequests);
    } else {
      // ✅ RPC 성공 후에만 GNB 배지 소멸 이벤트 발송 (타이밍 보장)
      window.dispatchEvent(new Event("quotes-read"));
      window.dispatchEvent(new Event("notifications-updated"));
      if (customerId) {
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("user_id", customerId)
          .eq("type", "QUOTE")
          .eq("is_read", false);
      }
    }
  };

  useEffect(() => {
    // 이미 소비된 파라미터면 무시 (새로고침 시 모달 자동 오픈 방지)
    if (initialParamConsumed) return;

    const targetRequestId = searchParams?.get("requestId");
    if (targetRequestId && requests.length > 0) {
      const targetReq = requests.find((r) => r.request_id === targetRequestId);
      if (targetReq && targetReq.match_quotes?.length > 0) {
        // 안 읽은 견적을 우선적으로 찾고, 없으면 첫 번째 견적을 선택
        const targetQuote =
          targetReq.match_quotes.find((q: any) => !q.is_read) ||
          targetReq.match_quotes[0];

        // 모달 오픈 및 읽음 처리 상태 연동
        setQuoteDetailModal({
          quote: targetQuote,
          requestId: targetRequestId,
          request: targetReq,
        });
        if (!targetQuote.is_read) {
          handleMarkAsRead(targetQuote.quote_id, targetRequestId);
        }
      }
      // 파라미터 소비 완료: URL에서 requestId 제거하여 새로고침 시 재오픈 방지
      setInitialParamConsumed(true);
      router.replace("/quotes/received", { scroll: false });
    }
  }, [searchParams, requests, initialParamConsumed]); // requests가 로드되거나 파라미터가 바뀔 때 실행

  const handleStartChat = async (quote: any) => {
    try {
      // State에 저장된 customerId 사용
      if (!customerId) throw new Error(t("customerQuotes.customerIdError"));

      const { data: existingRoom, error: fetchError } = await supabase
        .from("chat_rooms")
        .select("room_id")
        .eq("request_id", quote.request_id)
        .eq("customer_id", customerId) // currentCustomerId -> customerId로 변경
        .eq("pro_id", quote.pro_id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existingRoom) {
        router.push(`/chat/${existingRoom.room_id}`);
        return;
      }

      const { data: room, error: roomError } = await supabase
        .from("chat_rooms")
        .insert({
          request_id: quote.request_id,
          customer_id: customerId, // currentCustomerId -> customerId로 변경
          pro_id: quote.pro_id,
          status: "OPEN",
        })
        .select("room_id")
        .single();

      if (roomError) throw roomError;

      router.push(`/chat/${room.room_id}`);
    } catch (error: any) {
      console.error("채팅방 입장 에러:", error);
      showToast(t("customerQuotes.chatError") + error.message, "error");
    }
  };

  const openReviewModal = async (quote: any, request_id: string) => {
    const { data: room } = await supabase
      .from("chat_rooms")
      .select("room_id")
      .eq("request_id", request_id)
      .eq("pro_id", quote.pro_id)
      .single();
    if (!room) {
      showToast(t("customerQuotes.reviewRoomError"), "error");
      return;
    }

    setReviewTarget({
      request_id,
      pro_id: quote.pro_id,
      room_id: room.room_id,
    });
    setReviewRating(5);
    setReviewComment("");
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async () => {
    if (!reviewTarget) return;
    if (!reviewComment.trim()) {
      showToast(t("customerQuotes.reviewEmpty"), "warning");
      return;
    }

    const { data: authData } = await supabase.auth.getUser();

    const { error } = await supabase.from("reviews").insert({
      room_id: reviewTarget.room_id,
      pro_id: reviewTarget.pro_id,
      customer_id: authData?.user?.id,
      rating: reviewRating,
      comment: reviewComment,
    });

    if (error) {
      if (error.code === "23505") {
        showToast(t("customerQuotes.reviewDuplicate"), "warning");
      } else {
        showToast(
          t("customerQuotes.reviewSubmitError") + error.message,
          "error",
        );
      }
    } else {
      showToast(t("customerQuotes.reviewSubmitSuccess"), "success");
      setIsReviewModalOpen(false);
      setReviewedRoomIds((prev) => new Set(prev).add(reviewTarget.room_id));
      setRefreshTrigger((prev) => prev + 1);
    }
  };

  // ── [v2] 요청 취소 핸들러 (RPC 기반 단일 트랜잭션 + True Optimistic UI) ──
  const handleCancelRequest = async (request: any) => {
    setCancelLoading(true);

    // ── True Optimistic UI: 서버 응답 전에 즉시 UI 반영 ──
    const prevRequests = requests; // 롤백용 스냅샷
    setRequests((prev) =>
      prev.filter((r) => r.request_id !== request.request_id),
    );
    setCancelConfirmModal(null);

    // 취소되는 요청의 미읽음 견적 수를 로컬에서 사전 계산
    const canceledUnreadCount = (request.match_quotes || []).filter(
      (q: any) => !q.is_read,
    ).length;

    // 나머지 요청들의 미읽음 견적 수 (현재 requests에서 취소 대상을 제외)
    const remainingUnread = prevRequests
      .filter((r) => r.request_id !== request.request_id)
      .reduce((sum: number, r: any) => {
        return (
          sum + (r.match_quotes || []).filter((q: any) => !q.is_read).length
        );
      }, 0);

    // ── Optimistic GNB 배지 즉시 반영 (DB 조회 없음) ──
    window.dispatchEvent(
      new CustomEvent("gnb-badge-sync", {
        detail: { hasNewQuotes: remainingUnread > 0 },
      }),
    );

    try {
      // ── 단일 RPC 호출: 취소 + 종속 알림 무효화 + 잔여 카운트 반환 ──
      const { data, error } = await supabase.rpc(
        "cancel_request_and_invalidate",
        {
          p_request_id: request.request_id,
          p_customer_id: customerId,
        },
      );

      if (error) throw error;

      // ── 서버 확정 카운트로 GNB 최종 보정 (Reconciliation) ──
      if (data) {
        window.dispatchEvent(
          new CustomEvent("gnb-badge-sync", {
            detail: {
              hasNewQuotes: (data.remaining_unread_quotes || 0) > 0,
              unreadNotifsCount: data.remaining_unread_notifs || 0,
            },
          }),
        );
      }

      // ── Supabase Broadcast: 고수 화면 실시간 동기화 (기존 유지) ──
      const broadcastChannel = supabase.channel("request-status-sync");
      broadcastChannel.subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          broadcastChannel
            .send({
              type: "broadcast",
              event: "request-canceled",
              payload: { request_id: request.request_id },
            })
            .then(() => {
              supabase.removeChannel(broadcastChannel);
            });
        }
      });
      showToast(t("customerQuotes.cancelSuccess"), "success");
    } catch (err: any) {
      // ── 실패 시 Optimistic UI 롤백 ──
      setRequests(prevRequests);
      window.dispatchEvent(
        new CustomEvent("gnb-badge-sync", {
          detail: {
            hasNewQuotes: canceledUnreadCount > 0 || remainingUnread > 0,
          },
        }),
      );
      console.error("요청 취소 실패:", err);
      showToast(t("customerQuotes.cancelError") + err.message, "error");
    } finally {
      setCancelLoading(false);
    }
  };
  /* ── [원본 백업: handleCancelRequest v1] 롤백 시 위 함수를 삭제하고 아래 주석을 해제 ──
    const handleCancelRequest = async (request: any) => {
        setCancelLoading(true);
        try {
            const { error } = await supabase
                .from('match_requests')
                .update({ status: 'CANCELED' })
                .eq('request_id', request.request_id)
                .eq('customer_id', customerId);
            if (error) throw error;
            setRequests(prev => prev.filter(r => r.request_id !== request.request_id));
            setCancelConfirmModal(null);
            window.dispatchEvent(new Event('notifications-updated'));
            window.dispatchEvent(new Event('requests-read'));
            window.dispatchEvent(new Event('quotes-read'));
            const broadcastChannel = supabase.channel('request-status-sync');
            broadcastChannel.subscribe((status: string) => {
                if (status === 'SUBSCRIBED') {
                    broadcastChannel.send({ type: 'broadcast', event: 'request-canceled', payload: { request_id: request.request_id } })
                    .then(() => { supabase.removeChannel(broadcastChannel); });
                }
            });
            alert('요청이 취소되었습니다.');
        } catch (err: any) {
            console.error('요청 취소 실패:', err);
            alert('요청 취소 중 오류가 발생했습니다: ' + err.message);
        } finally { setCancelLoading(false); }
    };
    ── 원본 백업 끝 ── */

  if (loading)
    return (
      <div
        role="status"
        className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#f7f8f2] text-[15px] text-[#56665f]"
      >
        <span
          aria-hidden="true"
          className="h-8 w-8 animate-spin rounded-full border-2 border-[#dde3da] border-t-[#176b57]"
        />
        {t("customerQuotes.loading")}
      </div>
    );

  const categorizeRequest = (req: any) => {
    const isCanceled = [
      "CANCELED",
      "CANCELED_BY_ADMIN",
      "CLOSED",
      "EXPIRED",
    ].includes(req?.status);
    const isExpired = req?.created_at
      ? new Date(req.created_at).getTime() + 48 * 60 * 60 * 1000 <= currentTime
      : false;

    // MATCHED: 리뷰 작성 완료 또는 확정 후 30일 경과 시 CLOSED, 그 전까지는 IN_PROGRESS 유지
    const isMatched = req?.status === "MATCHED";
    if (isMatched) {
      // ACCEPTED 고수 견적의 room_id 조회
      const acceptedQuote = (req.match_quotes || []).find(
        (q: any) => q.status === "ACCEPTED",
      );
      const roomKey = acceptedQuote
        ? `${req.request_id} | ${acceptedQuote.pro_id}`
        : null;
      const roomId = roomKey ? quoteRoomMap[roomKey] : null;

      // 리뷰 작성 완료 여부
      const isReviewed = roomId ? reviewedRoomIds.has(roomId) : false;

      // 확정 후 30일 경과 여부 (updated_at 기준, 없을 시 created_at 폴백)
      const matchedAt = req?.updated_at
        ? new Date(req.updated_at).getTime()
        : new Date(req.created_at).getTime();
      const is30DaysOver = currentTime - matchedAt > 30 * 24 * 60 * 60 * 1000;

      return isReviewed || is30DaysOver ? "CLOSED" : "IN_PROGRESS";
    }

    return isCanceled || isExpired ? "CLOSED" : "IN_PROGRESS";
  };

  const displayRequests = requests
    .filter((r) => {
      const status = categorizeRequest(r);
      if (status !== activeTab) return false;
      if (activeTab === "CLOSED") {
        // ── [확장] 7일 숨김 기준: updated_at 우선, 없을 시 created_at 폴백 (DB 레벨 이중 방어) ──
        const baseTime = r.updated_at
          ? new Date(r.updated_at).getTime()
          : new Date(r.created_at).getTime();
        if (currentTime - baseTime > 7 * 24 * 60 * 60 * 1000) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // ── 동적 정렬: 견적 도착 여부 우선, 그 안에서 미읽음 우선 ──
      const aHasUnread =
        Array.isArray(a.match_quotes) &&
        a.match_quotes.some((q: any) => !q.is_read);
      const bHasUnread =
        Array.isArray(b.match_quotes) &&
        b.match_quotes.some((q: any) => !q.is_read);
      const aHasQuotes = (a.quote_count || 0) > 0;
      const bHasQuotes = (b.quote_count || 0) > 0;

      // 1순위: 미읽음 견적 보유 여부 (미읽음이 위로)
      if (aHasUnread && !bHasUnread) return -1;
      if (!aHasUnread && bHasUnread) return 1;

      // 2순위: 견적 도착 여부 (견적 1건 이상이 위로)
      if (aHasQuotes && !bHasQuotes) return -1;
      if (!aHasQuotes && bHasQuotes) return 1;

      // 3순위 (동일 상태): 요청 생성 시간 내림차순 (최신 우선)
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

  // ── 확정(ACCEPTED) 견적 블록: 진행중/종료 탭 공통 (최종 매칭 · 견적 다시 보기 · 채팅 · 리뷰) ──
  const renderAcceptedBlock = (request: any, quote: any) => {
    const roomId = quoteRoomMap[`${request.request_id} | ${quote.pro_id}`];
    const isReviewed = roomId ? reviewedRoomIds.has(roomId) : false;

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-center gap-1 rounded-[12px] bg-[#e2f2a6] py-2.5 text-sm font-bold text-[#173e31]">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px]"
          >
            handshake
          </span>
          {t("customerQuotes.finalMatch")}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!quote.is_read)
              handleMarkAsRead(quote.quote_id, request.request_id);
            setQuoteDetailModal({
              quote: { ...quote },
              requestId: request.request_id,
              request,
            });
          }}
          className="ds-btn ds-btn--secondary ds-btn--block"
        >
          {t("customerQuotes.viewQuoteDetail")}
        </button>

        {isReviewed ? (
          <button
            disabled
            className="ds-btn ds-btn--block cursor-not-allowed bg-[#eef1ec] text-[#56665f] !opacity-100"
          >
            {t("customerQuotes.dealDone")}
          </button>
        ) : (
          <button
            onClick={() =>
              handleStartChat({
                ...quote,
                request_id: request.request_id,
              })
            }
            className="ds-btn ds-btn--primary ds-btn--block"
          >
            {t("customerQuotes.chatRoomBtn")}
          </button>
        )}

        {isReviewed ? (
          <button
            disabled
            className="ds-btn ds-btn--block cursor-not-allowed bg-[#eef1ec] text-[#56665f] !opacity-100"
          >
            {t("customerQuotes.reviewDone")}
          </button>
        ) : (
          <button
            onClick={() => openReviewModal(quote, request.request_id)}
            className="ds-btn ds-btn--primary ds-btn--block"
          >
            {t("customerQuotes.leaveReview")}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full overflow-y-auto bg-[#f7f8f2]">
      <BadgeCleaner type="quotes-read" />
      <div className="px-4 pb-32 pt-4 max-w-3xl mx-auto w-full">
        {/* Tab Navigation */}
        <nav className="ds-segment mb-5">
          <button
            onClick={() => setActiveTab("IN_PROGRESS")}
            aria-pressed={activeTab === "IN_PROGRESS"}
          >
            {t("customerQuotes.tabInProgress")}
          </button>
          <button
            onClick={() => setActiveTab("CLOSED")}
            aria-pressed={activeTab === "CLOSED"}
          >
            {t("customerQuotes.tabClosed")}
          </button>
        </nav>

        {/* Section Header */}
        <div className="flex justify-between items-end mb-4">
          <h1 className="text-xl font-bold tracking-[-0.01em] text-[#142522]">
            {t("customerQuotes.pageTitle")}
          </h1>
          <span className="text-[13px] font-semibold text-[#56665f]">
            {displayRequests.length}{" "}
            {activeTab === "IN_PROGRESS"
              ? t("customerQuotes.activeCount")
              : t("customerQuotes.closedCount")}
          </span>
        </div>

        {activeTab === "CLOSED" && (
          <div className="mb-4 rounded-[14px] border border-[#dde3da] bg-white p-4 text-sm leading-relaxed text-[#56665f]">
            {t("customerQuotes.closedBanner")}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-[14px] border border-[#f3c5c0] bg-[#fdecea] p-4 text-sm font-semibold text-[#b42318]">
            {t("customerQuotes.dataError")}
            {errorMsg}
          </div>
        )}

        {!errorMsg && displayRequests.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-14 text-center">
            {activeTab === "IN_PROGRESS" ? (
              <>
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f3ed] text-[#176b57]">
                  <svg
                    aria-hidden="true"
                    className="h-9 w-9"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 3.75h6.4c.4 0 .78.16 1.06.44l4.35 4.35c.28.28.44.66.44 1.06V19a1.75 1.75 0 0 1-1.75 1.75H7A1.75 1.75 0 0 1 5.25 19V5.5A1.75 1.75 0 0 1 7 3.75z" />
                    <path d="M8.75 12.75h6.5M8.75 16.25h4" />
                  </svg>
                </div>
                <h2 className="mb-2 text-xl font-bold text-[#142522]">
                  {t("customerQuotes.noInProgress")}
                </h2>
                <p className="mb-7 text-[15px] leading-relaxed text-[#56665f]">
                  {t("customerQuotes.noInProgressSub")}
                </p>
                <button
                  onClick={() => router.push("/request")}
                  className="ds-btn ds-btn--primary ds-btn--block"
                >
                  <PlusIcon />
                  {t("customerQuotes.newRequestBtn")}
                </button>
              </>
            ) : (
              <p className="text-[15px] text-[#56665f]">
                {t("customerQuotes.noClosed")}
              </p>
            )}
          </div>
        ) : (
          displayRequests.map((request) => {
            const isMatched = request?.status === "MATCHED";
            const maxQuotes = request?.max_quotes ?? 5;
            const isFull = (request?.quote_count || 0) >= maxQuotes;

            const expirationTime = request?.created_at
              ? new Date(request.created_at).getTime() + 48 * 60 * 60 * 1000
              : 0;
            const timeRemainingMs = expirationTime - currentTime;
            const isExpired = timeRemainingMs <= 0;

            const hoursRemaining = Math.max(
              0,
              Math.floor(timeRemainingMs / (1000 * 60 * 60)),
            );
            const minutesRemaining = Math.max(
              0,
              Math.floor((timeRemainingMs % (1000 * 60 * 60)) / (1000 * 60)),
            );
            const isHurry = hoursRemaining < 24 && !isExpired;

            let statusLabel = t("customerQuotes.statusRecruiting");
            let statusBadgeClass = "ds-badge--green";
            let statusIcon = "sync";
            if (isMatched) {
              statusLabel = t("customerQuotes.statusMatched");
              statusBadgeClass = "ds-badge--lime";
              statusIcon = "handshake";
            } else if (
              isFull ||
              isExpired ||
              ["CLOSED", "EXPIRED", "CANCELED_BY_ADMIN"].includes(
                request?.status,
              )
            ) {
              statusLabel = t("customerQuotes.statusClosed");
              statusBadgeClass = "";
              statusIcon = "lock";
            }

            const reqQuotes = (
              Array.isArray(request.match_quotes) ? request.match_quotes : []
            )
              .slice()
              .sort((a: any, b: any) => {
                // 1순위: 미확인(is_read=false) 우선
                if (!a.is_read && b.is_read) return -1;
                if (a.is_read && !b.is_read) return 1;
                // 2순위: 최신순(created_at DESC)
                return (
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime()
                );
              });

            return (
              <div
                key={request.request_id}
                className="ds-card relative mb-4 overflow-hidden p-5"
              >
                {/* Card Header */}
                <div className="mb-4">
                  <p className="mb-1 text-[13px] font-semibold text-[#56665f]">
                    #{request.request_id?.slice(-6).toUpperCase()}
                  </p>
                  <div className="flex justify-between items-start">
                    <h2 className="text-[17px] font-bold leading-snug text-[#142522]">
                      {(locale === "en" ? request.categories?.name_en : null) ||
                        localizeServiceName(
                          request.categories?.name || request.service_type,
                          locale,
                        ) ||
                        t("customerQuotes.defaultService")}
                    </h2>
                    <div className="flex flex-col items-end ml-2 flex-shrink-0 gap-1">
                      <span className={`ds-badge ${statusBadgeClass}`}>
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined text-[14px]"
                        >
                          {statusIcon}
                        </span>
                        {statusLabel}
                      </span>
                      {activeTab === "IN_PROGRESS" &&
                        !isExpired &&
                        request?.status === "OPEN" && (
                          <span
                            className={`text-[13px] font-semibold ${isHurry ? "text-[#b42318]" : "text-[#56665f]"}`}
                          >
                            {t("customerQuotes.timeLeft")}
                            {hoursRemaining}
                            {t("customerQuotes.hours")} {minutesRemaining}
                            {t("customerQuotes.minutes")}
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[18px] text-[#8a958f]"
                      >
                        location_on
                      </span>
                      <span className="text-sm text-[#2f3f3a]">
                        {formatRegionLabel(
                          request.region,
                          t("requestForm.allRegions"),
                        ) || t("customerQuotes.noRegion")}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[18px] text-[#8a958f]"
                      >
                        groups
                      </span>
                      <span className="text-sm text-[#2f3f3a]">
                        {request.quote_count || 0} / {maxQuotes}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[18px] text-[#8a958f]"
                      >
                        calendar_today
                      </span>
                      <span className="text-sm text-[#2f3f3a]">
                        {new Date(request.created_at).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "short", day: "numeric" },
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── [확장] 요청 통제 버튼: 내 요청서 보기 ── */}
                {activeTab === "IN_PROGRESS" && (
                  <button
                    onClick={() => setViewRequestModal({ request })}
                    className="ds-btn ds-btn--secondary ds-btn--block mb-4"
                  >
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[20px]"
                    >
                      description
                    </span>
                    {t("customerQuotes.viewMyRequest")}
                  </button>
                )}

                {reqQuotes.length > 0 ? (
                  <div className="space-y-3">
                    <h3 className="mb-1 text-sm font-bold text-[#142522]">
                      {t("customerQuotes.quotesArrived")} · {reqQuotes.length}
                    </h3>
                    {reqQuotes.map((quote: any) => {
                      const profilesArray = Array.isArray(quote.pro_profiles)
                        ? quote.pro_profiles
                        : [quote.pro_profiles];
                      const proUser =
                        profilesArray.find(
                          (p: any) =>
                            p?.user_id === quote.pro_id ||
                            p?.pro_id === quote.pro_id,
                        ) || profilesArray[0];
                      const proName =
                        proUser?.users?.nickname &&
                        proUser.users.nickname.trim() !== ""
                          ? proUser.users.nickname
                          : proUser?.users?.name || "Pro";
                      const avatarUrl = proUser?.users?.avatar_url || null;
                      const avgRating = proUser?.average_rating || 0.0;
                      const reviewCount = proUser?.review_count || 0;

                      // ── [확장] MATCHED 상태에서 미확정 고수 카드 축소 표시 ──
                      if (
                        request.status === "MATCHED" &&
                        quote.status !== "ACCEPTED"
                      ) {
                        return (
                          <div
                            key={quote.quote_id}
                            className="rounded-[14px] border border-[#dde3da] bg-[#f7f8f2] p-3 opacity-60"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0">
                                  <svg
                                    className="w-3.5 h-3.5 text-gray-500"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </div>
                                <span className="text-[15px] font-semibold text-[#56665f]">
                                  {proName}
                                </span>
                              </div>
                              <span className="ds-badge">
                                {t("customerQuotes.notSelected")}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={quote.quote_id}
                          className="flex flex-col gap-3 rounded-[16px] border border-[#dde3da] bg-[#f7f8f2] p-4"
                        >
                          {/* 상단 터치 존: 전체 클릭 시 프로필 모달 오픈 */}
                          <div
                            onClick={() => {
                              if (!quote.is_read)
                                handleMarkAsRead(
                                  quote.quote_id,
                                  request.request_id,
                                );
                              const roomId =
                                quoteRoomMap[
                                  `${request.request_id} | ${quote.pro_id}`
                                ];
                              const isCompleted = roomId
                                ? reviewedRoomIds.has(roomId)
                                : false;
                              setProfileModal({
                                proId: quote.pro_id,
                                requestId: request.request_id,
                                isCompleted,
                              });
                            }}
                            className="-m-2 cursor-pointer space-y-2 rounded-[12px] p-2 transition hover:bg-[#e8f3ed]/50 active:bg-[#e8f3ed]"
                          >
                            <div className="flex items-start gap-3">
                              {/* 고수 아바타 아이콘 */}
                              <div className="w-11 h-11 bg-white rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
                                {avatarUrl ? (
                                  <img
                                    src={avatarUrl}
                                    alt={t("common.profileImage")}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <svg
                                    className="w-6 h-6 text-[#176b57]/60"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="min-w-0 truncate text-base font-bold text-[#142522]">
                                    {proName}
                                  </span>
                                  <span className="flex-shrink-0 pt-0.5 text-[13px] text-[#56665f]">
                                    {new Date(
                                      quote.created_at,
                                    ).toLocaleTimeString("en-US", {
                                      hour: "numeric",
                                      minute: "2-digit",
                                      hour12: true,
                                    })}
                                  </span>
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#142522]">
                                    <StarIcon className="h-4 w-4 text-[#f5a524]" />
                                    {Number(avgRating).toFixed(1)}
                                  </span>
                                  <span className="text-[13px] text-[#56665f]">
                                    ({reviewCount})
                                  </span>
                                  {proUser?.is_phone_verified && (
                                    <span className="ds-badge ds-badge--green">
                                      {t("customerQuotes.phoneVerified")}
                                    </span>
                                  )}
                                  {proUser?.facebook_url && (
                                    <span className="ds-badge">
                                      {t("customerQuotes.facebookLinked")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <p className="flex items-center justify-end gap-0.5 text-[13px] font-semibold text-[#176b57]">
                              {t("customerQuotes.viewProfile")}
                              <ChevronRightIcon />
                            </p>
                          </div>

                          {activeTab === "IN_PROGRESS" ? (
                            // ── 확정된 견적: 최종 매칭 / 견적 다시 보기 / 채팅방 / 리뷰 작성 ──
                            quote.status === "ACCEPTED" ? (
                              <div className="text-center">
                                {renderAcceptedBlock(request, quote)}
                              </div>
                            ) : // ── [확장] 이미 다른 고수와 MATCHED된 요청건의 미확정 고수 카드 버튼 비활성화 ──
                            request.status === "MATCHED" &&
                              quote.status !== "ACCEPTED" ? (
                              <div className="rounded-[12px] bg-[#eef1ec] py-3 text-center text-sm font-semibold text-[#56665f]">
                                {t("customerQuotes.matchedOther")}
                              </div>
                            ) : (
                              <div className="flex gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!quote.is_read)
                                      handleMarkAsRead(
                                        quote.quote_id,
                                        request.request_id,
                                      );
                                    setQuoteDetailModal({
                                      quote: { ...quote },
                                      requestId: request.request_id,
                                      request,
                                    });
                                  }}
                                  className={`ds-btn flex-1 ${
                                    !quote.is_read
                                      ? "ds-btn--lime"
                                      : "ds-btn--secondary"
                                  }`}
                                >
                                  {!quote.is_read
                                    ? t("customerQuotes.newQuoteBtn")
                                    : t("customerQuotes.viewQuoteBtn")}
                                </button>
                                <button
                                  onClick={() =>
                                    handleStartChat({
                                      ...quote,
                                      request_id: request.request_id,
                                    })
                                  }
                                  className="ds-btn ds-btn--primary flex-1"
                                >
                                  {t("customerQuotes.chatBtn")}
                                </button>
                              </div>
                            )
                          ) : (
                            <div className="text-center">
                              {quote.status === "ACCEPTED" ? (
                                renderAcceptedBlock(request, quote)
                              ) : quote.status === "REJECTED" ||
                                request.status === "MATCHED" ? (
                                <div className="rounded-[12px] bg-[#eef1ec] py-3 text-sm font-semibold text-[#56665f]">
                                  {request.status === "MATCHED"
                                    ? t("customerQuotes.matchFailed")
                                    : t("customerQuotes.rejected")}
                                </div>
                              ) : (
                                /* 입찰만 마감(5명 도달 또는 48h 경과)되었지만 아직 매칭 미확정 → 고객이 검토·채팅·매칭 확정 가능 */
                                <div className="flex flex-col gap-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!quote.is_read)
                                        handleMarkAsRead(
                                          quote.quote_id,
                                          request.request_id,
                                        );
                                      setQuoteDetailModal({
                                        quote: { ...quote },
                                        requestId: request.request_id,
                                        request,
                                      });
                                    }}
                                    className="ds-btn ds-btn--secondary ds-btn--block"
                                  >
                                    {t("customerQuotes.viewQuoteDetail2")}
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleStartChat({
                                        ...quote,
                                        request_id: request.request_id,
                                      })
                                    }
                                    className="ds-btn ds-btn--primary ds-btn--block"
                                  >
                                    {t("customerQuotes.consultChat")}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[16px] border border-dashed border-[#c7d4cc] bg-[#f7f8f2] p-5 text-center text-sm">
                    {activeTab === "IN_PROGRESS" ? (
                      <div className="flex flex-col items-center gap-3 py-3">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f3ed]">
                          <div className="flex items-center justify-center">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="32"
                              height="32"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#176b57"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect
                                x="8"
                                y="2"
                                width="8"
                                height="4"
                                rx="1"
                                ry="1"
                              />
                              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                              <path d="M9 12h6" />
                              <path d="M9 16h6" />
                            </svg>
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <p className="text-base font-semibold text-[#142522]">
                            {t("customerQuotes.noActiveRequests")}
                          </p>
                          <p className="text-sm text-[#56665f]">
                            {t("customerQuotes.noQuotesInProgress")}
                          </p>
                        </div>
                        <button
                          onClick={() => router.push("/request")}
                          className="ds-btn ds-btn--primary mt-1"
                        >
                          <PlusIcon />
                          {t("customerQuotes.createNewRequest")}
                        </button>
                        <button
                          onClick={() => router.push("/")}
                          className="ds-btn ds-btn--ghost ds-btn--sm"
                        >
                          {t("customerQuotes.browseProfessionals")}
                        </button>
                      </div>
                    ) : (
                      <span className="text-[#56665f]">
                        {t("customerQuotes.noQuotesClosed")}
                      </span>
                    )}
                  </div>
                )}

                {activeTab === "CLOSED" && (
                  <button
                    disabled
                    className="ds-btn ds-btn--block mt-4 cursor-not-allowed bg-[#eef1ec] text-[#56665f] !opacity-100"
                  >
                    {t("customerQuotes.closedRequest")}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
      {/* 리뷰 모달 */}
      {isReviewModalOpen && (
        <div className="ds-sheet-backdrop">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-review-title"
            className="ds-sheet ds-sheet--flush"
          >
            <div className="ds-sheet-body flex flex-col gap-4">
              <h2
                id="customer-review-title"
                className="text-lg font-bold text-center text-[#142522]"
              >
                {t("customerQuotes.reviewTitle")}
              </h2>
              <div className="flex flex-col items-center">
                <span className="text-sm text-[#56665f] mb-1">
                  {t("customerQuotes.reviewRatingLabel")}
                </span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} / 5`}
                      aria-pressed={star <= reviewRating}
                      className={`flex h-12 w-12 items-center justify-center transition ${star <= reviewRating ? "text-[#f5a524]" : "text-[#d5dbd4]"}`}
                    >
                      <StarIcon className="h-9 w-9" />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t("customerQuotes.reviewPlaceholder")}
                className="ds-input !min-h-[120px] resize-none placeholder:text-[#8a958f]"
              />
            </div>
            <div className="ds-sheet-foot">
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="ds-btn ds-btn--secondary flex-1"
              >
                {t("customerQuotes.reviewCancel")}
              </button>
              <button
                onClick={handleReviewSubmit}
                className="ds-btn ds-btn--primary flex-1"
              >
                {t("customerQuotes.reviewSubmit")}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 견적 상세 모달 */}
      {quoteDetailModal && (
        <QuoteDetailModal
          quote={quoteDetailModal.quote}
          requestId={quoteDetailModal.requestId}
          request={quoteDetailModal.request}
          onClose={() => setQuoteDetailModal(null)}
          onStartChat={(q) => {
            setQuoteDetailModal(null);
            handleStartChat(q);
          }}
        />
      )}

      {/* 고수 프로필 상세 모달 */}
      {profileModal && (
        <ProProfileDetailModal
          proId={profileModal.proId}
          requestId={profileModal.requestId}
          hideChat={profileModal.isCompleted === true}
          onClose={() => setProfileModal(null)}
          onStartChat={(q) => {
            setProfileModal(null);
            handleStartChat(q);
          }}
        />
      )}

      {/* ── [확장] 내 요청서 보기 모달 ── */}
      {viewRequestModal &&
        (() => {
          const req = viewRequestModal.request;
          const hasQuotes = (req.quote_count || 0) > 0;
          let answers: Record<string, any> = {};
          try {
            answers =
              typeof req.dynamic_answers === "string"
                ? JSON.parse(req.dynamic_answers)
                : req.dynamic_answers || {};
          } catch {
            answers = {};
          }
          const historyData: { stepText: string; userAnswer: any }[] =
            answers._history || [];
          const baseKeys = [
            "depth1",
            "depth2",
            "service_type",
            "region_reg",
            "region_city",
            "_history",
          ];
          const fallbackEntries = Object.entries(answers).filter(
            ([key]) => !baseKeys.includes(key),
          );

          return (
            <div className="ds-sheet-backdrop">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="customer-view-request-title"
                className="ds-sheet ds-sheet--flush sm:max-w-md"
              >
                <div className="ds-sheet-head">
                  <h2
                    id="customer-view-request-title"
                    className="ds-sheet-title"
                  >
                    {t("customerQuotes.viewRequestTitle")}
                  </h2>
                  <button
                    onClick={() => setViewRequestModal(null)}
                    aria-label={t("customerQuotes.closeBtn")}
                    className="ds-icon-btn"
                  >
                    <CloseIcon />
                  </button>
                </div>
                <div className="ds-sheet-body space-y-4">
                  {hasQuotes && (
                    <div className="rounded-[12px] bg-[#e8f3ed] p-3 text-[13px] font-semibold text-[#124c40]">
                      {t("customerQuotes.quoteLocked")}
                    </div>
                  )}
                  <div className="space-y-2">
                    <div className="ds-field">
                      <span className="ds-field-label">
                        {t("customerQuotes.serviceLabel")}
                      </span>
                      <p className="ds-field-value">
                        {(locale === "en" ? req.categories?.name_en : null) ||
                          localizeServiceName(
                            req.categories?.name || req.service_type,
                            locale,
                          ) ||
                          "-"}
                      </p>
                    </div>
                    <div className="ds-field">
                      <span className="ds-field-label">
                        {t("customerQuotes.regionLabel")}
                      </span>
                      <p className="ds-field-value">
                        {formatRegionLabel(
                          req.region,
                          t("requestForm.allRegions"),
                        ) || "-"}
                      </p>
                    </div>
                    <div className="ds-field">
                      <span className="ds-field-label">
                        {t("customerQuotes.requestDateLabel")}
                      </span>
                      <p className="ds-field-value">
                        {new Date(req.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  {/* _history가 있으면 질문-답변 형식, 없으면 기존 fallback */}
                  {historyData.length > 0 ? (
                    <div className="space-y-2 border-t pt-4 border-[#dde3da]">
                      <h3 className="mb-1 text-sm font-bold text-[#142522]">
                        {t("customerQuotes.detailedAnswers")}
                      </h3>
                      {historyData
                        .filter((item) => {
                          const text = item.stepText || "";
                          const skipTexts = [
                            "What type of professional are you looking for?",
                            "What service do you need?",
                            "Please select the detailed service.",
                            "Please select the region where you need the service.",
                            "Please select the city.",
                            "어떤 전문가를 찾고 계신가요?",
                            "어떤 서비스가 필요하신가요?",
                            "상세 서비스를 선택해주세요.",
                            "서비스 지역을 선택해주세요.",
                            "도시를 선택해주세요.",
                          ];
                          return !skipTexts.some((s) => text.includes(s));
                        })
                        .map((item, idx) => (
                          <div key={idx} className="ds-field">
                            <span className="ds-field-label !text-[#176b57]">
                              Q. {item.stepText}
                            </span>
                            <p className="ds-field-value">
                              {Array.isArray(item.userAnswer)
                                ? item.userAnswer
                                    .map((x: any) =>
                                      localizeServiceName(String(x), locale),
                                    )
                                    .join(", ")
                                : localizeServiceName(
                                    String(item.userAnswer),
                                    locale,
                                  )}
                            </p>
                          </div>
                        ))}
                    </div>
                  ) : fallbackEntries.length > 0 ? (
                    <div className="space-y-2 border-t pt-4 border-[#dde3da]">
                      <h3 className="mb-1 text-sm font-bold text-[#142522]">
                        {t("customerQuotes.detailedAnswers")}
                      </h3>
                      {fallbackEntries.map(([key, value]) => (
                        <div key={key} className="ds-field">
                          <span className="ds-field-label">{key}</span>
                          <p className="ds-field-value">
                            {Array.isArray(value)
                              ? value.join(", ")
                              : String(value)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="ds-sheet-foot flex-col">
                  <button
                    onClick={() => setViewRequestModal(null)}
                    className="ds-btn ds-btn--secondary ds-btn--block"
                  >
                    {t("customerQuotes.closeBtn")}
                  </button>
                  {req.status === "OPEN" && (
                    <button
                      onClick={() => {
                        setViewRequestModal(null);
                        setCancelConfirmModal({ request: req });
                      }}
                      className="ds-btn ds-btn--block !min-h-[44px] !border !border-[#f3c5c0] !bg-white !text-[#b42318] hover:!bg-[#fdecea]"
                    >
                      {t("customerQuotes.cancelRequestBtn")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* ── [확장] 요청 취소 확인 모달 ── */}
      {cancelConfirmModal &&
        (() => {
          const req = cancelConfirmModal.request;
          const hasQuotes = (req.quote_count || 0) > 0;
          // ── [확장] 미열람 견적 수 계산 (환불 안내용) ──
          const unreadQuoteCount = (req.match_quotes || []).filter(
            (q: any) => !q.is_read,
          ).length;

          return (
            <div className="ds-sheet-backdrop">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="customer-cancel-title"
                className="ds-sheet flex flex-col gap-4"
              >
                <h2
                  id="customer-cancel-title"
                  className="text-lg font-bold text-center text-[#142522]"
                >
                  {t("customerQuotes.cancelTitle")}
                </h2>
                <div className="text-[15px] leading-relaxed text-[#56665f] text-center space-y-2">
                  <p>
                    <strong className="text-[#142522]">
                      {(locale === "en" ? req.categories?.name_en : null) ||
                        localizeServiceName(
                          req.categories?.name || req.service_type,
                          locale,
                        ) ||
                        t("customerQuotes.defaultService")}
                    </strong>
                    {t("customerQuotes.cancelConfirm")}
                  </p>
                  {hasQuotes && (
                    <div className="mt-3 rounded-[12px] bg-[#fdecea] p-3 text-left text-[13px] font-semibold text-[#b42318]">
                      {t("customerQuotes.cancelHasQuotes")}
                    </div>
                  )}
                  {/* ── [확장] 미열람 견적 환불 안내 ── */}
                  {unreadQuoteCount > 0 && (
                    <div className="mt-2 rounded-[12px] bg-[#e8f3ed] p-3 text-left text-[13px] font-semibold text-[#124c40]">
                      {t("customerQuotes.cancelUnreadRefund").replace(
                        "{count}",
                        String(unreadQuoteCount),
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => setCancelConfirmModal(null)}
                    disabled={cancelLoading}
                    className="ds-btn ds-btn--secondary flex-1"
                  >
                    {t("customerQuotes.cancelBack")}
                  </button>
                  <button
                    onClick={() => handleCancelRequest(req)}
                    disabled={cancelLoading}
                    className="ds-btn flex-1 bg-[#b42318] text-white hover:bg-[#912018]"
                  >
                    {cancelLoading
                      ? t("customerQuotes.cancelLoading")
                      : t("customerQuotes.cancelConfirmBtn")}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
