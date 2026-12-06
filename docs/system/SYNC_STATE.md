# HiddenPro - SYNC_STATE (현재 작업 동기화 상태)

이 문서는 Claude Sonnet 4.6(AI 에이전트)가 현재 진행 중인 단기 작업의 맥락을 유지하기 위한 휘발성 상태 파일입니다.
작업이 완료되면 [Current Workflow]는 비워집니다.

## [Current Workflow]

- 2026-10-01: 사용자 요청으로 관리자 화면 디자인 개편. 메뉴/통계/목록/상세/모달을 메인 브랜드와 통일하고 반응형 탐색 개선. DB·금융 RPC·권한 필터·관리 동작 유지, 타입/린트/빌드 및 시각 검증 후 기존 Cloudflare 경로로 반영.
- 2026-10-01: 무료 운영 1단계(견적 비용 0 + 고수 하루 견적 한도 10건 + 결제 화면 숨김) 및 유료 전환 대비 설계. `platform_settings`에 `daily_quote_limit`·`payment_enabled` 추가, `send_quote_and_deduct_cash` 서버 단가 산정·본인 확인·일일 한도 검사, `charge_pro_cash` 일반 사용자 실행 권한 회수, 관리자 Billing Controller·고수 견적/지갑 화면 조건부 노출. DB 변경은 SQL 파일로 디렉터 직접 실행.

## [Next To-Do]

- 테스트 고수 계정 `bapzocs@gmail.com`(2026-12-06 고객→고수 전환). 실제 출시 전 `database/20261206_test_pro_bapzocs.sql`의 되돌리기 SQL로 원복할지 결정.

- Search Console 색인 생성 요청 3차(2026-12-07 이후, 하루 약 10건 한도): 남은 서비스 소개 7개 — 목록은 `docs/system/DEPLOY_CHECKLIST.md` 2026-12-06 섹션. 2026-12-06에 10개 요청 완료.
- (완료 2026-12-06) 고객지원 문서·약관 영어 본문 SQL 실행 + 고객 가이드·고수 가이드·FAQ 내용 정리(`database/20261206_docs_content_fix.sql`, 되돌리기 `database/rollback/20261206_docs_content_fix_rollback.sql`).
- **실제 회사 정보 반영 대기(디렉터 제공 후):** 회사 정식 이름, SEC·TIN·DTI, 주소, 대표자, 전화, DPO 이름·전화, 위탁 업체, 연락 이메일(hiddenpro.ph 메일함 실제 사용 여부) → 개인정보처리방침·이용약관·환불 정책·사업자 정보 한/영. 목록: `docs/system/DEPLOY_CHECKLIST.md` "2026-12-06 고객지원 문서 내용 정리", `docs/current/doc-content-issues-2026-12-06.md`.
- 유료 전환 전: 환불 정책의 견적 비용(400 Credits)·출금 수단(정책 GCash·Maya / 숨겨진 출금 창 은행 계좌) 맞추기, 법률 검토.
- 이 작업 브랜치를 main에 올리기 전 `origin/main`(00aaf86) 병합 필요.
- 번역 남은 것: 알림 문구(DB 변경 필요), 요청서 세부 질문 약 660개.
- 공용 폴더의 커밋 안 된 줄바꿈 정리 변경 5개(admin/page.tsx, AdminReferralTab.tsx, PCTopNav.tsx, support/[category]/[slug]/page.tsx, lib/iconNames.ts): 2026-12-06 확인 시 내용 차이는 없고 줄바꿈·줄끝 문자만 다름. 어느 세션 것도 아니므로 버려도 됨(디렉터 결정).
