# HiddenPro - SYNC_STATE (현재 작업 동기화 상태)

이 문서는 Claude Sonnet 4.6(AI 에이전트)가 현재 진행 중인 단기 작업의 맥락을 유지하기 위한 휘발성 상태 파일입니다.
작업이 완료되면 [Current Workflow]는 비워집니다.

## [Current Workflow]

- 2026-10-01: 사용자 요청으로 관리자 화면 디자인 개편. 메뉴/통계/목록/상세/모달을 메인 브랜드와 통일하고 반응형 탐색 개선. DB·금융 RPC·권한 필터·관리 동작 유지, 타입/린트/빌드 및 시각 검증 후 기존 Cloudflare 경로로 반영.
- 2026-10-01: 무료 운영 1단계(견적 비용 0 + 고수 하루 견적 한도 10건 + 결제 화면 숨김) 및 유료 전환 대비 설계. `platform_settings`에 `daily_quote_limit`·`payment_enabled` 추가, `send_quote_and_deduct_cash` 서버 단가 산정·본인 확인·일일 한도 검사, `charge_pro_cash` 일반 사용자 실행 권한 회수, 관리자 Billing Controller·고수 견적/지갑 화면 조건부 노출. DB 변경은 SQL 파일로 디렉터 직접 실행.

## [Next To-Do]

- 모바일 개편 미측정 화면(2026-12-06 운영 반영 ab8f6a9): 받은 견적 카드·견적 상세 창·고수 견적 보내기·채팅방은 운영 데이터 0건이라 빈 화면만 확인. 첫 실제 요청이 생기면 375px로 재측정 — 방법은 `lessons/preview_login_and_test_accounts.md`.
- 테스트 고수 계정 `bapzocs@gmail.com`(2026-12-06 고객→고수 전환). 실제 출시 전 `database/20261206_test_pro_bapzocs.sql`의 되돌리기 SQL로 원복할지 결정.

