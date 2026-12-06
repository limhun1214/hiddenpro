"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PRO_PUBLIC_COLUMNS } from "@/lib/proPrivate";
import { useTranslations } from "next-intl";
import { formatRegionLabel } from "@/lib/regionLabel";
import { CloseIcon, StarIcon } from "@/components/common/UiIcons";

interface ProProfileDetailModalProps {
  proId: string;
  requestId: string;
  hideChat?: boolean;
  onClose: () => void;
  onStartChat: (quote: any) => void;
}

export default function ProProfileDetailModal({
  proId,
  requestId,
  hideChat,
  onClose,
  onStartChat,
}: ProProfileDetailModalProps) {
  const t = useTranslations();
  const [activeTab, setActiveTab] = useState<"INFO" | "REVIEWS">("INFO");
  const [proProfile, setProProfile] = useState<any>(null);
  const [proName, setProName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      // 고수 프로필 조회 (독립 쿼리 — FK 미설정 대비)
      const { data: profile } = await supabase
        .from("pro_profiles")
        .select(PRO_PUBLIC_COLUMNS)
        .eq("pro_id", proId)
        .single();

      // 고수 이름 독립 조회
      const { data: userData } = await supabase
        .from("user_cards")
        .select("name, nickname, avatar_url")
        .eq("user_id", proId)
        .single();

      if (profile) {
        setProProfile(profile);
      }
      setProName(
        profile?.nickname ||
          userData?.nickname ||
          userData?.name ||
          t("proProfileModal.defaultProName"),
      );
      setAvatarUrl(userData?.avatar_url || null);

      // 리뷰 조회 (독립 쿼리 — FK 없이도 동작)
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("review_id, rating, comment, created_at, customer_id")
        .eq("pro_id", proId)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      if (reviewsData && reviewsData.length > 0) {
        // 각 리뷰의 customer_id로 작성자 이름 일괄 조회
        const customerIds = reviewsData
          .map((r: any) => r.customer_id)
          .filter(Boolean);
        const { data: customerUsers } = await supabase
          .from("user_cards")
          .select("user_id, name, nickname")
          .in("user_id", customerIds);

        const nameMap: Record<string, string> = {};
        if (customerUsers) {
          customerUsers.forEach((u: any) => {
            nameMap[u.user_id] = u.nickname || u.name;
          });
        }

        const enrichedReviews = reviewsData.map((r: any) => ({
          ...r,
          reviewer_name:
            nameMap[r.customer_id] || t("proProfileModal.unknownCustomer"),
        }));
        setReviews(enrichedReviews);
      } else {
        setReviews([]);
      }

      setLoading(false);
    };
    fetchData();
  }, [proId]);

  if (loading) {
    return (
      <div className="ds-sheet-backdrop">
        <div
          role="status"
          className="ds-sheet text-center text-[15px] text-[#56665f] sm:max-w-md"
        >
          {t("proProfileModal.loading")}
        </div>
      </div>
    );
  }

  const avgRating = proProfile?.average_rating || 0;
  const reviewCount = proProfile?.review_count || 0;
  const services = Array.isArray(proProfile?.services)
    ? proProfile.services
    : [];

  return (
    <div className="ds-sheet-backdrop">
      {/* 모달 컨테이너 */}
      <div className="contents">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-profile-title"
          className="ds-sheet ds-sheet--flush relative sm:max-w-md"
        >
          {/* 헤더 */}
          <div className="ds-sheet-head">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="w-11 h-11 bg-[#eef1ec] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={t("proProfileModal.avatarAlt")}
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
              <h2 id="pro-profile-title" className="ds-sheet-title truncate">
                {proName}
                {t("proProfileModal.profileTitle")}
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label={t("common.close")}
              className="ds-icon-btn flex-shrink-0"
            >
              <CloseIcon />
            </button>
          </div>

          {/* 평균 별점 요약 */}
          <div className="flex flex-none items-center gap-1.5 border-b border-[#dde3da] px-5 py-3">
            <StarIcon className="h-5 w-5 text-[#f5a524]" />
            <span className="text-base font-bold text-[#142522]">
              {Number(avgRating).toFixed(1)}
            </span>
            <span className="text-sm text-[#56665f]">
              ({reviewCount}
              {t("proProfileModal.reviewCount")})
            </span>
          </div>

          {/* 2단 탭 */}
          <div className="ds-segment mx-5 mt-3 flex-none">
            <button
              onClick={() => setActiveTab("INFO")}
              aria-pressed={activeTab === "INFO"}
            >
              {t("proProfileModal.tabInfo")}
            </button>
            <button
              onClick={() => setActiveTab("REVIEWS")}
              aria-pressed={activeTab === "REVIEWS"}
            >
              {t("proProfileModal.tabReviews")}
            </button>
          </div>

          {/* 탭 본문 (스크롤 가능) */}
          <div
            className={`ds-sheet-body space-y-3 ${hideChat ? "!pb-[calc(20px+env(safe-area-inset-bottom))]" : ""}`}
          >
            {activeTab === "INFO" ? (
              <>
                {/* 인증 배지 */}
                <div className="flex flex-wrap gap-2">
                  {proProfile?.is_phone_verified && (
                    <span className="ds-badge ds-badge--green">
                      {t("proProfileModal.phoneVerified")}
                    </span>
                  )}
                  {proProfile?.facebook_url && (
                    <span className="ds-badge">
                      {t("proProfileModal.facebookLinked")}
                    </span>
                  )}
                  {!proProfile?.is_phone_verified &&
                    !proProfile?.facebook_url && (
                      <span className="text-[13px] text-[#56665f]">
                        {t("proProfileModal.noVerification")}
                      </span>
                    )}
                </div>

                {/* 한 줄 소개 */}
                <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                  <h3 className="mb-1.5 text-sm font-bold text-[#142522]">
                    {t("proProfileModal.introTitle")}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#2f3f3a]">
                    {proProfile?.intro || t("proProfileModal.noIntro")}
                  </p>
                </div>

                {/* 상세 소개 */}
                {proProfile?.detailed_intro && (
                  <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                    <h3 className="mb-1.5 text-sm font-bold text-[#142522]">
                      {t("proProfileModal.detailedIntroTitle")}
                    </h3>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#2f3f3a]">
                      {proProfile.detailed_intro}
                    </p>
                  </div>
                )}

                {/* 지역 */}
                {proProfile?.region && (
                  <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                    <h3 className="mb-1.5 text-sm font-bold text-[#142522]">
                      {t("proProfileModal.regionTitle")}
                    </h3>
                    <p className="text-[15px] font-medium text-[#2f3f3a]">
                      {formatRegionLabel(
                        proProfile.region,
                        t("requestForm.allRegions"),
                      )}
                    </p>
                  </div>
                )}

                {/* 서비스 목록 */}
                {services.length > 0 && (
                  <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                    <h3 className="mb-1.5 text-sm font-bold text-[#142522]">
                      {t("proProfileModal.servicesTitle")}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {services.map((s: string) => (
                        <span
                          key={s}
                          className="rounded-full border border-[#dde3da] bg-white px-3 py-1.5 text-[13px] font-medium text-[#2f3f3a]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* 리뷰 탭 */}
                {reviews.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 p-8 text-center text-[#56665f]">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#eef1ec] text-[#8a958f]">
                      <StarIcon className="h-7 w-7" />
                    </span>
                    <p className="text-[15px]">
                      {t("proProfileModal.noReviews")}
                    </p>
                  </div>
                ) : (
                  reviews.map((review: any) => (
                    <div
                      key={review.review_id}
                      className="space-y-2 rounded-[14px] bg-[#f7f8f2] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex items-center"
                            aria-label={`${review.rating} / 5`}
                          >
                            {[1, 2, 3, 4, 5].map((i) => (
                              <StarIcon
                                key={i}
                                className={`h-4 w-4 ${i <= review.rating ? "text-[#f5a524]" : "text-[#d5dbd4]"}`}
                              />
                            ))}
                          </span>
                          <span className="text-[13px] font-bold text-[#142522]">
                            {Number(review.rating).toFixed(1)}
                          </span>
                        </div>
                        <span className="text-[13px] text-[#56665f]">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-[15px] leading-relaxed text-[#2f3f3a]">
                        {review.comment}
                      </p>
                      <p className="text-[13px] text-[#56665f]">
                        {review.reviewer_name ||
                          t("proProfileModal.unknownCustomer")}
                      </p>
                    </div>
                  ))
                )}
              </>
            )}
          </div>

          {/* 하단 고정 버튼 영역 */}
          {!hideChat && (
            <div className="ds-sheet-foot">
              <button
                onClick={() =>
                  onStartChat({ pro_id: proId, request_id: requestId })
                }
                className="ds-btn ds-btn--primary ds-btn--block !min-h-[52px]"
              >
                {t("proProfileModal.chatBtn")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
