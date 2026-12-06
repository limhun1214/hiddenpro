"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import BadgeCleaner from "@/components/BadgeCleaner";
import { useTranslations } from "next-intl";
import { formatRegionLabel } from "@/lib/regionLabel";

const NOT_BIDDABLE = ["CANCELED", "CANCELED_BY_ADMIN", "CLOSED", "EXPIRED"];

export default function ProRequestListClient() {
  const t = useTranslations();
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isAcceptingRequests, setIsAcceptingRequests] = useState<boolean>(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [quotedRequestIds, setQuotedRequestIds] = useState<string[]>([]);
  const [proQuotes, setProQuotes] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<"NEW" | "QUOTED">("NEW");
  const [quotedSubTab, setQuotedSubTab] = useState<"IN_PROGRESS" | "ARCHIVED">(
    "IN_PROGRESS",
  );
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [customerVerifiedMap, setCustomerVerifiedMap] = useState<
    Record<string, boolean>
  >({});
  const [customerNameMap, setCustomerNameMap] = useState<
    Record<string, string>
  >({});
  const [customerAvatarMap, setCustomerAvatarMap] = useState<
    Record<string, string | null>
  >({});
  const [reviewedRequestIds, setReviewedRequestIds] = useState<Set<string>>(
    new Set(),
  );
  const [readRequestIds, setReadRequestIds] = useState<Set<string>>(new Set());
  // ── [확장] 3-15-0 어뷰징 적발 고객 ID 맵 ──
  const [flaggedCustomerIds, setFlaggedCustomerIds] = useState<Set<string>>(
    new Set(),
  );

  const [now, setNow] = useState(Date.now());

  // ── 새로고침 폭주 방지: 사용자 id 1회 조회, 겹침 금지, 3초에 최대 1번 ──
  const userIdRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const dirtyRef = useRef(false);
  const lastRefetchRef = useRef(0);
  const refetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRefetch = useCallback(() => {
    if (refetchTimerRef.current) return;
    const wait = Math.max(0, lastRefetchRef.current + 3000 - Date.now());
    refetchTimerRef.current = setTimeout(() => {
      refetchTimerRef.current = null;
      lastRefetchRef.current = Date.now();
      setRefreshTrigger((prev) => prev + 1);
    }, wait);
  }, []);
  useEffect(
    () => () => {
      if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem("read_requests");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setReadRequestIds(new Set(parsed));
        }
      }
    } catch (error) {
      console.error("Failed to parse read_requests from localStorage", error);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchRequests = async () => {
      if (!userIdRef.current) {
        const { data: authData } = await supabase.auth.getUser();
        userIdRef.current = authData?.user?.id ?? null;
      }
      const sessionUser = userIdRef.current ? { id: userIdRef.current } : null;

      if (sessionUser) {
        setCurrentUserId(sessionUser.id);
        const { data: quotesData } = await supabase
          .from("match_quotes")
          .select("request_id, status, is_read, created_at")
          .eq("pro_id", sessionUser.id);

        if (quotesData) {
          setProQuotes(quotesData);
          const qIds = quotesData.map((q) => q.request_id);
          setQuotedRequestIds(qIds);

          const { data: reviewsData } = await supabase
            .from("reviews")
            .select("room_id")
            .eq("pro_id", sessionUser.id);

          if (reviewsData && reviewsData.length > 0) {
            const roomIds = reviewsData.map((r) => r.room_id);
            const { data: roomsData } = await supabase
              .from("chat_rooms")
              .select("request_id")
              .in("room_id", roomIds);
            if (roomsData) {
              setReviewedRequestIds(
                new Set(roomsData.map((r) => r.request_id)),
              );
            }
          }

          // 1. 고수 프로필 선 조회 (제공 서비스, 활동 지역 파악)
          const { data: proProfile, error: profileError } = await supabase
            .from("pro_profiles")
            .select("services, region, is_accepting_requests, category_ids")
            .eq("pro_id", sessionUser.id)
            .single();

          if (profileError) {
            console.warn(
              "⚠️ 프로필 조회 실패 (RLS 또는 스키마 문제):",
              profileError.message,
            );
          }

          setIsAcceptingRequests(proProfile?.is_accepting_requests !== false);
          const proServices: string[] = proProfile?.services || [];
          const proRegion: string = proProfile?.region || "";
          const isNationwide = proRegion.includes("전체");

          // 고수 가입 시각을 users 테이블에서 안전하게 조회 (pro_profiles에는 created_at이 없을 수 있음)
          let proCreatedAt: string | null = null;
          const { data: userData } = await supabase
            .from("users")
            .select("created_at")
            .eq("user_id", sessionUser.id)
            .single();
          if (userData) proCreatedAt = userData.created_at;

          // 2. 고객 요청 투 트랙(Two-Track) 패칭 로직
          let biddedRequests: any[] = [];
          let matchingOpenRequests: any[] = [];

          // Track A: 기존에 견적을 보낸(참여한) 요청건 무조건 조회 (qIds가 있을 경우)
          if (qIds.length > 0) {
            const { data: biddedData } = await supabase
              .from("match_requests")
              .select("*, categories(name, name_en)")
              .in("request_id", qIds);
            if (biddedData) biddedRequests = biddedData;
          }

          // ── 프로필 완성도 가드 ──
          // 프로필이 정상 로드되었고 서비스·지역이 미설정인 경우에만 차단
          // 프로필 로드 실패(RLS 등) 시에는 차단하지 않고 서비스 필터 없이 진행
          const profileLoaded = !profileError && proProfile !== null;
          const proCategoryIds = proProfile?.category_ids || [];
          const isProfileIncomplete =
            (profileLoaded &&
              proServices.length === 0 &&
              proCategoryIds.length === 0) ||
            proRegion.trim() === "";

          if (!isProfileIncomplete) {
            // Track B: 현재 프로필에 맞는 신규(OPEN) 요청건 조회
            let openQuery = supabase
              .from("match_requests")
              .select("*, categories(name, name_en)")
              .eq("status", "OPEN");

            // 서비스 타입 필터 (프로필이 정상 로드된 경우에만 적용)
            if (profileLoaded) {
              if (proCategoryIds.length > 0) {
                // PostgreSQL 배열 연산자로 IN 같은 효과 (any)
                openQuery = openQuery.in("category_id", proCategoryIds);
              } else if (proServices.length > 0) {
                openQuery = openQuery.in("service_type", proServices);
              }
            }

            // ── 타임스탬프 필터: 고수 가입 시점 이후에 생성된 요청만 조회 ──
            if (proCreatedAt) {
              openQuery = openQuery.gte("created_at", proCreatedAt);
            }

            const { data: openData } = await openQuery;

            if (openData) {
              if (!profileLoaded || isNationwide) {
                matchingOpenRequests = openData;
              } else {
                const mainRegion = proRegion.split(",")[0].trim();
                // [양방향 크로스 매칭]: 고수가 특정 지역이더라도, 고객 요청이 '전체'인 경우 포함
                matchingOpenRequests = openData.filter((req) => {
                  const reqRegion = req.region || "";
                  return (
                    reqRegion.includes("전체") || reqRegion.includes(mainRegion)
                  );
                });
              }
            }
          }

          // 3. 데이터 병합(Merge), 중복 제거(Dedup) 및 최신순 정렬
          const combined = [...biddedRequests, ...matchingOpenRequests];
          const uniqueRequests = Array.from(
            new Map(combined.map((item) => [item.request_id, item])).values(),
          );
          const sortedData = uniqueRequests.sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          );
          const data = sortedData;
          if (data) {
            setRequests(data);
            // 고객 인증 상태 일괄 조회
            const customerIds = Array.from(
              new Set(data.map((r: any) => r.customer_id).filter(Boolean)),
            );
            if (customerIds.length > 0) {
              const { data: usersData } = await supabase
                .from("user_cards")
                .select(
                  "user_id, is_phone_verified, nickname, name, avatar_url",
                ) // 이름 및 아바타 추가
                .in("user_id", customerIds);
              if (usersData) {
                const vMap: Record<string, boolean> = {};
                const nMap: Record<string, string> = {}; // 이름 맵 추가
                const aMap: Record<string, string | null> = {};
                usersData.forEach((u: any) => {
                  vMap[u.user_id] = u.is_phone_verified === true;
                  nMap[u.user_id] =
                    u.nickname && u.nickname.trim() !== ""
                      ? u.nickname
                      : u.name || t("proRequestList.unknownCustomer");
                  aMap[u.user_id] = u.avatar_url || null;
                });
                setCustomerVerifiedMap(vMap);
                setCustomerNameMap(nMap);
                setCustomerAvatarMap(aMap);
              }

              // ── [확장] 3-15-0 어뷰징 적발 고객 조회 (Pro에게만 노출) ──
              const { data: flaggedData } = await supabase
                .from("user_penalty_stats")
                .select("user_id")
                .in("user_id", customerIds)
                .eq("is_flagged", true);
              if (flaggedData) {
                setFlaggedCustomerIds(
                  new Set(flaggedData.map((f: any) => f.user_id)),
                );
              }
            }
          }
        } else {
          const { data } = await supabase
            .from("match_requests")
            .select("*, categories(name, name_en)")
            .eq("status", "OPEN")
            .order("created_at", { ascending: false });
          if (data) {
            setRequests(data);
            // ✅ 추가: else 분기에도 고객 이름/아바타 맵 구성
            const customerIds = Array.from(
              new Set(data.map((r: any) => r.customer_id).filter(Boolean)),
            );
            if (customerIds.length > 0) {
              const { data: usersData } = await supabase
                .from("user_cards")
                .select(
                  "user_id, is_phone_verified, nickname, name, avatar_url",
                )
                .in("user_id", customerIds);
              if (usersData) {
                const vMap: Record<string, boolean> = {};
                const nMap: Record<string, string> = {};
                const aMap: Record<string, string | null> = {};
                usersData.forEach((u: any) => {
                  vMap[u.user_id] = u.is_phone_verified === true;
                  nMap[u.user_id] =
                    u.nickname && u.nickname.trim() !== ""
                      ? u.nickname
                      : u.name || t("proRequestList.unknownCustomer");
                  aMap[u.user_id] = u.avatar_url || null;
                });
                setCustomerVerifiedMap(vMap);
                setCustomerNameMap(nMap);
                setCustomerAvatarMap(aMap);
              }
            }
          }
        }
      }
    };
    // 이전 조회가 끝나기 전이면 겹쳐 실행하지 않고, 끝난 뒤 한 번 더 실행
    if (inFlightRef.current) {
      dirtyRef.current = true;
      return;
    }
    inFlightRef.current = true;
    setIsRefreshing(true);
    fetchRequests().finally(() => {
      inFlightRef.current = false;
      setIsRefreshing(false);
      if (dirtyRef.current) {
        dirtyRef.current = false;
        scheduleRefetch();
      }
    });
  }, [refreshTrigger, scheduleRefetch]);

  // [뱃지 동기화] localStorage 기반 읽음 상태와 GNB 뱃지를 동기화
  // 요청 목록 로드 후, 읽지 않은(localStorage에 없는) 활성 신규 요청이 있으면 뱃지 유지
  useEffect(() => {
    if (requests.length === 0) return;
    const newUnreadRequests = requests.filter((req) => {
      const isQuoted = quotedRequestIds.includes(req.request_id);
      if (isQuoted) return false; // 이미 견적 보낸 건은 "새로운 요청"이 아님
      // 만료/마감된 요청은 뱃지 대상에서 제외
      const expiresAt =
        new Date(req.created_at).getTime() + 48 * 60 * 60 * 1000;
      const isExpired = expiresAt <= Date.now();
      if (isExpired) return false;
      if (req.status !== "OPEN") return false;
      if (req.quote_count >= (req.max_quotes || 5)) return false;
      return !readRequestIds.has(req.request_id);
    });
    if (newUnreadRequests.length > 0) {
      window.dispatchEvent(
        new CustomEvent("force-requests-badge", { detail: true }),
      );
    } else {
      window.dispatchEvent(new Event("requests-read"));
    }
  }, [requests, readRequestIds, quotedRequestIds]);

  const handleRequestClick = (requestId: string) => {
    try {
      const stored = localStorage.getItem("read_requests");
      let parsed: string[] = [];
      if (stored) {
        parsed = JSON.parse(stored);
        if (!Array.isArray(parsed)) parsed = [];
      }
      if (!parsed.includes(requestId)) {
        parsed.push(requestId);
        localStorage.setItem("read_requests", JSON.stringify(parsed));
      }
      setReadRequestIds((prev) => new Set([...Array.from(prev), requestId]));
    } catch (error) {
      console.error("Failed to update read_requests in localStorage", error);
    }

    // 1. DB 알림 상태 낙관적/백그라운드 업데이트 (await 없이 비동기 실행)
    if (currentUserId) {
      supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", currentUserId)
        .eq("type", "MATCH")
        .eq("reference_id", requestId)
        .eq("is_read", false)
        .then(async () => {
          // 1. 일반 알림(종 모양) 갱신 트리거
          window.dispatchEvent(new Event("notifications-updated"));

          // 2. 잔여 읽지 않은 알림 개수 확인 후 동기화
          const { count, error } = await supabase
            .from("notifications")
            .select("*", { count: "exact", head: true })
            .eq("user_id", currentUserId)
            .eq("type", "MATCH")
            .eq("is_read", false);

          if (!error && count === 0) {
            window.dispatchEvent(new Event("requests-read"));
          }
        });
    }
    // 3. 상세 페이지로 이동
    router.push(`/pro/requests/${requestId}`);
  };

  useEffect(() => {
    if (!currentUserId) return;
    const channel = supabase
      .channel(`pro_requests_${currentUserId}`)
      // 새 요청: 내 서비스/지역 필터는 서버에서 못 하므로 3초 디바운스 재조회
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "match_requests" },
        () => {
          scheduleRefetch();
        },
      )
      // 요청 변경: 목록에 있는 요청 1건만 병합 (전체 재조회 없음)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "match_requests" },
        async (payload) => {
          const row = payload.new as any;
          const newStatus = row?.status;
          const reqId = row?.request_id;
          if (!reqId) return;
          setRequests((prev) =>
            prev.some((r) => r.request_id === reqId)
              ? prev.map((r) =>
                  r.request_id === reqId
                    ? {
                        ...r,
                        status: newStatus ?? r.status,
                        quote_count: row.quote_count ?? r.quote_count,
                      }
                    : r,
                )
              : prev,
          );
          // [핵심] 마감된 요청의 MATCH 알림을 자동 읽음 처리 → GNB 뱃지 잔류 방지
          if (newStatus && newStatus !== "OPEN") {
            await supabase
              .from("notifications")
              .update({ is_read: true })
              .eq("user_id", currentUserId)
              .eq("type", "MATCH")
              .eq("reference_id", reqId)
              .eq("is_read", false);
            window.dispatchEvent(new Event("requests-read"));
          }
        },
      )
      // 내 견적 상태 변경 (ACCEPTED/REJECTED) 시 반영 — 내 견적만 구독
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "match_quotes",
          filter: `pro_id=eq.${currentUserId}`,
        },
        () => {
          scheduleRefetch();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, scheduleRefetch]);

  // ── [핫픽스] Supabase Broadcast 수신: 고객이 요청 취소 시 RLS 우회하여 즉시 반영 ──
  useEffect(() => {
    const syncChannel = supabase
      .channel("request-status-sync")
      .on("broadcast", { event: "request-canceled" }, (payload: any) => {
        const canceledId = payload?.payload?.request_id;
        if (canceledId) {
          console.log("🚫 [Broadcast] 고객 요청 취소 감지:", canceledId);
          setRequests((prev) =>
            prev.filter((r) => r.request_id !== canceledId),
          );
          window.dispatchEvent(new Event("requests-read"));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(syncChannel);
    };
  }, []);

  // [보강] 알림 시스템 기반 실시간 갱신 (Supabase Realtime 미작동 시에도 동작 보장)
  useEffect(() => {
    const handleProDataChanged = () => scheduleRefetch();
    window.addEventListener("pro-data-changed", handleProDataChanged);
    return () =>
      window.removeEventListener("pro-data-changed", handleProDataChanged);
  }, [scheduleRefetch]);

  return (
    <div className="min-h-full bg-[#f7f8f2] pb-24 max-w-3xl mx-auto w-full">
      {/* 헤더 */}
      <header className="px-4 pt-5 pb-1 flex flex-col gap-3 sm:px-8 lg:pt-8">
        <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#142522] lg:text-[28px]">
          {t("proRequestList.pageTitle")}
        </h1>

        {/* 메인 탭 */}
        <div className="ds-segment">
          <button
            onClick={() => setFilterType("NEW")}
            aria-pressed={filterType === "NEW"}
          >
            {t("proRequestList.tabNew")}
          </button>
          <button
            onClick={() => setFilterType("QUOTED")}
            aria-pressed={filterType === "QUOTED"}
          >
            {t("proRequestList.tabQuoted")}
          </button>
        </div>

        {/* 2뎁스 서브 탭 (보낸 견적 선택 시에만 노출) */}
        {filterType === "QUOTED" && (
          <div className="flex gap-2">
            <button
              onClick={() => setQuotedSubTab("IN_PROGRESS")}
              aria-pressed={quotedSubTab === "IN_PROGRESS"}
              className="ds-chip"
            >
              {t("proRequestList.subTabInProgress")}
            </button>
            <button
              onClick={() => setQuotedSubTab("ARCHIVED")}
              aria-pressed={quotedSubTab === "ARCHIVED"}
              className="ds-chip"
            >
              {t("proRequestList.subTabArchived")}
            </button>
          </div>
        )}
      </header>

      <div className="px-4 pt-3 space-y-3 sm:px-8">
        {!isAcceptingRequests ? (
          <div className="ds-card mt-2 flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1ec] text-[#56665f]">
              <svg
                aria-hidden="true"
                className="h-8 w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 10.5V8a5 5 0 0 1 10 0v2.5M6 10.5h12v9.5H6z" />
              </svg>
            </span>
            <h2 className="text-lg font-bold text-[#142522] mb-2">
              {t("proRequestList.vacationTitle")}
            </h2>
            <p className="text-[15px] text-[#56665f] max-w-xs leading-relaxed mb-5">
              {t("proRequestList.vacationDesc")}
            </p>
            <button
              onClick={() => router.push("/profile")}
              className="ds-btn ds-btn--primary"
            >
              {t("proRequestList.vacationBtn")}
            </button>
          </div>
        ) : (
          <>
            {/* 보관함 CS 방어 배너 */}
            {filterType === "QUOTED" && quotedSubTab === "ARCHIVED" && (
              <div className="flex items-start gap-3 rounded-[16px] bg-[#e8f3ed] p-4 text-sm leading-relaxed">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined shrink-0 text-[20px] text-[#176b57]"
                >
                  lightbulb
                </span>
                <p className="text-[#2f3f3a]">
                  {t("proRequestList.archiveBanner")}
                </p>
              </div>
            )}
            {requests.filter((req) => {
              const isQuoted = quotedRequestIds.includes(req.request_id);
              if (filterType === "NEW") {
                const expiresAt =
                  new Date(req.created_at).getTime() + 48 * 60 * 60 * 1000;
                const isExpired = expiresAt <= now;
                return !isQuoted && req.status !== "CANCELED" && !isExpired; // ── [핫픽스] 취소/만료된 요청 제외 ──
              }
              if (filterType === "QUOTED") {
                if (!isQuoted) return false;
                const myQuote = proQuotes.find(
                  (q) => q.request_id === req.request_id,
                );
                const isAccepted = myQuote?.status === "ACCEPTED";
                const isMatchedButNotMe =
                  req.status === "MATCHED" && !isAccepted;
                const isCanceled = ["CANCELED", "CANCELED_BY_ADMIN"].includes(
                  req.status,
                );

                // 48시간 만료 여부
                const isExpired = req.created_at
                  ? new Date(req.created_at).getTime() + 48 * 60 * 60 * 1000 <=
                    now
                  : false;

                // 리뷰 작성 완료 여부
                const isReviewed = reviewedRequestIds.has(req.request_id);

                // ACCEPTED 후 30일 경과 여부 (updated_at 우선, 없을 시 created_at 폴백)
                const matchedAt = req.updated_at
                  ? new Date(req.updated_at).getTime()
                  : new Date(req.created_at).getTime();
                const is30DaysOver =
                  isAccepted && now - matchedAt > 30 * 24 * 60 * 60 * 1000;

                const isArchived =
                  isMatchedButNotMe ||
                  isCanceled ||
                  isExpired ||
                  isReviewed ||
                  is30DaysOver;

                if (quotedSubTab === "IN_PROGRESS") return !isArchived;
                if (quotedSubTab === "ARCHIVED") {
                  if (!isArchived) return false;
                  // 7일 숨김: updated_at 우선, 없을 시 created_at 폴백
                  const baseTime = req.updated_at
                    ? new Date(req.updated_at).getTime()
                    : new Date(req.created_at).getTime();
                  if (now - baseTime > 7 * 24 * 60 * 60 * 1000) return false;
                  return true;
                }
              }
              return true;
            }).length === 0 ? (
              filterType === "QUOTED" && quotedSubTab === "ARCHIVED" ? (
                <div className="flex flex-col items-center justify-center py-12 w-full mt-2">
                  <div className="relative flex flex-col items-center">
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1ec] text-[#56665f]">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined"
                        style={{ fontSize: "30px" }}
                      >
                        inventory_2
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#142522] mb-1">
                      {t("proRequestList.noArchived")}
                    </h3>
                    <p className="text-[15px] text-[#56665f] text-center max-w-[260px] leading-relaxed">
                      {t("proRequestList.noArchivedSubtext")}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-14 w-full">
                  <div className="flex flex-col items-center text-center">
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
                        <path d="M3.75 13.25 6.1 6.1A2 2 0 0 1 8 4.75h8a2 2 0 0 1 1.9 1.35l2.35 7.15v5.25a1.75 1.75 0 0 1-1.75 1.75h-13a1.75 1.75 0 0 1-1.75-1.75z" />
                        <path d="M3.75 13.25h4.1L9 15.5h6l1.15-2.25h4.1" />
                      </svg>
                    </div>
                    <h2 className="text-xl font-bold text-[#142522] mb-2">
                      {t("proRequestList.emptyTitle")}
                    </h2>
                    <p className="text-[#56665f] max-w-[280px] leading-relaxed text-[15px]">
                      {t("proRequestList.emptySubtext")}
                    </p>
                  </div>
                  {/* Refresh Feed 버튼 */}
                  <div className="mt-7 w-full max-w-xs">
                    <button
                      onClick={() => setRefreshTrigger((prev) => prev + 1)}
                      disabled={isRefreshing}
                      className="ds-btn ds-btn--primary ds-btn--block"
                    >
                      {isRefreshing ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>{t("proRequestList.refreshFeed")}</span>
                        </>
                      ) : (
                        t("proRequestList.refreshFeed")
                      )}
                    </button>
                  </div>
                </div>
              )
            ) : (
              requests
                .filter((req) => {
                  const isQuoted = quotedRequestIds.includes(req.request_id);
                  if (filterType === "NEW")
                    return !isQuoted && req.status !== "CANCELED"; // ── [핫픽스] 취소된 요청 제외 ──
                  if (filterType === "QUOTED") {
                    if (!isQuoted) return false;
                    const myQuote = proQuotes.find(
                      (q) => q.request_id === req.request_id,
                    );
                    const isAccepted = myQuote?.status === "ACCEPTED";
                    const isMatchedButNotMe =
                      req.status === "MATCHED" && !isAccepted;
                    const isCanceled = [
                      "CANCELED",
                      "CANCELED_BY_ADMIN",
                    ].includes(req.status);

                    // 48시간 만료 여부
                    const isExpired = req.created_at
                      ? new Date(req.created_at).getTime() +
                          48 * 60 * 60 * 1000 <=
                        now
                      : false;

                    // 리뷰 작성 완료 여부
                    const isReviewed = reviewedRequestIds.has(req.request_id);

                    // ACCEPTED 후 30일 경과 여부 (updated_at 우선, 없을 시 created_at 폴백)
                    const matchedAt = req.updated_at
                      ? new Date(req.updated_at).getTime()
                      : new Date(req.created_at).getTime();
                    const is30DaysOver =
                      isAccepted && now - matchedAt > 30 * 24 * 60 * 60 * 1000;

                    const isArchived =
                      isMatchedButNotMe ||
                      isCanceled ||
                      isExpired ||
                      isReviewed ||
                      is30DaysOver;

                    if (quotedSubTab === "IN_PROGRESS") return !isArchived;
                    if (quotedSubTab === "ARCHIVED") {
                      if (!isArchived) return false;
                      // 7일 숨김: updated_at 우선, 없을 시 created_at 폴백
                      const baseTime = req.updated_at
                        ? new Date(req.updated_at).getTime()
                        : new Date(req.created_at).getTime();
                      if (now - baseTime > 7 * 24 * 60 * 60 * 1000)
                        return false;
                      return true;
                    }
                  }
                  return true;
                })
                .map((req) => {
                  const customerName =
                    customerNameMap[req.customer_id] ||
                    t("proRequestList.unknownCustomer");
                  const customerAvatar = customerAvatarMap[req.customer_id];
                  const expiresAt =
                    new Date(req.created_at).getTime() + 48 * 60 * 60 * 1000;
                  const diffMs = expiresAt - now;
                  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                  const diffMinutes = Math.floor(
                    (diffMs % (1000 * 60 * 60)) / (1000 * 60),
                  );

                  const isExpired = diffMs <= 0;
                  const isHurrying = diffHours < 24 && !isExpired;

                  const myQuote = proQuotes.find(
                    (q) => q.request_id === req.request_id,
                  );
                  const isAccepted = myQuote?.status === "ACCEPTED";
                  const isMatchedButNotMe =
                    req.status === "MATCHED" && !isAccepted;
                  // [소급 방어] 보너스 정책 도입일 이후 생성된 미열람 견적만 환급 UI 표시
                  const BONUS_POLICY_DATE = new Date("2026-03-02T00:00:00Z");
                  const isUnreadRefund =
                    isMatchedButNotMe &&
                    myQuote &&
                    myQuote.is_read === false &&
                    new Date(myQuote.created_at) >= BONUS_POLICY_DATE;
                  const isReviewed = reviewedRequestIds.has(req.request_id);

                  const isClosed =
                    isExpired ||
                    req.status === "MATCHED" ||
                    req.quote_count >= (req.max_quotes || 5);
                  const isReadLocally = readRequestIds.has(req.request_id);

                  return (
                    <div
                      key={req.request_id}
                      className={`ds-card p-4 ${
                        isExpired || isMatchedButNotMe ? "opacity-60" : ""
                      }`}
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="w-11 h-11 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
                            {customerAvatar ? (
                              <img
                                src={customerAvatar}
                                alt={t("common.profileImage")}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <svg
                                className="w-6 h-6 text-[#8a958f]"
                                fill="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                              </svg>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-[15px] font-bold leading-snug text-[#142522]">
                              {customerName}
                              {t("proRequestList.requestTitle")}
                            </h2>
                            <p className="mt-0.5 text-[13px] leading-snug text-[#56665f]">
                              {req.categories?.name_en || req.service_type
                                ? `${req.categories?.name_en || req.service_type} | `
                                : ""}
                              {req.region
                                ? formatRegionLabel(
                                    req.region,
                                    t("requestForm.allRegions"),
                                  )
                                : t("customerQuotes.noRegion")}
                            </p>
                            {customerVerifiedMap[req.customer_id] && (
                              <span className="ds-badge ds-badge--green mt-1.5 mr-1">
                                {t("proRequestList.verifiedCustomer")}
                              </span>
                            )}
                            {/* ── [확장] 3-15-0 어뷰징 경고 배지 (고수에게만 노출) ── */}
                            {flaggedCustomerIds.has(req.customer_id) && (
                              <span className="ds-badge ds-badge--danger mt-1.5">
                                {t("proRequestList.abuseWarning")}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <span
                            className={`ds-badge ${isClosed ? "" : "ds-badge--green"}`}
                          >
                            {req.quote_count} / {req.max_quotes || 5}
                            {t("proBidding.proCount")}{" "}
                            {isClosed
                              ? t("proRequestList.bidClosed")
                              : t("proRequestList.bidding")}
                          </span>
                          <div
                            className={`text-[13px] mt-1.5 font-semibold ${
                              isExpired || isMatchedButNotMe
                                ? "text-[#56665f]"
                                : isHurrying
                                  ? "text-[#b42318]"
                                  : "text-[#56665f]"
                            }`}
                          >
                            {req.status === "MATCHED"
                              ? t("proRequestList.matched")
                              : isExpired
                                ? t("proRequestList.expired")
                                : `${diffHours}${t("proRequestList.hours")} ${diffMinutes}${t("proRequestList.minutes")} ${t("proRequestList.timeLeft")}`}
                          </div>
                        </div>
                      </div>
                      {isReviewed ? (
                        <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#eef1ec] px-3 py-2.5 text-sm font-semibold text-[#56665f]">
                          <svg
                            aria-hidden="true"
                            className="h-[18px] w-[18px] shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                          {t("proRequestList.dealDone")}
                        </div>
                      ) : isAccepted ? (
                        <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#e2f2a6] px-3 py-2.5 text-sm font-bold text-[#173e31]">
                          <svg
                            aria-hidden="true"
                            className="h-[18px] w-[18px] shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                          {t("proRequestList.matchSuccess")}
                        </div>
                      ) : isMatchedButNotMe ? (
                        <div
                          className={`mt-3 flex items-center gap-2 rounded-[12px] px-3 py-2.5 text-sm font-semibold ${
                            isUnreadRefund
                              ? "bg-[#e8f3ed] text-[#124c40]"
                              : "bg-[#eef1ec] text-[#56665f]"
                          }`}
                        >
                          {isUnreadRefund ? (
                            <svg
                              aria-hidden="true"
                              className="h-[18px] w-[18px] shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5c-1.5-3-5-3.5-5-1.25S9.5 7.5 12 7.5zm0 0c1.5-3 5-3.5 5-1.25S14.5 7.5 12 7.5z" />
                            </svg>
                          ) : (
                            <svg
                              aria-hidden="true"
                              className="h-[18px] w-[18px] shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M7 10.5V8a5 5 0 0 1 10 0v2.5M6 10.5h12v9.5H6z" />
                            </svg>
                          )}
                          {isUnreadRefund
                            ? t("proRequestList.unreadRefund")
                            : t("proRequestList.closedOther")}
                        </div>
                      ) : myQuote ? (
                        <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#e8f3ed] px-3 py-2.5 text-sm font-semibold text-[#124c40]">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="w-[18px] h-[18px] shrink-0"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {t("proRequestList.alreadySent")}
                        </div>
                      ) : null}

                      <button
                        onClick={() => handleRequestClick(req.request_id)}
                        disabled={
                          (isExpired && !isAccepted) ||
                          isMatchedButNotMe ||
                          NOT_BIDDABLE.includes(req.status)
                        }
                        className={`ds-btn ds-btn--block mt-3 break-keep ${
                          (isExpired && !isAccepted) ||
                          isMatchedButNotMe ||
                          NOT_BIDDABLE.includes(req.status)
                            ? isUnreadRefund
                              ? "cursor-not-allowed bg-[#e8f3ed] text-[#124c40] !opacity-100"
                              : "cursor-not-allowed bg-[#eef1ec] text-[#56665f] !opacity-100"
                            : !myQuote && !isAccepted
                              ? "ds-btn--primary"
                              : "ds-btn--secondary"
                        }`}
                      >
                        {isAccepted
                          ? t("proRequestList.btnDetail")
                          : req.status === "CANCELED" ||
                              req.status === "CANCELED_BY_ADMIN"
                            ? t("proRequestList.btnCanceled")
                            : req.status === "CLOSED" ||
                                req.status === "EXPIRED"
                              ? t("proRequestList.btnRequestClosed")
                              : isMatchedButNotMe
                                ? isUnreadRefund
                                  ? t("proRequestList.btnUnreadRefund")
                                  : t("proRequestList.btnClosedOther")
                                : req.quote_count >= (req.max_quotes || 5) &&
                                    !myQuote
                                  ? t("proRequestList.btnFull")
                                  : isExpired
                                    ? t("proRequestList.btnExpired")
                                    : myQuote
                                      ? t("proRequestList.btnDetail")
                                      : isReadLocally
                                        ? t("proRequestList.btnSend")
                                        : t("proRequestList.btnViewNew")}
                      </button>
                    </div>
                  );
                })
            )}
          </>
        )}
      </div>
    </div>
  );
}
