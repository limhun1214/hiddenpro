# DB 함수 동작은 저장소 SQL이 아니라 운영 DB에서 확인한다 (2026-12-06)

## 무슨 일이 있었나

고객지원 문서(가이드·FAQ)를 실제 시스템에 맞추려고 저장소의 SQL 파일로 동작을 확인했다.
저장소 기준으로는 아래처럼 보였다.

- `refund_unread_quotes`가 미열람 견적을 항상 보너스 크레딧으로 환불한다 (`database/verify_and_deploy_refund_trigger.sql`)
- 요청서를 EXPIRED로 바꾸는 작업이나 예약 작업(cron)이 없다
- 보너스 크레딧 만료가 구현되지 않았다 (당시 `docs/abuse_prevention.md` 의 서술, 2026-12-06 에 문서를 고쳤다)

운영 DB를 읽기 전용으로 확인하니 셋 다 틀렸다.

- 환불은 원장(`DEDUCT_QUOTE` / `DEDUCT_BONUS_QUOTE`)을 따라 일반은 일반으로, 보너스는 보너스로 돌려준다 → 결제 및 환불 정책 제11조 D와 같다
- `pg_cron`이 켜져 있고 `auto_close_expired_requests`, `expire_bonus_cash` 함수가 있다. 48시간 지난 OPEN 요청은 0건이다
- 최신 `send_quote_and_deduct_cash`, `request_payout`도 저장소에 없다

## 원인

DB 함수를 SQL Editor에서 바로 고친 뒤 저장소 파일을 갱신하지 않았다. 저장소의 SQL은 예전 버전이나 되돌리기 파일만 남아 있다.

## 해결·규칙

- 함수·트리거·예약 작업의 실제 동작은 운영 DB에서 읽기 전용으로 확인한다.

  ```sql
  select pg_get_functiondef('public.<함수명>'::regproc);
  select count(*) from pg_extension where extname = 'pg_cron';
  ```

- 저장소 파일만 보고 "버그"라고 보고하지 않는다. 운영 DB와 다르면 저장소가 오래된 것일 수 있다.
- (후속 과제) 운영 DB 함수 정의를 저장소 `database/`에 내려받아 맞춰 두면 다음 확인이 빨라진다.
