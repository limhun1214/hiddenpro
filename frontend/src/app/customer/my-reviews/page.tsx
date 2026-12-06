"use client";
export const runtime = "edge";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PRO_PUBLIC_COLUMNS } from "@/lib/proPrivate";
import { useRouter } from "next/navigation";
import QuoteDetailModal from "@/components/customer/QuoteDetailModal";
import { useTranslations } from "next-intl";
import { StarIcon } from "@/components/common/UiIcons";

function ReviewCard({
  review,
  proName,
  proAvatar,
  onClickViewQuote,
  t,
}: {
  review: any;
  proName: string;
  proAvatar: string | null;
  onClickViewQuote: (review: any) => void;
  t: any;
}) {
  const [expanded, setExpanded] = useState(false);
  const comment = review.comment || t("myReviews.noComment");

  return (
    <div className="ds-card p-5 space-y-3">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
            {proAvatar ? (
              <img
                src={proAvatar}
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
          <span className="text-base font-bold text-[#142522]">
            {proName}
            {t("myReviews.reviewFor")}
          </span>
        </div>
        <span className="text-[13px] text-[#56665f]">
          {new Date(review.created_at).toLocaleDateString()}
        </span>
      </div>
      <div
        className="flex items-center gap-0.5"
        aria-label={`${review.rating} / 5`}
      >
        {[1, 2, 3, 4, 5].map((s) => (
          <StarIcon
            key={s}
            className={`h-5 w-5 ${s <= review.rating ? "text-[#f5a524]" : "text-[#d5dbd4]"}`}
          />
        ))}
        <span className="text-sm font-bold text-[#142522] ml-1">
          {Number(review.rating).toFixed(1)}
        </span>
      </div>
      <div
        onClick={() => setExpanded(!expanded)}
        className={`text-[15px] leading-relaxed text-[#2f3f3a] bg-[#f7f8f2] p-3 rounded-[12px] cursor-pointer transition-all ${!expanded ? "line-clamp-2" : ""}`}
        style={
          !expanded
            ? {
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }
            : {}
        }
      >
        {comment}
      </div>
      {comment.length > 50 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="-my-2 inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[#176b57]"
        >
          {expanded ? t("myReviews.collapse") : t("myReviews.expand")}
        </button>
      )}

      {review.request && review.quote && (
        <div className="mt-2 pt-3 border-t border-[#eef1ec] flex w-full sm:justify-end">
          <button
            onClick={() => onClickViewQuote(review)}
            className="ds-btn ds-btn--secondary ds-btn--sm w-full sm:w-auto"
          >
            {t("myReviews.viewQuote")}
          </button>
        </div>
      )}
    </div>
  );
}

export default function CustomerMyReviewsPage() {
  const t = useTranslations();
  const router = useRouter();
  const [reviews, setReviews] = useState<any[]>([]);
  const [proNames, setProNames] = useState<Record<string, string>>({});
  const [proAvatars, setProAvatars] = useState<Record<string, string | null>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [quoteDetailModal, setQuoteDetailModal] = useState<{
    quote: any;
    requestId: string;
    request?: any;
  } | null>(null);

  useEffect(() => {
    const fetchReviews = async () => {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (authError || !authData?.user) {
        router.replace("/");
        return;
      }

      // 1단계: 리뷰 데이터 순수 Fetch (안전한 방식)
      const { data: rawReviews, error: reviewError } = await supabase
        .from("reviews")
        .select(
          "review_id, rating, comment, created_at, pro_id, room_id, customer_id",
        )
        .eq("customer_id", authData.user.id)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      if (!reviewError && rawReviews) {
        let enrichedReviews = rawReviews;

        try {
          const roomIds = rawReviews.map((r) => r.room_id).filter(Boolean);
          if (roomIds.length > 0) {
            const { data: chatRooms } = await supabase
              .from("chat_rooms")
              .select("room_id, request_id")
              .in("room_id", roomIds);

            if (chatRooms && chatRooms.length > 0) {
              const requestIds = chatRooms
                .map((r) => r.request_id)
                .filter(Boolean);
              if (requestIds.length > 0) {
                const { data: requestsData } = await supabase
                  .from("match_requests")
                  .select(
                    `
                                        *,
                                        match_quotes (
                                            *,
                                            pro_profiles (
                                                ${PRO_PUBLIC_COLUMNS},
                                                users:user_cards (name, nickname, avatar_url)
                                            )
                                        )
                                    `,
                  )
                  .in("request_id", requestIds);

                if (requestsData) {
                  enrichedReviews = rawReviews.map((review) => {
                    const room = chatRooms.find(
                      (r) => r.room_id === review.room_id,
                    );
                    if (!room) return review;

                    const request = requestsData.find(
                      (req) => req.request_id === room.request_id,
                    );
                    if (!request) return review;

                    let quote = null;
                    if (request.match_quotes) {
                      const quotes = Array.isArray(request.match_quotes)
                        ? request.match_quotes
                        : [request.match_quotes];
                      quote = quotes.find(
                        (q: any) => q.pro_id === review.pro_id,
                      );
                    }

                    return { ...review, request, quote };
                  });
                }
              }
            }
          }
        } catch (e) {
          console.warn(t("myReviews.fetchWarning"), e);
        }

        setReviews(enrichedReviews);

        // 2단계: 고수 이름 별도 조회
        const proIds = Array.from(
          new Set(rawReviews.map((r: any) => r.pro_id)),
        );
        const nameMap: Record<string, string> = {};
        const avatarMap: Record<string, string | null> = {};
        // 다른 사람 이름은 user_cards(안전한 칸만)에서 한 번에 읽는다 (고수마다 한 번씩 부르던 N+1 제거)
        const { data: proCards } = await supabase
          .from("user_cards")
          .select("user_id, name, nickname, avatar_url")
          .in("user_id", proIds);
        for (const pid of proIds) {
          const userData = (proCards || []).find((u: any) => u.user_id === pid);
          nameMap[pid] =
            userData?.nickname || userData?.name || t("myReviews.unknownPro");
          avatarMap[pid] = userData?.avatar_url || null;
        }
        setProNames(nameMap);
        setProAvatars(avatarMap);
      } else {
        setReviews([]);
      }
      setLoading(false);
    };
    fetchReviews();
  }, [router]);

  if (loading)
    return (
      <div
        role="status"
        className="flex min-h-[60vh] items-center justify-center text-[15px] text-[#56665f]"
      >
        {t("myReviews.loading")}
      </div>
    );

  return (
    <div className="min-h-full bg-[#f7f8f2] px-4 pt-3 pb-24 space-y-4 max-w-3xl mx-auto w-full sm:px-8">
      <div className="flex items-center gap-1">
        <button
          onClick={() => router.back()}
          aria-label={t("common.back")}
          className="ds-icon-btn -ml-2 !text-[#142522]"
        >
          <svg
            aria-hidden="true"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#142522]">
          {t("myReviews.title")}
        </h1>
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-[#dde3da] bg-white px-6 py-14 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1ec] text-[#8a958f]">
            <StarIcon className="h-8 w-8" />
          </div>
          <p className="text-base font-semibold text-[#142522]">
            {t("myReviews.noReviews")}
          </p>
          <p className="text-sm text-[#56665f] mt-1">
            {t("myReviews.noReviewsSub")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review: any) => (
            <ReviewCard
              key={review.review_id}
              review={review}
              proName={proNames[review.pro_id] || t("myReviews.unknownPro")}
              proAvatar={proAvatars[review.pro_id] || null} // 추가된 줄
              onClickViewQuote={(r) => {
                setQuoteDetailModal({
                  quote: r.quote,
                  requestId: r.request?.request_id || "",
                  request: r.request,
                });
              }}
              t={t}
            />
          ))}
        </div>
      )}

      {/* 견적 상세 모달 */}
      {quoteDetailModal && (
        <QuoteDetailModal
          quote={quoteDetailModal.quote}
          requestId={quoteDetailModal.requestId}
          request={quoteDetailModal.request}
          isReadOnly={true}
          onClose={() => setQuoteDetailModal(null)}
          onStartChat={() => {
            setQuoteDetailModal(null);
            // 이미 리뷰 페이지이므로, 해당 채팅방으로 이동 로직 (선택적)
            // 방 ID(room_id)가 리뷰 객체에 있으므로 라우팅 가능
            // 필요한 경우 이 모달의 콜백을 활용하여 라우팅 추가 가능
          }}
        />
      )}
    </div>
  );
}
