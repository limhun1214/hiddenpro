export const runtime = "edge";
import type { Metadata } from "next";
import RequestPageGuard from "@/components/customer/RequestPageGuard";

// ?category= 같은 덧붙인 주소가 따로 검색 결과에 잡히지 않도록 대표 주소를 /request 로 둔다.
export const metadata: Metadata = {
  alternates: { canonical: "/request" },
};

export default function RequestPage() {
  return <RequestPageGuard />;
}
