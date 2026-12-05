## 버그 수정: referred_by 저장 실패 (RLS 차단)

### 원인

auth/complete/page.tsx에서 referral_code로 추천인 user_id를 조회할 때,
Supabase RLS가 다른 유저의 row 읽기를 차단하여 406 에러 발생.

### 수정 1: Supabase SQL Editor에서 RPC 생성

CREATE OR REPLACE FUNCTION get_referrer_user_id(p_referral_code TEXT)
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
SELECT user_id
FROM users
WHERE referral_code = p_referral_code
LIMIT 1;

$$
;

### 수정 2: auth/complete/page.tsx 변경

referral_code 조회 부분 2곳(약 93~99줄, 191~197줄)을 모두 아래로 교체하라:

변경 전:
const { data: referrerData } = await supabase
  .from("users")
  .select("user_id")
  .eq("referral_code", pendingReferralCode)
  .single();
if (referrerData && referrerData.user_id !== sessionUser.id) {
  referredByUserId = referrerData.user_id;
}

변경 후:
const { data: referrerId } = await supabase
  .rpc("get_referrer_user_id", { p_referral_code: pendingReferralCode });
if (referrerId && referrerId !== sessionUser.id) {
  referredByUserId = referrerId;
}

2곳 모두 동일하게 변경할 것. 변경 후 배포하고 동일 테스트 재진행.
$$
