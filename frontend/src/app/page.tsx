export const runtime = "edge";

import type { Metadata } from "next";
import HomePageClient from "./HomePageClient";

// 홈의 대표 주소. ?login=true 같은 덧붙인 주소가 따로 색인되지 않게 한다.
// 화면 내용은 HomePageClient(클라이언트 컴포넌트)에 그대로 있다.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <HomePageClient />;
}
