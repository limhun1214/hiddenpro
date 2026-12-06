# HiddenPro - SYNC_STATE (현재 작업 동기화 상태)

이 문서는 Claude Sonnet 4.6(AI 에이전트)가 현재 진행 중인 단기 작업의 맥락을 유지하기 위한 휘발성 상태 파일입니다.
작업이 완료되면 [Current Workflow]는 비워집니다.

## [Current Workflow]

(진행 중인 작업 없음 — 2026-12-07 출시 전 전체 점검 완료)

## [Next To-Do]

- **2026-12-07 출시 전 점검에서 남은 일:** `docs/system/DEPLOY_CHECKLIST.md` 2026-12-07 섹션. 가장 급한 것은 Realtime 동시 연결 한도(동시 접속 약 500명 전 요금제 결정), 그다음 진짜 SMS OTP.
- git stash 에 `다른 세션의 미커밋 줄바꿈 정리 (admin/page.tsx, support slug page) - 2026-12-06 병합 전 보관` 1건이 있다 (내용 차이 없음, 줄바꿈만). 필요 없으면 버려도 된다.
- 테스트 고수 계정 `bapzocs@gmail.com`(2026-12-06 고객→고수 전환). 실제 출시 전 `database/20261206_test_pro_bapzocs.sql`의 되돌리기 SQL로 원복할지 결정.

- Search Console 색인 생성 요청 3차(2026-12-07 이후, 하루 약 10건 한도): 남은 서비스 소개 7개 — 목록은 `docs/system/DEPLOY_CHECKLIST.md` 2026-12-06 섹션. 2026-12-06에 10개 요청 완료.
- (완료 2026-12-06) 고객지원 문서·약관 영어 본문 SQL 실행 + 고객 가이드·고수 가이드·FAQ 내용 정리(`database/20261206_docs_content_fix.sql`, 되돌리기 `database/rollback/20261206_docs_content_fix_rollback.sql`).
- **실제 회사 정보 반영 대기(디렉터 제공 후):** 회사 정식 이름, SEC·TIN·DTI, 주소, 대표자, 전화, DPO 이름·전화, 위탁 업체, 연락 이메일(hiddenpro.ph 메일함 실제 사용 여부) → 개인정보처리방침·이용약관·환불 정책·사업자 정보 한/영. 목록: `docs/system/DEPLOY_CHECKLIST.md` "2026-12-06 고객지원 문서 내용 정리", `docs/current/doc-content-issues-2026-12-06.md`.
- 유료 전환 전: 환불 정책의 견적 비용(400 Credits)·출금 수단(정책 GCash·Maya / 숨겨진 출금 창 은행 계좌) 맞추기, 법률 검토.
- 번역 남은 것: 알림 문구(DB 변경 필요), 요청서 세부 질문 약 660개.
- 공용 폴더의 커밋 안 된 줄바꿈 정리 변경 5개(admin/page.tsx, AdminReferralTab.tsx, PCTopNav.tsx, support/[category]/[slug]/page.tsx, lib/iconNames.ts): 2026-12-06 확인 시 내용 차이는 없고 줄바꿈·줄끝 문자만 다름. 어느 세션 것도 아니므로 버려도 됨(디렉터 결정).
