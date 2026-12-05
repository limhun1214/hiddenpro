import type { ReactNode } from "react";
import { NOINDEX_METADATA } from "@/lib/site";

// 로그인 전용 구역 — 검색 결과에서 제외(접근 권한은 그대로)
export const metadata = NOINDEX_METADATA;

export default function NoIndexLayout({ children }: { children: ReactNode }) {
  return children;
}
