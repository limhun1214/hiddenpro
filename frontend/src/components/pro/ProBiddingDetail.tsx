"use client";

import React, { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { useLocale, useTranslations } from "next-intl";
import { localizeServiceName } from "@/lib/serviceNameLocalizer";
import { formatRegionLabel } from "@/lib/regionLabel";

// 사용자가 올린 이미지 링크는 https 만 링크로 렌더 (javascript:, http: 차단)
const isSafeHttpsUrl = (u: unknown): u is string => {
  if (typeof u !== "string") return false;
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
};
import AppIcon from "@/components/common/AppIcon";
import { CloseIcon } from "@/components/common/UiIcons";
import {
  DYNAMIC_ANSWER_LABELS,
  DYNAMIC_ANSWER_ORDERED_KEYS,
} from "@/constants/dynamicAnswerLabels";
import {
  fetchQuoteSendStatus,
  isDailyLimitReached,
  parseQuoteErrorCode,
  QUOTE_ERROR_MESSAGE_KEY,
  type QuoteSendStatus,
} from "@/lib/quoteBilling";
import { REFERRAL_PROGRAM_ENABLED } from "@/lib/features";
import QuoteQuotaBanner from "@/components/pro/QuoteQuotaBanner";

export default function ProBiddingDetail({ requestId }: { requestId: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { showToast } = useToast();
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<any>(null);
  const [chatRoomId, setChatRoomId] = useState<string | null>(null);
  const [isReviewed, setIsReviewed] = useState(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerAvatar, setCustomerAvatar] = useState<string | null>(null);

  // 견적 폼 상태
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteDescription, setQuoteDescription] = useState("");
  const [quoteImage, setQuoteImage] = useState<File | null>(null); // legacy (can remove later if sure, but keeping to avoid re-writing everything if used elsewhere, wait, I will rewrite)
  const [quoteImages, setQuoteImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── 관리자 설정 동기화: platform_settings 테이블에서 동적 로드 ──
  const [costToQuote, setCostToQuote] = useState(0); // 0으로 초기화 → 로드 전 절대 렌더링 금지
  const [maxQuotes, setMaxQuotes] = useState(5);
  const [agreeNoRefund, setAgreeNoRefund] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isPriceReady, setIsPriceReady] = useState(false); // [로딩 가드] 단가 결정 전 버튼 표시 차단
  // ── 서버가 결정한 견적 비용·무료 여부·하루 한도 (get_quote_send_status) ──
  const [quoteStatus, setQuoteStatus] = useState<QuoteSendStatus | null>(null);
  const [quoteStatusError, setQuoteStatusError] = useState(false);
  const MAX_IMAGES = 3;

  // ── [확장 1단계] 원클릭 템플릿 시스템 ──
  const [templates, setTemplates] = useState<
    { id: number; title: string; content: string; attachments?: string[] }[]
  >([]);
  const [showTemplatePanel, setShowTemplatePanel] = useState(false);
  const [newTplTitle, setNewTplTitle] = useState("");
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  // ── [확장] 템플릿에서 로드된 기업로드 이미지 URL 추적 (File 객체와 분리) ──
  const [preloadedImageUrls, setPreloadedImageUrls] = useState<string[]>([]);

  // ── [확장 2단계] 인앱 충전 브릿지 ──
  const [myBalance, setMyBalance] = useState<number | null>(null);
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [currentProId, setCurrentProId] = useState<string | null>(null);

  // ── 견적 비용·무료 여부·오늘 남은 견적·잔액을 서버에서 한 번에 조회 ──
  const loadQuoteStatus = async (): Promise<QuoteSendStatus | null> => {
    try {
      const status = await fetchQuoteSendStatus(requestId);
      setQuoteStatus(status);
      setQuoteStatusError(false);
      setMaxQuotes(status.maxQuotesPerRequest);
      setCostToQuote(status.cost ?? 0);
      setMyBalance(status.balance);
      setIsPriceReady(true); // ✅ 단가 확정 완료 → UI 렌더링 허용
      return status;
    } catch (e: unknown) {
      console.error("[견적 상태 조회 실패]", e);
      setQuoteStatusError(true);
      return null;
    }
  };

  // [단일 비동기 플로우] 요청서 → 견적 상태 순차 로드 (Flickering 원천 차단)
  useEffect(() => {
    const loadAll = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const sessionUser = authData?.user;
      if (sessionUser) setCurrentProId(sessionUser.id);

      const { data } = await supabase
        .from("match_requests")
        .select("*, match_quotes(*), categories(name, base_price)")
        .eq("request_id", requestId)
        .single();

      setRequest(data);

      // 비용은 서버(get_quote_send_status)가 결정: 무료 모드 → 0, 유료 → 카테고리 단가 > 기본 단가
      if (sessionUser) await loadQuoteStatus();

      // ── [확장 1단계] 템플릿 로드 ──
      if (sessionUser) {
        const { data: tpls } = await supabase
          .from("pro_quote_templates")
          .select("id, title, content, attachments")
          .eq("pro_id", sessionUser.id)
          .order("created_at", { ascending: false });
        if (tpls) setTemplates(tpls);
      }

      if (data?.customer_id) {
        const { data: customerData } = await supabase
          .from("user_cards")
          .select("nickname, name, avatar_url")
          .eq("user_id", data.customer_id)
          .single();
        if (customerData) {
          setCustomerName(
            customerData.nickname && customerData.nickname.trim() !== ""
              ? customerData.nickname
              : customerData.name || t("proBidding.unknownCustomer"),
          );
          setCustomerAvatar(customerData.avatar_url || null);
        }
      }

      if (sessionUser && data?.match_quotes) {
        const myQuote = data.match_quotes.find(
          (q: any) => q.pro_id === sessionUser.id,
        );
        if (myQuote) {
          setIsSent(true);
          setSubmittedQuote(myQuote);

          // 채팅방 ID 조회
          const { data: roomData } = await supabase
            .from("chat_rooms")
            .select("room_id")
            .eq("request_id", requestId)
            .eq("pro_id", sessionUser.id)
            .single();

          if (roomData) {
            setChatRoomId(roomData.room_id);

            // 리뷰 존재 여부 확인
            const { count } = await supabase
              .from("reviews")
              .select("*", { count: "exact", head: true })
              .eq("room_id", roomData.room_id);

            if (count && count > 0) {
              setIsReviewed(true);
            }
          }
        }
      }

      setLoading(false);
    };
    loadAll();
  }, [requestId]);

  // ── 실시간 요청 상태 동기화 (MATCHED 즉시 반영) ──
  useEffect(() => {
    const channel = supabase
      .channel(`request_status_${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "match_requests",
          filter: `request_id=eq.${requestId}`,
        },
        (payload) => {
          console.log("🔄 [Realtime] 요청 상태 변경 감지:", payload.new);
          setRequest((prev: any) =>
            prev ? { ...prev, ...payload.new } : prev,
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId]);

  // 사진 선택 핸들러
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const selectedFiles = Array.from(e.target.files);

    if (quoteImages.length + selectedFiles.length > MAX_IMAGES) {
      showToast(`${t("requestForm.imageMax")}`, "warning");
      return;
    }

    const validFiles = selectedFiles.filter((file) => {
      if (file.size > 5 * 1024 * 1024) {
        showToast(`${file.name}: ${t("profile.photoSizeError")}`, "warning");
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setQuoteImages((prev) => [...prev, ...validFiles]);

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input value to allow selecting same file again if removed
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setQuoteImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendQuote = async () => {
    if (isSubmitting || isSent) return;

    const { data: authData } = await supabase.auth.getUser();
    const sessionUser = authData?.user;

    if (!sessionUser) {
      showToast(t("proBidding.loginRequired"), "error");
      return;
    }

    // 폼 검증
    if (!quotePrice || Number(quotePrice) <= 0) {
      showToast(t("proBidding.invalidPrice"), "error", true);
      return;
    }
    if (!quoteDescription.trim()) {
      showToast(t("proBidding.noDescription"), "error", true);
      return;
    }

    // [CS 방어] 유료 견적은 환불 불가 동의 체크박스 미체크 시 발송 차단 (무료 견적은 동의 불필요)
    const isFreeQuote = quoteStatus?.freeMode === true || costToQuote === 0;
    if (!isFreeQuote && !agreeNoRefund) {
      return;
    }
    // 하루 한도 도달 시 사진 업로드 전에 차단 (불필요한 업로드 방지)
    if (isDailyLimitReached(quoteStatus)) {
      setShowConfirmModal(false);
      showToast(t(QUOTE_ERROR_MESSAGE_KEY.DAILY_LIMIT), "warning");
      return;
    }
    setShowConfirmModal(false);

    setIsSubmitting(true);

    try {
      // [방어 로직] 발송 직전 요청서 최신 상태 재검증 (stale data 방어)
      const { data: latestReq } = await supabase
        .from("match_requests")
        .select("status, quote_count")
        .eq("request_id", requestId)
        .single();

      if (latestReq?.status !== "OPEN") {
        showToast(t("proBidding.requestClosed"), "error");
        setRequest((prev: any) =>
          prev
            ? {
                ...prev,
                status: latestReq?.status,
                quote_count: latestReq?.quote_count,
              }
            : prev,
        );
        setIsSubmitting(false);
        return;
      }
      if ((latestReq?.quote_count || 0) >= maxQuotes) {
        showToast(t("proBidding.slotsFullError"), "error");
        setRequest((prev: any) =>
          prev ? { ...prev, quote_count: latestReq?.quote_count } : prev,
        );
        setIsSubmitting(false);
        return;
      }

      // [개선된 단일 트랜잭션 로직: 이미지 우선 다중 업로드 -> RPC 한 번에 호출]
      let imageUrl: string | null = null;
      // ── [확장] 새 File 업로드 URL + 템플릿에서 로드된 기업로드 URL 합산 ──
      let allImageUrls: string[] = [...preloadedImageUrls];

      if (quoteImages.length > 0) {
        const uploadPromises = quoteImages.map(async (file) => {
          const tempId = crypto.randomUUID();
          const fileExt = file.name.split(".").pop();
          const filePath = `quotes/${tempId}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from("quote_images")
            .upload(filePath, file, { upsert: true });

          if (uploadError) throw uploadError;

          const { data: publicUrlData } = supabase.storage
            .from("quote_images")
            .getPublicUrl(filePath);

          return publicUrlData.publicUrl;
        });

        try {
          const uploadedUrls = await Promise.all(uploadPromises);
          allImageUrls = [...allImageUrls, ...uploadedUrls];
        } catch (e: any) {
          console.warn("이미지 업로드 실패:", e.message);
          throw new Error(t("proBidding.imageUploadFailed"));
        }
      }

      if (allImageUrls.length > 0) {
        imageUrl = JSON.stringify(allImageUrls);
      }

      // 2단계: RPC로 견적 생성 + 금액/설명/사진 업뎃 + 캐시 차감 (원자적 단일 트랜잭션)
      const { data: quoteId, error } = await supabase.rpc(
        "send_quote_and_deduct_cash",
        {
          p_pro_id: sessionUser.id,
          p_request_id: requestId,
          p_deduct_amount: costToQuote,
          p_price: Number(quotePrice),
          p_description: quoteDescription || null,
          p_image_url: imageUrl,
        },
      );

      if (error) {
        console.error("RPC Error:", error);
        // DB 오류 메시지의 [코드]로 안내 문구 결정
        const code = parseQuoteErrorCode(error.message);
        if (code === "INSUFFICIENT_BALANCE") {
          if (quoteStatus?.paymentEnabled) {
            // ── [확장 2단계] 화면 이탈 제거 → 인앱 충전 모달 (결제 오픈 후에만) ──
            setShowChargeModal(true);
          } else {
            showToast(t("quoteBilling.paymentUnavailable"), "warning", true);
          }
        } else if (code === "DAILY_LIMIT") {
          showToast(t(QUOTE_ERROR_MESSAGE_KEY.DAILY_LIMIT), "warning", true);
          loadQuoteStatus();
        } else if (code === "ALREADY_SENT") {
          showToast(t(QUOTE_ERROR_MESSAGE_KEY.ALREADY_SENT), "warning");
        } else if (code !== "UNKNOWN") {
          showToast(
            t(QUOTE_ERROR_MESSAGE_KEY[code]),
            "error",
            code === "INVALID_PRICE",
          );
        } else {
          throw error;
        }
        setIsSubmitting(false);
        return;
      }

      // 4단계: 고객 알림은 DB 트리거가 만든다 (브라우저에서 알림을 직접 넣지 않음)

      setIsSent(true);
      showToast(t("proBidding.sendSuccess"), "success");
      window.dispatchEvent(new CustomEvent("wallet-updated"));

      // ── [추천인 보상] 프로그램 폐기(2026-10-01) — 스위치로 비활성화, 코드는 보존 ──
      if (REFERRAL_PROGRAM_ENABLED) {
        showToast(
          `💰 ${t("proBidding.referralToast")} → /referral`,
          "info",
          true,
        );
        try {
          const { count } = await supabase
            .from("match_quotes")
            .select("quote_id", { count: "exact", head: true })
            .eq("pro_id", sessionUser.id);
          if (count === 1) {
            // 첫 견적 발송 확인 — 추천인 보상 처리 (실패해도 무시)
            supabase
              .rpc("process_referral_reward", {
                p_referred_user_id: sessionUser.id,
              })
              .then(
                (res) => {
                  if (res.data?.success)
                    console.log("[Referral] Reward processed:", res.data);
                },
                () => {},
              );
          }
        } catch {}
      }

      router.push("/pro/requests");
    } catch (e: any) {
      showToast(t("proBidding.sendError") + e.message, "error");
      setIsSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-[60vh] bg-[#f7f8f2] flex items-center justify-center">
        <div role="status" className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#dde3da] border-t-[#176b57] rounded-full animate-spin" />
          <p className="text-[15px] text-[#56665f]">
            {t("proBidding.loading")}
          </p>
        </div>
      </div>
    );
  if (!request)
    return (
      <div className="min-h-[60vh] bg-[#f7f8f2] flex items-center justify-center p-6">
        <div className="text-center">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[#8a958f] mb-3 block"
            style={{ fontSize: "48px" }}
          >
            error_outline
          </span>
          <p className="text-base font-semibold text-[#142522]">
            {t("proBidding.notFound")}
          </p>
        </div>
      </div>
    );

  const timeRemaining = request.created_at
    ? new Date(request.created_at).getTime() + 48 * 60 * 60 * 1000 - Date.now()
    : 0;
  const isExpired = timeRemaining <= 0;
  const hoursRemaining = Math.max(
    0,
    Math.floor(timeRemaining / (1000 * 60 * 60)),
  );
  const minutesRemaining = Math.max(
    0,
    Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60)),
  );
  const isHurry = hoursRemaining < 24 && !isExpired;

  // dynamic_answers 파싱: 모든 키-값을 가독성 있게 렌더링
  const dynamicAnswers = { ...(request.dynamic_answers || {}) };

  if (dynamicAnswers.region_reg && dynamicAnswers.region_city) {
    dynamicAnswers.merged_region = `${dynamicAnswers.region_reg}, ${dynamicAnswers.region_city}`;
    delete dynamicAnswers.region_reg;
    delete dynamicAnswers.region_city;
  }

  const answerEntries = Object.entries(dynamicAnswers).filter(([k, v]) => {
    if (["details_mode", "depth1", "depth2", "_history"].includes(k))
      return false;
    if (v === null || v === undefined || v === "") return false;
    return true;
  });

  answerEntries.sort((a, b) => {
    const indexA = DYNAMIC_ANSWER_ORDERED_KEYS.indexOf(a[0]);
    const indexB = DYNAMIC_ANSWER_ORDERED_KEYS.indexOf(b[0]);
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  const isRequestClosed =
    request.status === "MATCHED" ||
    request.status === "CLOSED" ||
    request.status === "EXPIRED";
  const isQuoteValid =
    Number(quotePrice) > 0 && quoteDescription.trim().length > 0;
  const isFreeQuote = quoteStatus?.freeMode === true || costToQuote === 0;
  const dailyLimitReached = isDailyLimitReached(quoteStatus);
  const canSubmit =
    !isSent &&
    !isExpired &&
    !isRequestClosed &&
    request.quote_count < maxQuotes &&
    !isSubmitting &&
    isPriceReady &&
    !dailyLimitReached &&
    isQuoteValid;
  const canQuote =
    !isSent &&
    !isExpired &&
    !isRequestClosed &&
    request.quote_count < maxQuotes;

  return (
    <div className="relative min-h-full bg-[#f7f8f2] pb-24 max-w-3xl mx-auto w-full">
      {/* 1. 상단 헤더 */}
      <header className="border-b border-[#eef1ec] bg-white px-2 py-2 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.back()}
            aria-label={t("common.back")}
            className="ds-icon-btn flex-shrink-0 !text-[#142522]"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined"
              style={{ fontSize: "24px" }}
            >
              arrow_back
            </span>
          </button>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
              {customerAvatar ? (
                <img
                  src={customerAvatar}
                  alt={t("common.profileImage")}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[#8a958f]"
                  style={{ fontSize: "22px" }}
                >
                  person
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] font-bold text-[#142522] truncate">
                {customerName || t("proBidding.unknownCustomer")}
                {t("proBidding.requestTitle")}
              </h1>
              <p className="text-[13px] text-[#56665f] truncate">
                {request.service_type
                  ? `${localizeServiceName(request.service_type, locale)} · `
                  : ""}
                {formatRegionLabel(
                  request.region,
                  t("requestForm.allRegions"),
                ) || `${request.categories?.name_en || request.category_id}`}
              </p>
            </div>
          </div>
          <div className="text-right flex-shrink-0 pr-2">
            <span className={`ds-badge ${isExpired ? "" : "ds-badge--green"}`}>
              {request.quote_count}/{maxQuotes}
              {t("proBidding.proCount")}
            </span>
            <div
              className={`text-[13px] mt-1 font-semibold ${
                isExpired
                  ? "text-[#56665f]"
                  : isHurry
                    ? "text-[#b42318]"
                    : "text-[#56665f]"
              }`}
            >
              {isExpired || (request.status && request.status !== "OPEN")
                ? t("proBidding.expired")
                : `${hoursRemaining}${t("proBidding.timeLeft", { min: minutesRemaining })}`}
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4 pb-4 space-y-3 sm:px-8">
        {/* 1.5. 내가 보낸 견적 내용 (발송 완료 시 최상단 노출) */}
        {isSent && submittedQuote && (
          <div className="rounded-[20px] border border-[#cfe3d7] bg-[#e8f3ed]">
            <div className="px-4 py-3 flex items-center gap-2 border-b border-[#cfe3d7]">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[#176b57]"
                style={{ fontSize: "18px" }}
              >
                send
              </span>
              <h3 className="text-[15px] font-bold text-[#142522]">
                {t("proBidding.sentQuoteTitle")}
              </h3>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <span className="mb-1 block text-[13px] font-semibold text-[#124c40]">
                  {t("proBidding.proposedAmount")}
                </span>
                <div className="rounded-[10px] bg-white p-3 text-base font-bold text-[#142522]">
                  {Number(submittedQuote.price).toLocaleString()}
                </div>
              </div>
              {submittedQuote.description && (
                <div>
                  <span className="mb-1 block text-[13px] font-semibold text-[#124c40]">
                    {t("proBidding.quoteDescription")}
                  </span>
                  <div className="whitespace-pre-wrap rounded-[10px] bg-white p-3 text-[15px] leading-relaxed text-[#2f3f3a]">
                    {submittedQuote.description}
                  </div>
                </div>
              )}
              {submittedQuote.image_url && (
                <div>
                  <span className="mb-1 block text-[13px] font-semibold text-[#124c40]">
                    {t("proBidding.attachedPhotos")}
                  </span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {(() => {
                      let imageList: string[] = [];
                      if (submittedQuote.image_url.startsWith("[")) {
                        try {
                          imageList = JSON.parse(submittedQuote.image_url);
                        } catch (e) {
                          imageList = [submittedQuote.image_url];
                        }
                      } else {
                        imageList = [submittedQuote.image_url];
                      }
                      return imageList
                        .filter(isSafeHttpsUrl)
                        .map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block relative cursor-pointer hover:opacity-90 transition"
                          >
                            <img
                              src={url}
                              alt={`${t("proBidding.submittedImageAlt")}${idx + 1}`}
                              className="w-24 h-24 object-cover rounded-[12px] border border-[#cfe3d7] bg-white"
                            />
                          </a>
                        ));
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. 요청 상세 내용 (dynamic_answers 전체 파싱) */}
        <div className="ds-card">
          <div className="px-4 py-3 flex items-center gap-2 border-b border-[#eef1ec]">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[#56665f]"
              style={{ fontSize: "20px" }}
            >
              description
            </span>
            <h3 className="text-[15px] font-bold text-[#142522]">
              {t("proBidding.requestDetails")}
            </h3>
          </div>
          <div className="p-4">
            {answerEntries.length === 0 ? (
              <p className="text-[15px] text-[#56665f] text-center py-4">
                {t("proBidding.noDetails")}
              </p>
            ) : (
              <ul className="space-y-3">
                {answerEntries.map(([key, value]) => {
                  // 키 이름을 사람이 읽기 쉬운 형태로 변환
                  const labelMap = DYNAMIC_ANSWER_LABELS;
                  const label = labelMap[key] || key;

                  return (
                    <li key={key} className="flex flex-col">
                      <span className="mb-1 text-[13px] font-semibold text-[#56665f]">
                        {label}
                      </span>
                      <div className="whitespace-pre-wrap rounded-[10px] bg-[#f7f8f2] p-3 text-[15px] font-medium leading-relaxed text-[#142522]">
                        {(() => {
                          if (
                            value === "상담 시 논의할게요" ||
                            value === "To be discussed with pro"
                          ) {
                            return (
                              <span className="text-[#176b57] font-bold bg-[#176b57]/10 px-2 py-1 rounded-md">
                                {t("proBidding.discussLater")}
                              </span>
                            );
                          }
                          if (
                            value === null ||
                            value === undefined ||
                            value === ""
                          ) {
                            return (
                              <span className="text-[#6b7872]">
                                {t("proBidding.notEntered")}
                              </span>
                            );
                          }
                          if (Array.isArray(value) && value.length === 0) {
                            return (
                              <span className="text-[#6b7872]">
                                {t("proBidding.noSelection")}
                              </span>
                            );
                          }
                          if (
                            value === "없음" ||
                            (Array.isArray(value) &&
                              value.length === 1 &&
                              value[0] === "없음")
                          ) {
                            return (
                              <span className="font-semibold text-[#56665f]">
                                {t("proBidding.none")}
                              </span>
                            );
                          }

                          if (key === "images" && Array.isArray(value)) {
                            return (
                              <div className="flex flex-wrap gap-2 mt-1">
                                {value
                                  .filter((img: any) =>
                                    isSafeHttpsUrl(img?.url),
                                  )
                                  .map((img: any, i: number) => (
                                    <a
                                      key={i}
                                      href={img.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block relative cursor-pointer hover:opacity-90 transition group overflow-hidden rounded-lg"
                                    >
                                      <img
                                        src={img.url}
                                        className="w-24 h-24 object-cover border border-[#dde3da]"
                                        alt={`${t("proBidding.submittedImageAlt")}${i + 1}`}
                                      />
                                      {img.description && (
                                        <span className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-[13px] p-1.5 truncate text-center transition-all group-hover:bg-black/80">
                                          {img.description}
                                        </span>
                                      )}
                                    </a>
                                  ))}
                              </div>
                            );
                          }
                          if (
                            value &&
                            typeof value === "object" &&
                            !Array.isArray(value)
                          ) {
                            const v = value as any;
                            if (v.reg && v.city) return `${v.reg}, ${v.city}`;
                            return JSON.stringify(value);
                          }
                          if (Array.isArray(value)) {
                            return value
                              .map((x: any) =>
                                typeof x === "string"
                                  ? localizeServiceName(x, locale)
                                  : String(x),
                              )
                              .join(", ");
                          }
                          return localizeServiceName(String(value), locale);
                        })()}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* 2-1. 견적 발송 안내: 무료 여부·오늘 남은 견적 (서버 기준) */}
        {canQuote && quoteStatus && <QuoteQuotaBanner status={quoteStatus} />}
        {canQuote && quoteStatusError && (
          <div
            className="flex items-center justify-between gap-3 rounded-[16px] border border-[#f3c5c0] bg-[#fdecea] p-4"
            role="alert"
          >
            <p className="text-sm font-semibold text-[#b42318] break-keep">
              {t("quoteBilling.statusLoadError")}
            </p>
            <button
              type="button"
              onClick={() => loadQuoteStatus()}
              className="ds-btn ds-btn--sm shrink-0 border-[#f3c5c0] bg-white text-[#b42318]"
            >
              {t("quoteBilling.retry")}
            </button>
          </div>
        )}

        {/* 3. 견적 작성 폼 (금액 / 설명 / 사진) */}
        {!isSent && !isExpired && request.quote_count < maxQuotes && (
          <div className="ds-card">
            <div className="px-4 py-3 flex items-center gap-2 border-b border-[#eef1ec]">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[#56665f]"
                style={{ fontSize: "20px" }}
              >
                edit_note
              </span>
              <h3 className="text-[15px] font-bold text-[#142522]">
                {t("proBidding.quoteForm")}
              </h3>
            </div>
            <div className="p-4">
              {/* 금액 입력 */}
              <div className="mb-4">
                <label className="mb-1.5 block text-sm font-semibold text-[#142522]">
                  {t("proBidding.priceLabel")}{" "}
                  <span className="text-[#b42318]">*</span>
                </label>
                <input
                  type="number"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  placeholder={t("proBidding.pricePlaceholder")}
                  min="0"
                  inputMode="decimal"
                  className="ds-input font-semibold placeholder:font-normal placeholder:text-[#8a958f]"
                />
              </div>

              {/* 설명 입력 */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-[#142522]">
                    {t("proBidding.descLabel")}{" "}
                    <span className="text-[13px] font-normal text-[#56665f]">
                      {t("proBidding.descOptional")}
                    </span>
                  </label>
                  <button
                    onClick={() => setShowTemplatePanel(!showTemplatePanel)}
                    aria-expanded={showTemplatePanel}
                    className="ds-btn ds-btn--ghost ds-btn--sm -mr-2"
                  >
                    {t("proBidding.loadTemplate")}
                  </button>
                </div>

                {/* ── [확장 1단계] 템플릿 패널 ── */}
                {showTemplatePanel && (
                  <div className="mb-2 space-y-2 rounded-[14px] bg-[#f7f8f2] p-2">
                    {templates.length === 0 ? (
                      <p className="py-3 text-center text-sm text-[#56665f]">
                        {t("proBidding.noTemplates")}
                      </p>
                    ) : (
                      templates.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="flex items-center gap-1 rounded-[12px] border border-[#dde3da] bg-white pl-3"
                        >
                          <button
                            onClick={() => {
                              // 템스트만 삽입 (금액 절대 미변경)
                              setQuoteDescription(tpl.content);
                              // ── [확장] 첨부 이미지 동기화 ──
                              const tplImgs = tpl.attachments || [];
                              setPreloadedImageUrls(tplImgs);
                              setQuoteImages([]); // File 객체 초기화
                              setImagePreviews(tplImgs); // URL을 미리보기로 설정
                              if (fileInputRef.current)
                                fileInputRef.current.value = "";
                              setShowTemplatePanel(false);
                            }}
                            className="min-h-[44px] flex-1 truncate text-left text-[15px] font-medium text-[#142522] transition hover:text-[#176b57]"
                            title={tpl.content}
                          >
                            {tpl.title}{" "}
                            {tpl.attachments && tpl.attachments.length > 0 && (
                              <span className="ml-1 inline-flex items-center gap-0.5 align-middle text-[13px] font-semibold text-[#176b57]">
                                <span
                                  aria-hidden="true"
                                  className="material-symbols-outlined text-[16px]"
                                >
                                  image
                                </span>
                                {tpl.attachments.length}
                              </span>
                            )}
                          </button>
                          <button
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  t("proBidding.deleteTplConfirm", {
                                    title: tpl.title,
                                  }),
                                )
                              )
                                return;
                              await supabase
                                .from("pro_quote_templates")
                                .delete()
                                .eq("id", tpl.id);
                              setTemplates((prev) =>
                                prev.filter((t) => t.id !== tpl.id),
                              );
                            }}
                            aria-label={`Delete ${tpl.title}`}
                            className="ds-icon-btn flex-shrink-0 !text-[#b42318]"
                          >
                            <CloseIcon className="h-[18px] w-[18px]" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                <textarea
                  value={quoteDescription}
                  onChange={(e) => setQuoteDescription(e.target.value)}
                  rows={3}
                  placeholder={t("proBidding.messagePlaceholder")}
                  className="ds-input !min-h-[120px] resize-none placeholder:text-[#8a958f]"
                />

                {/* ── [확장 1단계] 현재 내용 템플릿으로 저장 ── */}
                {quoteDescription.trim().length >= 10 &&
                  (!showSaveTpl ? (
                    <button
                      onClick={() => setShowSaveTpl(true)}
                      className="ds-btn ds-btn--secondary ds-btn--sm ds-btn--block mt-2"
                    >
                      {t("proBidding.saveTplBtn")}
                    </button>
                  ) : (
                    <div className="mt-2 flex gap-2 items-center">
                      <input
                        value={newTplTitle}
                        onChange={(e) => setNewTplTitle(e.target.value)}
                        placeholder={t("proBidding.tplTitlePlaceholder")}
                        className="ds-input min-w-0 flex-1 !min-h-[44px] !py-2 placeholder:text-[#8a958f]"
                      />
                      <button
                        disabled={savingTemplate}
                        onClick={async () => {
                          if (
                            !newTplTitle.trim() ||
                            !currentProId ||
                            savingTemplate
                          )
                            return;
                          // ── [정책] 고수당 최대 5개 템플릿 제한 ──
                          if (templates.length >= 5) {
                            showToast(t("proBidding.tplLimit"), "error");
                            return;
                          }
                          setSavingTemplate(true);
                          try {
                            // ── [버그 수정] 로컬 File 객체를 Storage에 선행 업로드 ──
                            let uploadedNewUrls: string[] = [];
                            if (quoteImages.length > 0) {
                              const uploads = quoteImages.map(async (file) => {
                                const tempId = crypto.randomUUID();
                                const fileExt = file.name.split(".").pop();
                                const filePath = `templates/${currentProId}/${tempId}.${fileExt}`;
                                const { error: upErr } = await supabase.storage
                                  .from("quote_images")
                                  .upload(filePath, file, { upsert: true });
                                if (upErr) throw upErr;
                                const { data: pub } = supabase.storage
                                  .from("quote_images")
                                  .getPublicUrl(filePath);
                                return pub.publicUrl;
                              });
                              uploadedNewUrls = await Promise.all(uploads);
                            }
                            // 기업로드 URL + 새로 업로드된 URL 합산
                            const allUrls = [
                              ...preloadedImageUrls,
                              ...uploadedNewUrls,
                            ];

                            const { data: newTpl, error } = await supabase
                              .from("pro_quote_templates")
                              .insert({
                                pro_id: currentProId,
                                title: newTplTitle.trim(),
                                content: quoteDescription.trim(),
                                attachments:
                                  allUrls.length > 0 ? allUrls : null,
                              })
                              .select("id, title, content, attachments")
                              .single();
                            if (!error && newTpl) {
                              setTemplates((prev) => [newTpl, ...prev]);
                              // 업로드된 URL로 preloaded 상태 갱신 (다음 저장 시 중복 업로드 방지)
                              setPreloadedImageUrls(allUrls);
                              setImagePreviews(allUrls);
                              setQuoteImages([]);
                              setNewTplTitle("");
                              setShowSaveTpl(false);
                              showToast(t("proBidding.tplSaved"), "success");
                            } else {
                              showToast(
                                t("proBidding.tplSaveFailed") +
                                  (error?.message || ""),
                                "error",
                              );
                            }
                          } catch (e: any) {
                            showToast(
                              t("proBidding.imageUploadFailed") + e.message,
                              "error",
                            );
                          } finally {
                            setSavingTemplate(false);
                          }
                        }}
                        className="ds-btn ds-btn--primary ds-btn--sm flex-shrink-0"
                      >
                        {savingTemplate
                          ? t("proBidding.savingTpl")
                          : t("proBidding.saveTpl")}
                      </button>
                      <button
                        onClick={() => {
                          setShowSaveTpl(false);
                          setNewTplTitle("");
                        }}
                        className="ds-btn ds-btn--ghost ds-btn--sm flex-shrink-0 !px-2 !text-[#56665f]"
                      >
                        {t("proBidding.cancelTpl")}
                      </button>
                    </div>
                  ))}
              </div>

              {/* 사진 첨부 */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#142522]">
                  {t("proBidding.attachPhotos")}{" "}
                  <span className="text-[13px] font-normal text-[#56665f]">
                    {t("proBidding.attachPhotosHint", {
                      count: imagePreviews.length,
                      max: MAX_IMAGES,
                    })}
                  </span>
                </label>

                <div className="flex flex-wrap gap-3 pt-1">
                  {imagePreviews.map((preview, idx) => (
                    <div key={idx} className="relative inline-block">
                      <img
                        src={preview}
                        alt={`${t("proBidding.imagePreviewAlt")}${idx + 1}`}
                        className="w-24 h-24 object-cover rounded-[12px] border border-[#dde3da]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        aria-label={t("common.removePhoto")}
                        className="absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#142522] text-white shadow-md">
                          <CloseIcon className="h-4 w-4" />
                        </span>
                      </button>
                    </div>
                  ))}

                  {imagePreviews.length < MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-24 w-24 flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#c7d4cc] bg-white text-[#56665f] transition hover:border-[#176b57] hover:text-[#176b57]"
                    >
                      <svg
                        className="w-6 h-6 mb-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      <span className="text-[13px] font-medium">
                        {t("proBidding.addPhoto")}
                      </span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. 플로팅 견적 발송 버튼 */}
      <div className="fixed inset-x-0 bottom-[calc(var(--ds-tabbar-h)+env(safe-area-inset-bottom))] z-20 bg-gradient-to-t from-[#f7f8f2] via-[#f7f8f2] to-transparent px-4 pt-6 pb-3 lg:bottom-0 lg:pb-5">
        {isSent ? (
          isReviewed ? (
            <button
              disabled
              className="ds-btn ds-btn--block mx-auto max-w-md !min-h-[52px] cursor-not-allowed bg-[#c7d4cc] text-white !opacity-100"
            >
              {t("proBidding.dealDone")}
            </button>
          ) : (
            <button
              onClick={() => {
                if (chatRoomId) {
                  router.push(`/chat/${chatRoomId}`);
                } else {
                  showToast(t("proBidding.chatRoomError"), "error");
                }
              }}
              className="ds-btn ds-btn--primary ds-btn--block mx-auto max-w-md !min-h-[52px] shadow-lg"
            >
              {t("proBidding.goToChat")}
            </button>
          )
        ) : (
          <button
            onClick={() => {
              if (!canSubmit) return;
              setAgreeNoRefund(false);
              setShowConfirmModal(true);
            }}
            disabled={!canSubmit}
            className="ds-btn ds-btn--primary ds-btn--block mx-auto max-w-md !min-h-[52px] shadow-lg disabled:cursor-not-allowed disabled:bg-[#c7d4cc] disabled:shadow-none disabled:!opacity-100"
          >
            {isSubmitting
              ? t("proBidding.submitting")
              : isRequestClosed
                ? t("proBidding.closed")
                : isExpired
                  ? t("proBidding.timeExpired")
                  : request.quote_count >= maxQuotes
                    ? t("proBidding.fullSlots")
                    : !isPriceReady
                      ? t("proBidding.calculating")
                      : dailyLimitReached
                        ? t("quoteBilling.limitReachedBtn")
                        : !isQuoteValid
                          ? Number(quotePrice) <= 0
                            ? t("proBidding.enterPrice")
                            : t("proBidding.enterDesc")
                          : isFreeQuote
                            ? t("quoteBilling.sendFree")
                            : t("proBidding.sendQuoteBtn", {
                                cost: costToQuote.toLocaleString(),
                              })}
          </button>
        )}
      </div>

      {/* 5. 견적 발송 확인 커스텀 모달 (Slide-up) */}
      {showConfirmModal && (
        <div
          className="ds-sheet-backdrop !z-[200]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowConfirmModal(false);
              setAgreeNoRefund(false);
            }
          }}
        >
          {/* 모달 본체 (아래에서 올라오는 창, 3단 레이아웃) */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pro-quote-confirm-title"
            className="ds-sheet ds-sheet--flush sm:max-w-lg"
          >
            {/* ① 상단 헤더 (고정) */}
            <div className="ds-sheet-head !justify-center !pl-2">
              <h3
                id="pro-quote-confirm-title"
                className="ds-sheet-title text-center"
              >
                {t("proBidding.confirmTitle")}
              </h3>
            </div>

            {/* ② 중앙 내용부 (스크롤 가능) */}
            <div className="ds-sheet-body">
              {/* 견적 요약 */}
              <div className="mb-4 rounded-[14px] bg-[#f7f8f2] p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-[#56665f]">
                    {t("proBidding.serviceLabel")}
                  </span>
                  <span className="text-sm font-bold text-[#142522]">
                    {localizeServiceName(
                      request.service_type || request.categories?.name,
                      locale,
                    ) || t("proBidding.defaultService")}
                  </span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-[#56665f]">
                    {t("proBidding.quotePriceLabel")}
                  </span>
                  <span className="text-lg font-bold text-[#124c40]">
                    {Number(quotePrice).toLocaleString()}
                  </span>
                </div>
                {isFreeQuote ? (
                  <>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-[#56665f]">
                        {t("quoteBilling.feeLabel")}
                      </span>
                      <span className="ds-badge ds-badge--green">
                        {t("quoteBilling.feeFree")}
                      </span>
                    </div>
                    {quoteStatus && quoteStatus.dailyLimit > 0 && (
                      <div className="flex justify-between items-center pt-2 mt-2 border-t border-[#e6ebe5]">
                        <span className="text-sm text-[#56665f]">
                          {t("quoteBilling.todayLabel")}
                        </span>
                        <span className="text-sm font-bold text-[#142522]">
                          {t("quoteBilling.todayValue", {
                            sent: quoteStatus.sentToday + 1,
                            limit: quoteStatus.dailyLimit,
                          })}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-[#56665f]">
                        {t("proBidding.deductLabel")}
                      </span>
                      <span className="text-sm font-bold text-[#b42318]">
                        {t("quoteBilling.costCredits", {
                          cost: costToQuote.toLocaleString(),
                        })}
                      </span>
                    </div>
                    {/* ── [확장 2단계] 보유 코인 명시 ── */}
                    <div className="flex justify-between items-center pt-2 mt-2 border-t border-[#e6ebe5]">
                      <span className="text-sm text-[#56665f]">
                        {t("proBidding.balanceLabel")}
                      </span>
                      <span
                        className={`text-sm font-bold ${myBalance !== null && myBalance < costToQuote ? "text-[#b42318]" : "text-[#124c40]"}`}
                      >
                        {myBalance !== null
                          ? t("quoteBilling.costCredits", {
                              cost: myBalance.toLocaleString(),
                            })
                          : t("proBidding.checking")}
                        {myBalance !== null && myBalance < costToQuote && (
                          <span className="ds-badge ds-badge--danger ml-1">
                            {t("proBidding.insufficient")}
                          </span>
                        )}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {isFreeQuote ? (
                /* 무료 견적 안내 (차감·환불 없음) */
                <div className="rounded-[12px] bg-[#e8f3ed] p-3.5">
                  <p className="text-[13px] text-[#124c40] leading-relaxed break-keep">
                    {t("quoteBilling.confirmFreeNote")}
                  </p>
                </div>
              ) : (
                <>
                  {/* 환불 정책 안내 */}
                  <div className="mb-2 rounded-[12px] bg-[#fff6e0] p-3.5">
                    <p className="text-[13px] text-[#5c4300] leading-relaxed break-keep">
                      <span
                        dangerouslySetInnerHTML={{
                          __html: t.raw("proBidding.noRefundPolicy") as string,
                        }}
                      />
                    </p>
                  </div>
                  {/* 보너스 환급 안내 */}
                  <div className="mb-4 rounded-[12px] bg-[#e8f3ed] p-3.5">
                    <p className="text-[13px] text-[#124c40] leading-relaxed break-keep">
                      <span
                        dangerouslySetInnerHTML={{
                          __html: t.raw(
                            "proBidding.bonusRefundPolicy",
                          ) as string,
                        }}
                      />
                    </p>
                  </div>

                  {/* 필수 동의 체크박스 */}
                  <label className="flex min-h-[48px] cursor-pointer select-none items-start gap-3 rounded-[12px] border border-[#dde3da] bg-white px-3 py-3">
                    <input
                      type="checkbox"
                      checked={agreeNoRefund}
                      onChange={(e) => setAgreeNoRefund(e.target.checked)}
                      className="mt-0.5 h-5 w-5 flex-shrink-0 rounded border-[#c7d4cc] accent-[#176b57]"
                    />
                    <span className="text-sm font-medium leading-relaxed text-[#2f3f3a] break-keep">
                      {t("proBidding.agreeLabel")}
                    </span>
                  </label>
                </>
              )}
            </div>

            {/* ③ 하단 버튼부 (고정, 스크롤 무관) */}
            <div className="ds-sheet-foot">
              <div className="flex w-full gap-2">
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    setAgreeNoRefund(false);
                  }}
                  className="ds-btn ds-btn--secondary flex-1"
                >
                  {t("proBidding.cancelBtn")}
                </button>
                <button
                  onClick={handleSendQuote}
                  disabled={(!isFreeQuote && !agreeNoRefund) || isSubmitting}
                  className="ds-btn ds-btn--primary flex-[2] disabled:cursor-not-allowed disabled:bg-[#c7d4cc] disabled:!opacity-100"
                >
                  {isSubmitting
                    ? t("proBidding.submitting")
                    : isFreeQuote
                      ? t("quoteBilling.confirmSend")
                      : t("proBidding.sendBtn", {
                          cost: costToQuote.toLocaleString(),
                        })}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 모달 애니메이션 키프레임 */}
      <style jsx>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>

      {/* ── [확장 2단계] 인앱 충전 모달 (화면 이탈 제로) ── */}
      {/* 결제 오픈(payment_enabled=1) 전에는 충전 창을 렌더링하지 않음 */}
      {showChargeModal && quoteStatus?.paymentEnabled && (
        <div
          className="ds-sheet-backdrop !z-[300]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowChargeModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pro-charge-title"
            className="ds-sheet sm:max-w-lg"
          >
            <div className="text-center mb-4">
              <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f3ed] text-[#176b57]">
                <AppIcon name="wallet" size={28} />
              </span>
              <h3
                id="pro-charge-title"
                className="text-lg font-bold text-[#142522]"
              >
                {t("proBidding.chargeTitle")}
              </h3>
              <p className="text-sm text-[#56665f] mt-1">
                <span
                  dangerouslySetInnerHTML={{
                    __html: t("proBidding.chargeDesc").replace(
                      "{cost}",
                      String(costToQuote),
                    ),
                  }}
                />
              </p>
              <p className="text-sm text-[#56665f]">
                {t("proBidding.chargeBalance")}
                <strong
                  className={`${(myBalance || 0) < costToQuote ? "text-[#b42318]" : "text-[#124c40]"}`}
                >
                  {(myBalance || 0).toLocaleString()}
                  {t("proBidding.chargeUnit")}
                </strong>
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              {[10000, 30000, 50000].map((amount, i) => (
                <button
                  key={amount}
                  onClick={async () => {
                    if (!currentProId) return;
                    showToast(t("proBidding.chargeVirtual"), "info");
                    const { data: newBalance, error } = await supabase.rpc(
                      "charge_pro_cash",
                      {
                        p_pro_id: currentProId,
                        p_amount: amount,
                      },
                    );
                    if (error) {
                      showToast(
                        t("proBidding.chargeError") + error.message,
                        "error",
                      );
                      return;
                    }
                    showToast(
                      `${amount.toLocaleString()}${t("proBidding.chargeSuccess")}`,
                      "success",
                    );
                    setMyBalance(newBalance);
                    setShowChargeModal(false);
                    window.dispatchEvent(new Event("wallet-updated"));
                  }}
                  className={`ds-btn ds-btn--block ${
                    i === 2 ? "ds-btn--primary" : "ds-btn--secondary"
                  }`}
                >
                  {amount.toLocaleString()}
                  {t("proBidding.chargeUnit")}{" "}
                  {i === 2 && (
                    <span className="ds-badge ds-badge--lime ml-1">BEST</span>
                  )}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowChargeModal(false)}
              className="ds-btn ds-btn--ghost ds-btn--block mt-2 !text-[#56665f]"
            >
              {t("proBidding.chargeLater")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
