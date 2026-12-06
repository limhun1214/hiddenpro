# 캐시 시스템 메커니즘 딥다이브 리포트 (CASH_SYSTEM_REPORT)

> 2026-12-06 운영 DB 함수 정의를 기준으로 고쳤다. 이전 판은 "환불이 항상 보너스 캐시로 나간다(캐시 세탁 방지 없음)"고 적었는데 현재 구현은 다르다.

## 0. 현재 운영 설정

- `quote_free_mode = 1` → 견적 비용 0 (무료 견적 모드). `payment_enabled = 0` (충전 기능 꺼짐), `signup_bonus = 0`, `referral_enabled = 0`.
- 무료 모드를 끄면 비용은 `categories.base_price`, 없으면 `quote_cost`(현재 10). 하루 견적 한도 `daily_quote_limit` = 10.
- 비용·한도 값은 `platform_settings` 에서 읽는다 (코드에 하드코딩 금지).

## 1. 차감 로직 (견적 발송 시)

`send_quote_and_deduct_cash` (본인만 호출 가능, 고수 잔액 행·요청서 행 `FOR UPDATE` 잠금)는 **보너스 캐시를 먼저** 차감하고, 부족분만 유상 캐시에서 차감한다.

- **순서**: `bonus_cash` 먼저 소진 후 `current_cash`. 합계가 비용보다 적으면 `[INSUFFICIENT_BALANCE]`.
- **원장(`cash_ledger`)**: 보너스분은 `DEDUCT_BONUS_QUOTE`, 유상분은 `DEDUCT_QUOTE` 두 건으로 따로 기록. 둘 다 `reference_id` 는 요청서 id.
- **견적서(`match_quotes`)**: `cost_deducted`(총 차감액) 하나만 저장한다. 유상/무상 비율은 원장에만 남는다. 비용 0(무료 모드)이면 원장 기록 없이 `cost_deducted = 0`.

## 2. 자동 환불 로직 (취소·만료·확정 시)

요청서 상태가 `OPEN` 에서 `MATCHED`·`CLOSED`·`EXPIRED`·`CANCELED` 로 바뀌면 트리거 `trg_refund_unread_on_close`(함수 `trigger_refund_on_request_close`)가 `refund_unread_quotes` 를 부른다. 이 함수는 아무도 직접 호출할 수 없다.

- **대상**: 고객이 열어 보지 않은(`is_read = false`) 견적 중 `cost_deducted > 0` 인 것.
- **속성 추적(캐시 세탁 방지)**: **있다.** 원장에서 그 요청서의 `DEDUCT_QUOTE`·`DEDUCT_BONUS_QUOTE` 합계를 읽어 **유상은 유상으로, 무상은 무상으로** 되돌린다. 원장이 없거나 합계가 `cost_deducted` 와 안 맞으면 안전하게 전액 유상 캐시(`current_cash`)로 환불한다.
- **원장 기록**: 유상 환불 `REFUND`, 무상 환불 `BONUS_REFUND` 로 나눠 기록.
- 48시간이 지난 OPEN 요청은 cron `auto-close-expired-requests`(15분마다)가 `CLOSED` 로 바꾸므로 환불도 그때 자동 실행된다.

## 3. 보너스 캐시 만료

- 보너스 캐시는 `pro_profiles.bonus_expires_at` 에 만료된다 (유효기간 `platform_settings.bonus_expiry_days`, 현재 30일).
- cron `expire-bonus-cash`(매일 00:00 UTC)가 `expire_bonus_cash()` 로 만료된 `bonus_cash` 를 0 으로 만들고 원장에 `ADMIN_BONUS_REFUND`(음수)로 기록한다. 이 함수도 직접 호출 불가.

## 4. 수동 통제 로직 (관리자 UI)

관리자 화면(`admin/page.tsx`)의 수동 캐시 부여·차감은 `admin_manage_cash(p_admin_id, p_target_pro_id, p_amount, p_tx_type, p_cash_type, p_description)` RPC 를 부른다.

- `p_tx_type`: `ADMIN_CHARGE`(지급) 또는 `ADMIN_REFUND`(차감). `p_cash_type`: `REAL`(유상) 또는 `BONUS`(무상).
- `p_cash_type` 에 따라 `current_cash` 또는 `bonus_cash` 를 갱신하고, 원장에는 `ADMIN_CHARGE`, `ADMIN_REFUND`, `ADMIN_BONUS_CHARGE`, `ADMIN_BONUS_REFUND` 로 구분해 기록한다.
- 출금 승인(`admin_process_payout`)은 호출자 본인이 `ADMIN` 이어야 하고, 신청 행을 잠가 같은 건을 두 번 승인하지 못하게 하며, 승인 시 `current_cash` 를 차감하고 원장에 `ADMIN_DEDUCT` 로 기록한다 (2026-12-06 보안 강화).
- `admin_manage_cash` 는 anon 은 물론 일반 로그인 사용자의 직접 호출도 관리자 확인으로 막힌다 (`docs/supabase_schema.md` 2-A.10).
