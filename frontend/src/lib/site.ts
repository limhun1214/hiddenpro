import type { Metadata } from "next";

/** 운영 도메인 — canonical·sitemap·구조화 데이터의 절대 주소 기준 */
export const SITE_URL = "https://hidden-pro.com";

/** 로그인 전용 구역: 검색 결과에서 제외 (접근 권한은 middleware/RLS가 그대로 담당) */
export const NOINDEX_METADATA: Metadata = {
  robots: { index: false, follow: false },
};
