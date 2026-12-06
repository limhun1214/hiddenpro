# HiddenPro - Lessons Learned & SSOT Index

이 문서는 프로젝트(100만 MAU 규모) 진행 중 발견한 치명적인 버그, 기술적 함정, 그리고 아키텍처 결정을 기록하는 중앙 인덱스입니다.
AI 에이전트는 작업 시작 전 반드시 이 문서를 숙지하여 과거의 실수를 반복(회귀)하지 않아야 합니다.

## [핵심 원칙 리마인드]

- 프론트엔드 임시 예외 처리(Fallback) 및 우회 로직 전면 금지
- N+1 쿼리 및 불필요한 네트워크 호출 유발 구조 절대 금지
- 테이블 CRUD 작업 시 4가지(SELECT, INSERT, UPDATE, DELETE) RLS 정책 완전성 반드시 확인

## [Lessons Index]

_새로운 함정이나 해결책을 발견하면 `lessons/` 폴더에 상세 마크다운(예: `lessons/rls_update_bug.md`)을 생성하고, 아래 표에 날짜, 요약, 링크를 추가하십시오._

| 날짜       | 요약 (이슈 및 아키텍처 결정)                                                                                                                                                                                                                             | 참조 문서                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 2026-12-07 | 칼럼 권한으로 민감 칸을 막으면 `select("*")`·끼워 읽기 `pro_profiles(*)` 가 0행이어도 통째로 42501 → 공개 칸 상수 + 본인 전용 RPC, 남의 이름은 security_barrier 보기(user_cards)를 별칭으로 끼워 읽기. 순서: 새 창구 SQL → 화면 배포 → 옛 통로 닫기 → REST·화면 확인 | [상세](../../lessons/column_privileges_user_cards.md) |
| 2026-12-06 | SECURITY INVOKER 트리거가 남의 행(고수 평점)을 UPDATE 하면 RLS 에 막혀 오류 없이 0행 → 집계 트리거는 SECURITY DEFINER + search_path 고정. 운영 함수 본문 CRLF, SQL 편집기 확인 창, Monaco setValue | [상세](../../lessons/invoker_trigger_rls_silent.md) |
| 2026-12-06 | DB 함수·트리거·예약 작업 동작은 저장소 SQL이 아니라 운영 DB(`pg_get_functiondef`, pg_cron)에서 읽기 전용으로 확인. 저장소 파일은 예전 버전이라 환불 방식·만료 작업을 틀리게 판단할 뻔함                                                                  | [상세](../../lessons/db_functions_check_live_not_repo.md)                                      |
| 2026-12-06 | 요청서 휴대폰 인증 뒤 localStorage에 남은 예전 요청서(pendingRequestData)가 대신 제출되던 문제 → 로그인 복귀 흐름일 때만(ref 표시) 저장본 제출, 쓰면 바로 삭제. Supabase SQL 편집기 자동화는 monaco setValue로 넣어야 괄호 자동 닫힘 오류가 없다         | [상세](../../lessons/request_form_stale_pending_submit.md)                                     |
| 2026-12-06 | 미리보기 로그인은 Supabase Redirect URLs에 `https://*.hiddenpro.pages.dev/**`가 있어야 함(없으면 운영으로 튕기고 양쪽 다 실패). 기존 고객은 고수 가입으로 역할이 안 바뀜 → DB 전환 후 재로그인. [상세](../../lessons/preview_login_and_test_accounts.md) |
| 2026-12-06 | 번역 빠짐: ko.json에 없는 키는 키 이름이 그대로 보임(대체 언어 없음) → 두 파일 키 개수 확인. 관리자 화면은 t() 대신 adminLocale 삼항식(언어 버튼이 메시지를 다시 불러오지 않음), 하위 탭은 locale prop                                                   | [i18n_missing_keys_and_admin_locale.md](../../lessons/i18n_missing_keys_and_admin_locale.md)   |
| 2026-12-06 | 공용 폴더 병렬 세션: 내 파일만 경로 지정 커밋, 운영과 같은 파일은 cmp 확인 후 먼저 커밋하고 병합. ChatGPT 새 이미지는 개수가 아니라 새 src로 감지                                                                                                        | [shared_folder_parallel_sessions.md](../../lessons/shared_folder_parallel_sessions.md)         |
| 2026-12-06 | 미배포(DB 선행) 커밋이 섞인 브랜치 대신 운영 main 기준 worktree로 분리 배포. worktree에 node_modules 정션을 쓰면 로컬 next start/dev가 RSC 매니페스트 오류로 전부 500 → 미리보기로 검증                                                                  | [lessons/isolated_deploy_from_production.md](../../lessons/isolated_deploy_from_production.md) |
| 2026-10-01 | Next 15 / Pages의 동적 404 및 요청서 비동기 청크 오류: 정적 404와 경로 번들로 해결                                                                                                                                                                       | [배포 호환성 기록](../current/cloudflare-pages-next15-lessons.md)                              |
| 2026-04-01 | 커밋 누락 파일로 인한 배포 불일치 — 커밋 전 `git diff --name-only` 검증 필수                                                                                                                                                                             | [lessons/commit_missing_files.md](../../lessons/commit_missing_files.md)                       |
| 2026-03-22 | 초기 지식 동기화 및 도메인 분리 체계 구축 (Progressive Disclosure)                                                                                                                                                                                       | -                                                                                              |
