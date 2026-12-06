"use client";

import React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  formatResetTime,
  isDailyLimitReached,
  type QuoteSendStatus,
} from "@/lib/quoteBilling";

interface QuoteQuotaBannerProps {
  status: QuoteSendStatus;
  className?: string;
}

/**
 * 고수용 견적 발송 안내 카드
 * - 무료 모드: "지금은 무료" + 오늘 남은 견적 수 + 초기화 시각
 * - 유료 모드: 견적 1건 비용 + 오늘 남은 견적 수
 * - 한도 도달: 경고 카드
 */
export default function QuoteQuotaBanner({
  status,
  className = "",
}: QuoteQuotaBannerProps) {
  const t = useTranslations("quoteBilling");
  const locale = useLocale();
  const resetTime = formatResetTime(status.resetsAt, locale);
  const hasLimit = status.dailyLimit > 0;
  const remaining = status.remainingToday ?? 0;
  const usedRatio = hasLimit
    ? Math.min(1, status.sentToday / status.dailyLimit)
    : 0;

  if (isDailyLimitReached(status)) {
    return (
      <section
        className={`rounded-[16px] border border-[#f0d9a8] bg-[#fff8e8] p-4 ${className}`}
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          <svg
            aria-hidden="true"
            className="h-[22px] w-[22px] shrink-0 text-[#b4690e]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </svg>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-[#7a4a06]">
              {t("limitReachedTitle")}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#8a5a12] break-keep">
              {t("limitReachedDesc", {
                limit: status.dailyLimit,
                time: resetTime,
              })}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const title = status.freeMode
    ? t("freeTitle")
    : status.cost !== null
      ? `${t("feeLabel")} · ${t("costCredits", { cost: status.cost.toLocaleString() })}`
      : t("todayLabel");

  return (
    <section
      className={`rounded-[16px] border border-[#cfe3d7] bg-[#f1f8f3] p-4 ${className}`}
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {status.freeMode && (
          <span className="ds-badge mt-0.5 shrink-0 !bg-[#176b57] !text-white">
            {t("freeBadge")}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-[#123d33]">{title}</p>
          {status.freeMode && (
            <p className="mt-0.5 text-[13px] leading-relaxed text-[#4b5f56] break-keep">
              {hasLimit
                ? t("freeDesc", { limit: status.dailyLimit })
                : t("freeDescUnlimited")}
            </p>
          )}
        </div>
      </div>

      {hasLimit ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px]">
            <span className="font-bold text-[#2f4a40]">
              {t("todayRemaining", { remaining, limit: status.dailyLimit })}
            </span>
            {resetTime && (
              <span className="text-[#56665f]">
                {t("resetsAt", { time: resetTime })}
              </span>
            )}
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#d8e9df]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={status.dailyLimit}
            aria-valuenow={status.sentToday}
            aria-label={t("todayLabel")}
          >
            <div
              className="h-full rounded-full bg-[#176b57] transition-[width] duration-500"
              style={{ width: `${usedRatio * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="mt-2 text-[13px] font-semibold text-[#2f4a40]">
          {t("todayUnlimited")}
        </p>
      )}
    </section>
  );
}
