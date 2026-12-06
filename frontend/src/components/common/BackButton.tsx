"use client";

import { useRouter } from "next/navigation";

/** 서버에서 그리는 문서 화면의 뒤로 가기 버튼 (router.back만 브라우저에서 동작) */
export default function BackButton({
  label,
  className,
  iconClassName,
}: {
  label: string;
  className: string;
  iconClassName?: string;
}) {
  const router = useRouter();
  return (
    <button onClick={() => router.back()} aria-label={label} className={className}>
      <span
        aria-hidden="true"
        className={`material-symbols-outlined ${iconClassName ?? ""}`}
      >
        arrow_back
      </span>
    </button>
  );
}
