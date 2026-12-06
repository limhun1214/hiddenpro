"use client";

import React from "react";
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
import { CloseIcon, StarIcon } from "@/components/common/UiIcons";
import {
  DYNAMIC_ANSWER_LABELS,
  DYNAMIC_ANSWER_ORDERED_KEYS,
} from "@/constants/dynamicAnswerLabels";

interface QuoteDetailModalProps {
  quote: {
    quote_id: string;
    pro_id: string;
    price?: number | null;
    description?: string | null;
    image_url?: string | null;
    created_at: string;
    pro_profiles?: {
      pro_id: string;
      average_rating?: number;
      review_count?: number;
      is_phone_verified?: boolean;
      facebook_url?: string;
    };
  };
  onClose: () => void;
  onStartChat: (quote: any) => void;
  requestId: string;
  request?: any;
  isReadOnly?: boolean;
  proName?: string;
}

export default function QuoteDetailModal({
  quote,
  onClose,
  onStartChat,
  requestId,
  request,
  isReadOnly,
  proName,
}: QuoteDetailModalProps) {
  const t = useTranslations();
  const locale = useLocale();
  const proProfile = Array.isArray(quote.pro_profiles)
    ? quote.pro_profiles[0]
    : quote.pro_profiles;
  const userInfo = proProfile?.users
    ? Array.isArray(proProfile.users)
      ? proProfile.users[0]
      : proProfile.users
    : null;
  const displayProName =
    proName ||
    (userInfo?.nickname && userInfo.nickname.trim() !== ""
      ? userInfo.nickname
      : userInfo?.name || "Pro");
  const avatarUrl = userInfo?.avatar_url || null;
  const avgRating = proProfile?.average_rating || 0;
  const reviewCount = proProfile?.review_count || 0;

  return (
    <div className="ds-sheet-backdrop" onClick={onClose}>
      <div className="contents">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-detail-title"
          className="ds-sheet ds-sheet--flush relative sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 헤더 */}
          <div className="ds-sheet-head">
            <h2 id="quote-detail-title" className="ds-sheet-title">
              {t("quoteModal.title")}
            </h2>
            <button
              onClick={onClose}
              aria-label={t("common.close")}
              className="ds-icon-btn"
            >
              <CloseIcon />
            </button>
          </div>

          {/* 스크롤 가능 본문 */}
          <div className="ds-sheet-body space-y-4 !pb-[calc(20px+env(safe-area-inset-bottom))]">
            {/* A. 고수 정보 + 트러스트 배지 */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#e8f3ed] rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[#dde3da]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={t("common.profileImage")}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    className="w-5 h-5 text-[#21846b]"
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
              <div>
                <div className="flex items-center flex-wrap gap-1.5">
                  <span className="text-[17px] font-bold text-[#142522]">
                    {displayProName}
                  </span>
                  {proProfile?.is_phone_verified && (
                    <span className="ds-badge ds-badge--green">
                      {t("quoteModal.phoneVerified")}
                    </span>
                  )}
                  {proProfile?.facebook_url && (
                    <span className="ds-badge">
                      {t("quoteModal.facebookLinked")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <span className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#142522]">
                    <StarIcon className="h-4 w-4 text-[#f5a524]" />
                    {Number(avgRating).toFixed(1)}
                  </span>
                  <span className="text-[13px] text-[#56665f]">
                    ({reviewCount}
                    {t("quoteModal.reviewCount")})
                  </span>
                </div>
              </div>
            </div>

            {/* 한 줄 소개 */}
            {proProfile?.intro && (
              <p className="rounded-[12px] bg-[#f7f8f2] p-3 text-[15px] leading-relaxed text-[#2f3f3a]">
                &ldquo;{proProfile.intro}&rdquo;
              </p>
            )}

            {/* B. 제안 금액 (가장 눈에 띄게) */}
            <div className="rounded-[16px] bg-[#e8f3ed] px-5 py-4 text-center">
              <span className="mb-1 block text-[13px] font-semibold text-[#124c40]">
                {t("quoteModal.proposedPrice")}
              </span>
              {quote.price ? (
                <span className="text-[32px] font-extrabold tracking-[-0.02em] text-[#142522]">
                  {Number(quote.price).toLocaleString()}
                </span>
              ) : (
                <span className="text-lg font-bold text-[#56665f]">
                  {t("quoteModal.noPrice")}
                </span>
              )}
            </div>

            {/* C. 상세 설명 */}
            <div className="rounded-[14px] bg-[#f7f8f2] p-4">
              <h3 className="mb-2 text-sm font-bold text-[#142522]">
                {t("quoteModal.descriptionTitle")}
              </h3>
              {quote.description ? (
                <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#2f3f3a]">
                  {quote.description}
                </p>
              ) : (
                <p className="text-[15px] text-[#56665f]">
                  {t("quoteModal.noDescription")}
                </p>
              )}
            </div>

            {/* D. 첨부 사진 */}
            {(() => {
              let imageList: string[] = [];
              if (quote.image_url) {
                if (quote.image_url.startsWith("[")) {
                  try {
                    const parsed = JSON.parse(quote.image_url);
                    if (Array.isArray(parsed)) {
                      imageList = parsed;
                    }
                  } catch (e) {
                    imageList = [quote.image_url];
                  }
                } else {
                  imageList = [quote.image_url];
                }
              }

              imageList = imageList.filter(isSafeHttpsUrl);
              if (imageList.length === 0) return null;

              return (
                <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                  <h3 className="mb-2 text-sm font-bold text-[#142522]">
                    {t("quoteModal.photosTitle")} ({imageList.length})
                  </h3>
                  <div className="flex flex-col gap-3">
                    {imageList.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block cursor-pointer hover:opacity-90 transition-opacity"
                      >
                        <img
                          src={url}
                          alt={`${t("quoteModal.quoteImageAlt")}${idx + 1}`}
                          className="w-full rounded-[12px] object-contain border border-[#dde3da] max-h-80 bg-white"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* E. 요청 내용 (고객 원본 데이터) */}
            {request && request.dynamic_answers && (
              <div className="rounded-[14px] bg-[#f7f8f2] p-4">
                <h3 className="mb-3 text-sm font-bold text-[#142522]">
                  {t("quoteModal.requestTitle")}
                </h3>
                <ul className="space-y-3">
                  {(() => {
                    const dynamicAnswers = { ...request.dynamic_answers };
                    delete dynamicAnswers.details_mode;
                    delete dynamicAnswers.depth1;
                    delete dynamicAnswers.depth2;

                    if (
                      dynamicAnswers.region_reg &&
                      dynamicAnswers.region_city
                    ) {
                      dynamicAnswers.merged_region = `${dynamicAnswers.region_reg}, ${dynamicAnswers.region_city}`;
                      delete dynamicAnswers.region_reg;
                      delete dynamicAnswers.region_city;
                    }

                    const answerEntries = Object.entries(dynamicAnswers).filter(
                      ([k, v]) => {
                        if (v === null || v === undefined || v === "")
                          return false;
                        if (
                          [
                            "details_mode",
                            "depth1",
                            "depth2",
                            "_history",
                          ].includes(k)
                        )
                          return false;
                        return true;
                      },
                    );

                    answerEntries.sort((a, b) => {
                      const indexA = DYNAMIC_ANSWER_ORDERED_KEYS.indexOf(a[0]);
                      const indexB = DYNAMIC_ANSWER_ORDERED_KEYS.indexOf(b[0]);
                      if (indexA === -1 && indexB === -1) return 0;
                      if (indexA === -1) return 1;
                      if (indexB === -1) return -1;
                      return indexA - indexB;
                    });

                    const labelMap = DYNAMIC_ANSWER_LABELS;

                    if (answerEntries.length === 0) {
                      return (
                        <p className="text-[15px] text-[#56665f]">
                          {t("quoteModal.noRequestDetails")}
                        </p>
                      );
                    }

                    return answerEntries.map(([key, value]) => {
                      const label = labelMap[key] || key;
                      return (
                        <li key={key} className="flex flex-col">
                          <span className="mb-1 text-[13px] font-semibold text-[#56665f]">
                            {label}
                          </span>
                          <div className="whitespace-pre-wrap rounded-[10px] border border-[#dde3da] bg-white p-3 text-[15px] font-medium leading-relaxed text-[#142522]">
                            {(() => {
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
                                            className="w-20 h-20 object-cover border border-[#dde3da]"
                                            alt={`${t("quoteModal.imageAlt")}${i + 1}`}
                                          />
                                          {img.description && (
                                            <span className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-1 truncate text-center transition-all group-hover:bg-black/80">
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
                                if (v.reg && v.city)
                                  return formatRegionLabel(
                                    `${v.reg}, ${v.city}`,
                                    t("requestForm.allRegions"),
                                  );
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
                              if (key === "merged_region")
                                return formatRegionLabel(
                                  String(value),
                                  t("requestForm.allRegions"),
                                );
                              return localizeServiceName(String(value), locale);
                            })()}
                          </div>
                        </li>
                      );
                    });
                  })()}
                </ul>
              </div>
            )}

            {/* 견적 도착 시간 */}
            <p className="text-right text-[13px] text-[#56665f]">
              {t("quoteModal.arrivedAt")}
              {new Date(quote.created_at).toLocaleString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
