"use client";

import Link from "next/link";
import { useLocale } from "next-intl";

export default function NotFound() {
  const ko = useLocale() === "ko";
  return (
    <section className="flex min-h-[65vh] flex-col items-center justify-center bg-[#f7f8f2] px-6 py-16 text-center">
      <p className="mb-5 font-headline text-7xl font-extrabold tracking-tighter text-[#bed0ae]">
        404
      </p>
      <h1 className="text-[26px] font-bold tracking-[-0.01em] text-[#142522] sm:text-3xl">
        {ko ? "여기는 잠시 길을 벗어났네요." : "A little off the beaten path."}
      </h1>
      <p className="mt-3 max-w-sm text-[15px] leading-7 text-[#56665f]">
        {ko
          ? "페이지가 이동했거나 주소가 바뀌었어요. 홈에서 필요한 서비스를 찾아보세요."
          : "This page may have moved, or the link has changed. Let’s find the right place to start."}
      </p>
      <Link href="/" className="ds-btn ds-btn--dark mt-8 !min-h-[52px]">
        {ko ? "홈으로 돌아가기" : "Back to home"}
        <span aria-hidden="true">↗</span>
      </Link>
    </section>
  );
}
