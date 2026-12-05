# HiddenPro - History Archive (2026-04)

[2026-04-01] 추천 목록 가입 즉시 표시 — referral/page.tsx 데이터 소스를 referral_rewards → users.referred_by 기반 get_my_referrals RPC로 전환, 통계 카운트·목록 UI 업데이트 / frontend/src/app/referral/page.tsx / DB변경: get_my_referrals RPC 추가 필요 (SQL 별도 제공)
[2026-04-01] 추천인 버그 수정 + 4-Way 보상 매트릭스 설계 반영 — CUSTOMER 가입 시 referred_by 저장 누락 버그 수정(isTriggerFreshRecord 분기 재구성), supabase_schema.md 섹션 7.4 추천인 보상 매트릭스 신규 추가 / frontend/src/app/auth/complete/page.tsx, docs/supabase_schema.md / DB변경 없음
