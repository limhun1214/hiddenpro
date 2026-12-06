import { supabase } from "@/lib/supabase";

// 고수 프로필에서 다른 사람에게 보여 줘도 되는 칸 (2026-12-07 개인정보 보호)
// 전화·사업자번호·잔액·보너스는 DB 칼럼 권한으로 막혀 있어 select("*") 나 그 칸을 직접 읽으면 오류가 난다.
// 본인 민감 정보는 fetchMyProPrivate() (DB 함수 get_my_pro_private) 로만 읽는다.
export const PRO_PUBLIC_COLUMNS =
  "pro_id, intro, detailed_intro, region, services, average_rating, review_count, is_phone_verified, facebook_url, nickname, avatar_url, is_accepting_requests, category_ids, is_verified, updated_at";

export type ProPrivate = {
  phone: string | null;
  business_registration_no: string | null;
  current_cash: number | null;
  bonus_cash: number | null;
  bonus_expires_at: string | null;
};

// 로그인한 고수 본인의 민감 정보. 고수가 아니거나 실패하면 null.
export async function fetchMyProPrivate(): Promise<ProPrivate | null> {
  const { data, error } = await supabase.rpc("get_my_pro_private");
  if (error) {
    console.warn("get_my_pro_private 실패:", error.message);
    return null;
  }
  return (data as ProPrivate | null) ?? null;
}
