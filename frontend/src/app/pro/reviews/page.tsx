"use client";
export const runtime = "edge";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PRO_PUBLIC_COLUMNS } from "@/lib/proPrivate";
import { useRouter } from "next/navigation";
import QuoteDetailModal from "@/components/customer/QuoteDetailModal";
import { useTranslations } from "next-intl";
import { StarIcon } from "@/components/common/UiIcons";

function ProReviewCard({
  review,
  customerProfile,
  onClickViewQuote,
  t,
}: {
  review: any;
  customerProfile?: { name: string; avatar: string | null };
  onClickViewQuote: (review: any) => void;
  t: any;
}) {
  const [expanded, setExpanded] = useState(false);
  const comment = review.comment || t("proReviews.noComment");

  return (
    <div className="ds-card p-5 space-y-3">
      <div className="flex justify-between items-center w-full">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
            {customerProfile?.avatar ? (
              <img
                src={customerProfile.avatar}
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
            {customerProfile?.name || t("proReviews.unknownCustomer")}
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
          {expanded ? t("proReviews.collapse") : t("proReviews.expand")}
        </button>
      )}

      {review.request && review.quote && (
        <div className="mt-2 pt-3 border-t border-[#eef1ec] flex w-full sm:justify-end">
          <button
            onClick={() => onClickViewQuote(review)}
            className="ds-btn ds-btn--secondary ds-btn--sm w-full sm:w-auto"
          >
            {t("proReviews.viewQuote")}
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProReviewsPage() {
  const t = useTranslations();
  const router = useRouter();
  const [reviews, setReviews] = useState<any[]>([]);
  const [customerProfiles, setCustomerProfiles] = useState<
    Record<string, { name: string; avatar: string | null }>
  >({});
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quoteDetailModal, setQuoteDetailModal] = useState<{
    quote: any;
    requestId: string;
    request?: any;
  } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      if (authError || !authData?.user) {
        router.replace("/");
        return;
      }

      const proId = authData.user.id;

      // 1. 프로필 평점 정보
      const { data: profile } = await supabase
        .from("pro_profiles")
        .select("average_rating, review_count")
        .eq("pro_id", proId)
        .single();

      if (profile) {
        setAvgRating(Number(profile.average_rating) || 0);
        setReviewCount(profile.review_count || 0);
      }

      // 2. 리뷰 목록 순수 Fetch (안전한 방식)
      const { data: rawReviews, error: reviewError } = await supabase
        .from("reviews")
        .select(
          "review_id, rating, comment, created_at, customer_id, room_id, pro_id",
        )
        .eq("pro_id", proId)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      if (!reviewError && rawReviews) {
        const customerIds = Array.from(
          new Set(rawReviews.map((r: any) => r.customer_id).filter(Boolean)),
        );
        if (customerIds.length > 0) {
          const { data: customerData } = await supabase
            .from("user_cards")
            .select("user_id, name, nickname, avatar_url")
            .in("user_id", customerIds);

          if (customerData) {
            const cMap: Record<
              string,
              { name: string; avatar: string | null }
            > = {};
            customerData.forEach((c) => {
              cMap[c.user_id] = {
                name:
                  c.nickname && c.nickname.trim() !== ""
                    ? c.nickname
                    : c.name || t("proReviews.unknownCustomer"),
                avatar: c.avatar_url || null,
              };
            });
            setCustomerProfiles(cMap);
          }
        }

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
          console.warn(t("proReviews.fetchWarning"), e);
        }

        setReviews(enrichedReviews);
      } else {
        setReviews([]);
      }
      setLoading(false);
    };
    fetchData();
  }, [router]);

  if (loading)
    return (
      <div
        role="status"
        className="flex min-h-[60vh] items-center justify-center text-[15px] text-[#56665f]"
      >
        {t("proReviews.loading")}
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
          {t("proReviews.title")}
        </h1>
      </div>

      {/* 평점 대시보드 */}
      <div className="ds-card p-6 flex flex-col items-center space-y-2">
        <span className="text-sm font-semibold text-[#56665f]">
          {t("proReviews.avgRating")}
        </span>
        <div className="flex items-center gap-2">
          <div
            className="flex gap-0.5"
            aria-label={`${avgRating.toFixed(1)} / 5`}
          >
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon
                key={s}
                className={`h-7 w-7 ${s <= Math.round(avgRating) ? "text-[#f5a524]" : "text-[#d5dbd4]"}`}
              />
            ))}
          </div>
          <span className="text-[32px] font-extrabold leading-none text-[#142522]">
            {avgRating.toFixed(1)}
          </span>
        </div>
        <span className="text-[15px] text-[#56665f]">
          <strong className="text-[#176b57]">{reviewCount}</strong>{" "}
          {t("proReviews.totalReviews")}
        </span>
      </div>

      {/* 리뷰 목록 */}
      {reviews.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-[#dde3da] bg-white px-6 py-14 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1ec] text-[#8a958f]">
            <StarIcon className="h-8 w-8" />
          </div>
          <p className="text-base font-semibold text-[#142522]">
            {t("proReviews.noReviews")}
          </p>
          <p className="text-sm text-[#56665f] mt-1">
            {t("proReviews.noReviewsSub")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="px-1 text-[15px] font-bold text-[#142522]">
            {t("proReviews.reviewList")}
          </h2>
          {reviews.map((review: any) => (
            <ProReviewCard
              key={review.review_id}
              review={review}
              customerProfile={customerProfiles[review.customer_id]} // 추가된 줄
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
            // 고수는 리뷰 모달에서 채팅으로 가는 액션이 덜 중요하지만,
            // room_id가 있으므로 원하면 채팅방 이동 가능
          }}
        />
      )}
    </div>
  );
}
