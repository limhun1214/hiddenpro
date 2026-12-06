[2026-12-07] 출시 전 전체 기능 시험·보안·개인정보 보호 운영 배포(main 70d6fb9·eeeb08f·448c862·6415f77·37c17e4): 고객 후기 버튼·요청 취소·견적 한도·마감 탭 분류, 채팅·알림 시스템 문장 영어화, 지역 '전체'→All Regions, 과장 마케팅 문구 제거, 고수 요청 목록 구독 필터·3초 debounce, 관리자 진입 app_metadata 기준, 고수 전화·잔액·사업자번호 칼럼 권한 보호(get_my_pro_private)·다른 회원 정보는 user_cards 보기로만·전화 중복 확인 RPC, 문서 정정·옛 문서 삭제, Rust 판단(불필요, system_architecture.md 7장) / 수정: CustomerQuotesClient·ProRequestListClient·ProBiddingDetail·DynamicRequestForm·chat·notifications·profile·wallet·my-reviews·pro/reviews·ClientLayout·middleware·adminAuth·mockAuth, lib(serviceNameLocalizer·chatSystemMessages·regionLabel·proPrivate), en/ko.json, docs·lessons / DB변경: 20261206_emergency_penalty_view_grants·security_hardening·system_messages_english·fix_pro_rating, 20261207_privacy_step1_add·privacy_step2_restrict (모두 에이전트 실행·검증, 되돌리기 database/rollback/), 시험 데이터는 20261207_full_test_cleanup.sql 로 삭제
[2026-12-06] 고객지원 문서 내용 정리(DB 데이터만, 에이전트가 Supabase SQL Editor에서 실행·디렉터 위임): 영어 본문 SQL(20261206_docs_english.sql) 실행 완료, 고객 이용 가이드·고수 이용 가이드·FAQ를 실제 화면·코드·운영 DB 기준으로 다시 씀(한/영: Google·Facebook 로그인, 서비스 확정은 고객, 무료 견적·하루 한도, 출금 미운영, 추천 미운영, 리뷰 1건·수정 불가, 알림 설정 없음 등), 회사 소개 숨김(404), 개인정보처리방침 끝 작성 메모 삭제, 실제 회사 정보 빈칸은 디렉터 제공 후 반영 / database/20261206_docs_content_fix.sql(+rollback), docs/current/doc-content-issues-2026-12-06.md / DB변경: support_pages 1(is_active=false)·3·6·8(content, content_en), legal_documents 2(content, content_en 끝 메모 삭제)
[2026-12-06] 고객지원 문서·약관 영어 본문 운영 배포(main 00aaf86, DB는 디렉터 SQL 실행 대기): 고객지원 문서·약관·사업자 정보 서버 렌더+언어별 표시(title_en/content_en, 비면 기본 칸)+문서별 metadata/canonical·noindex, 프로필 도움말 목록 언어별, 관리자 문서 편집·약관 폼 영어 칸, sitemap 문서 4개 추가, 영어 번역 9개(고객지원 7·약관 2) / frontend/src/lib/publicDocs.ts, frontend/src/components/common/BackButton.tsx, frontend/src/app/{support/[category]/[slug],support/business-info,legal/[type],profile,admin}/page.tsx, frontend/messages/*.json, frontend/scripts/generate_seo_catalog.mjs, frontend/public/sitemap.xml, database/20261206_docs_english.sql(+rollback) / DB변경: support_categories.title_en, support_pages.title_en·content_en, legal_documents.title_en·content_en 추가, 고객지원 제목 기본 칸 한국어화(SQL 파일)
[2026-12-06] 데이터 화면 시험 점검·수정 운영 배포(main b678126): 시험 요청 2건·견적 1건·채팅 1개로 받은 견적 카드·견적 상세 창·고수 견적 보내기 확인 창·보낸 견적 탭·채팅 목록/방 375px 측정 통과, 요청서 휴대폰 인증 뒤 예전에 저장된 요청서가 대신 제출되던 문제 수정(DynamicRequestForm pendingSubmitRef), 채팅·받은 견적 작은 글씨 13px, 고수 견적 입력칸 안내 문구 번역 키 / 수정: DynamicRequestForm.tsx, chat/page.tsx, chat/[room_id]/page.tsx, CustomerQuotesClient.tsx, ProBiddingDetail.tsx, en.json, ko.json / DB변경: 없음(시험 데이터는 database/20261206_test_flow_cleanup.sql 로 삭제 완료)
[2026-12-06] 모바일 우선 개편 2~4단계 + 검색 2단계 운영 배포(main ab8f6a9): 2단계 고객 화면(요청서·받은 견적·견적 상세/고수 프로필 창·채팅·알림·내 리뷰), 3단계 고수 화면(받은 요청·견적 보내기·지갑·받은 리뷰·견적 한도 카드·프로필), 4단계 약관·사업자 정보·문의하기·404·오류 / ds-sheet·ds-segment·ds-badge 등 공통 부품, 이모지→SVG, 글자 13px·누르는 곳 44px, 폐기된 추천인 배너 스위치로 숨김, 화면 문구 앞 이모지 제거(en/ko) / 검색: metadataBase, 홈·요청서 canonical(app/page.tsx 서버 껍데기 + HomePageClient), 푸터·메인 /services 링크 / 로그인 화면 375px 측정 통과(고객·고수) / DB: 데이터 구조 변경 없음, 테스트용 bapzocs 계정 고객→고수 전환(database/20261206_test_pro_bapzocs.sql), Supabase Auth Redirect URLs에 *.hiddenpro.pages.dev 추가
[2026-12-06] 화면 번역 보완 1~3순위 운영 배포: 고객지원 문서 화면 고정 한국어→supportPage 키, ko.json 누락 67개(referral 62·wallet 2·inquiry 3), PC 상단 관리자 PIN 창 pcTopNav 키, 관리자 추천 탭 locale prop 한/영, 관리자 본 화면 고정 문구 약 390곳 adminLocale 전환(값·비교·조회 불변, AST 비교 확인), main de17c91(운영 df951bb 기준 분리 배포) / frontend/messages/{en,ko}.json, frontend/src/app/support/[category]/[slug]/page.tsx, frontend/src/components/common/PCTopNav.tsx, frontend/src/components/admin/AdminReferralTab.tsx, frontend/src/app/admin/page.tsx / DB변경 없음
[2026-12-06] 모바일 우선 개편 1단계 운영 배포: 공통 디자인 규칙(design-system.css ds-*), 상단바·하단 탭 통일(로그인 전 노출, 직접 그린 SVG 아이콘 AppIcon), 메인 재구성·ChatGPT 생성 이미지 8장, 로그인 바텀시트, 앱 대비(안전 영역·manifest·앱 아이콘·standalone), 아이콘 글꼴 1.15MB→37KB(prebuild 자동 목록). 10-01 미배포 작업(무료 견적 모드·관리자 개편·보안) 함께 반영, origin/main a10cdd0 병합 후 main df951bb / frontend/src/app/{design-system.css,layout.tsx,ClientLayout.tsx,page.tsx}, frontend/src/components/landing/{LandingExperience.tsx,home.css}, frontend/src/components/common/{AppIcon.tsx,GlobalFooter.tsx}, frontend/public/{manifest.webmanifest,icons/,images/home/}, frontend/scripts/build_icon_list.mjs, frontend/src/lib/iconNames.ts / DB변경 없음
[2026-12-06] 검색 개선 1단계 운영 배포: /services 전체 서비스 목록(87개, 요청서 미리 채우기)·/services/[slug] 소개 16개(한/영, canonical, BreadcrumbList·Service JSON-LD)·robots.txt·sitemap.xml(생성 스크립트)·로그인 구역 noindex, main a10cdd0(운영 fdb5e14 기준 분리 배포, 미배포 10-01 작업 미포함) / frontend/src/app/services, frontend/src/lib/{servicePages,serviceCatalog,site}.ts, frontend/src/components/services, frontend/src/app/_/layout.tsx, frontend/public/{robots.txt,sitemap.xml}, frontend/scripts/generate_seo_catalog.mjs, frontend/messages/_.json / DB변경 없음
[System Core Prerequisite: 비파괴적 확장 및 회귀 방지]

# HiddenPro - CLAUDE Task History

이 문서는 AI 세션의 토큰 절약을 위해 완료된 작업 내역을 분리 보관하는 로그 저장소입니다. 전체 작업 히스토리 파악이 필수적인 경우에만 열람합니다. 가장 최근 작업이 상단에 오도록 1줄씩 누적 기록합니다.

2026-03-09 / backup_db.js 개선: SERVICE_ROLE_KEY 교체(RLS 우회), 타임스탬프 폴더 자동생성, restore.sql 생성(즉시 롤백 가능), env_backup + source_code_backup.zip(node_modules 제외) 포함 / scripts/backup_db.js, scripts/backup_db_legacy.js 신규 생성 / DB변경 없음

2026-03-09 / reset_test_transaction_data RPC SECURITY DEFINER + OWNER TO postgres 재정의, WHERE 1=1 추가(Supabase DELETE 정책 대응) / supabase/migrations/20260309000003_fix_reset_test_transaction_data_security_invoker.sql 업데이트 / DB변경: reset_test_transaction_data 함수 재정의

| 2026-03-09 | backup_db.js 개선 — SERVICE_ROLE_KEY 사용, 타임스탬프 폴더 자동생성, restore.sql(BEGIN/COMMIT 트랜잭션 포함) + env_backup + source_code_backup.zip 동시 생성 | scripts/backup_db.js (신규), scripts/backup_db_legacy.js (기존 db_backup.js 보존) | DB변경없음 |

2026-03-09 / 에러 토스트 표시 시간 연장: type=error 시 10초, 그 외 3초 유지 (duration 조건 분기) / src/components/ui/Toast.tsx / DB변경 없음

2026-03-09 / reset_test_transaction_data SECURITY INVOKER 재정의: SECURITY DEFINER 시 auth.uid() NULL 반환 버그 수정 / supabase/migrations/20260309000003_fix_reset_test_transaction_data_security_invoker.sql / DB변경: RPC 재정의

2026-03-09 / chat/[room_id]/page.tsx handleMatchConfirm → confirm_match RPC 교체: match_requests/match_quotes 직접 UPDATE 제거, RLS 우회 RPC 1호출로 대체 / src/app/chat/[room_id]/page.tsx / DB변경 없음

2026-03-09 / ChatRoom.tsx 매칭 확정 DB 연동: confirm_match RPC 호출 추가, currentUserId state, request.status→setStatus 반영 / src/components/common/ChatRoom.tsx / DB변경 없음

2026-03-09 / 확정 후 미확정 고수 카드 축소 표시: MATCHED+미선택 고수는 이름+"미선택" 태그만 렌더, 클릭/프로필/버튼 전부 차단 (early return 패턴) / src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음

2026-03-09 / 중복 확정 버그 실근본 수정: Realtime 구독에 match_requests UPDATE 이벤트 추가하여 데이터 실시간 동기화 (CustomerQuotesClient 리패치 트리거 + 채팅 requestData 즉각 갱신) / src/app/quotes/received/CustomerQuotesClient.tsx, src/app/chat/[room_id]/page.tsx / DB변경 없음

2026-03-09 / 중복 서비스 확정 버그 수정: MATCHED 요청건의 미확정 고수 카드 버튼 비활성화(CustomerQuotesClient.tsx), 채팅방 확정 버튼 requestData.status 체크 추가(chat/[room_id]/page.tsx) / src/app/quotes/received/CustomerQuotesClient.tsx, src/app/chat/[room_id]/page.tsx / DB변경 없음

2026-03-09 / profile/page.tsx getUser 실패 시 세션 복구 재시도 로직 추가: refreshSession 후 1회 재시도, 최종 실패 시 메인으로 이동 / src/app/profile/page.tsx / DB변경 없음

2026-03-09 / 로그인 후 쿠키 동기화 타이밍 버그 수정: refreshSession() 후 500ms 대기 추가로 createBrowserClient 쿠키 갱신 완료 보장 (기존유저/최종 라우팅 전 2곳) / src/app/page.tsx / DB변경 없음

2026-03-09 / profile/page.tsx 세션 처리 코드 레벨 검증: createBrowserClient + getUser() 이미 정상 사용 중 확인, 수정 불필요 판정 / 수정 파일 없음 / DB변경 없음

2026-03-09 / 이메일 회원가입 시 역할 메타데이터 누락 수정: signUp options.data.role 주입으로 on_auth_user_sync 트리거 정상 동작 보장 / src/app/page.tsx / DB변경 없음

2026-03-09 / PRO 가입 시 pro_profiles INSERT 실패 수정: 3회 재시도 + refreshSession 로직 추가 / src/app/auth/complete/page.tsx / DB변경 없음

2026-03-09 / DEDUCT_BONUS_QUOTE ENUM 마이그레이션 파일 영속화 (20260309000002) / supabase/migrations/20260309000002_add_deduct_bonus_quote_enum.sql 생성 / DB변경 없음
2026-03-09 / CLAUDE.md PHASE 6 추가: 고난이도 작업 시 Opus 모델 에스컬레이션 규칙 / CLAUDE.md / DB변경 없음

2026-03-09 / send_quote_and_deduct_cash RPC 보너스 캐시 우선 차감 로직 구현 + 검증 스크립트 생성 / supabase/migrations/20260309000001_fix_send_quote_bonus_priority.sql, scripts/test_bonus_priority.ts / DB변경: send_quote_and_deduct_cash 함수 재정의 (bonus_cash 우선 차감, DEDUCT_BONUS_QUOTE tx_type 신규 추가)

2026-03-09 / CS 관제탑 견적 첨부 이미지 엑박 수정: image_url JSON 배열 파싱 처리 (ProBiddingDetail과 동일 방식 적용) / frontend/src/app/admin/page.tsx / DB변경 없음

2026-03-09 / CS 관제탑 견적 카드에 첨부 이미지 썸네일 추가 (image_url 존재 시 80x80 표시, 클릭 시 새 탭) / frontend/src/app/admin/page.tsx / DB변경 없음

2026-03-09 / 캐시내역 탭 ref UUID 노출 제거 (모달 렌더링 JSX 3줄 삭제) / frontend/src/app/admin/page.tsx / DB변경 없음

2026-03-09 / 캐시내역 탭 버그 2건 수정: 모달 select 'id' 컬럼 오류→'\*' 교체(내역 미표시 수정), txDesc 헬퍼 추가 및 3곳 description 폴백 적용 / frontend/src/app/admin/page.tsx / DB변경 없음

2026-03-09 / 고수 상세보기 모달 캐시내역 탭 reference_id 표시 + 20건 페이지네이션 "더 보기" 추가 / frontend/src/app/admin/page.tsx / DB변경 없음

2026-03-09 / send_quote_and_deduct_cash RPC v_max_quotes 하드코딩 버그 수정 → platform_settings 동적 조회로 변경 / supabase/migrations/20260309000000_fix_send_quote_dynamic_max.sql, database/rpc_send_quote.sql, frontend/database/rpc_send_quote.sql / DB변경: send_quote_and_deduct_cash 함수 재정의
2026-03-09 / 최대 견적 수신 수 동적 설정 검증 테스트 스크립트 생성 / scripts/test_max_quotes.ts / DB변경 없음

2026-03-09 / CLAUDE.md에 PHASE 5 테스트 자동화 규칙 추가 / CLAUDE.md / DB변경 없음

2026-03-09 / 선착순 5명 동시성 방어 자동 테스트 스크립트 신규 생성 (RPC 10개 동시 호출 → DB COUNT 검증 → 자동 정리) / scripts/test_concurrency.ts / DB변경 없음

2026-03-09 / CS 관제탑 견적 카드 "💬 채팅보기" 버튼 추가 + 채팅 팝업 모달 구현, 인라인 채팅 섹션 JSX 제거 / admin/page.tsx / DB변경 없음

2026-03-09 / CS 관제탑 상세 페이지 "💬 채팅 내역" 섹션 추가 — lazy fetch(30건)+더보기, users JOIN(N+1방지) / admin/page.tsx / DB변경 없음

2026-03-09 / 채팅방 헤더 room UUID 노출 제거 — `room: {params.room_id.slice(0,8)}...` 렌더링 라인 삭제 / chat/[room_id]/page.tsx / DB변경 없음

2026-03-09 / 고수 전화번호 미표시 버그 수정 — loadUserDetail·handleOpenProDetail 양쪽에 pro_profiles.phone fallback 추가 / admin/page.tsx / DB변경 없음
2026-03-09 / 견적·매칭 페이지 고수 상세보기 모달 4탭(기본정보/캐시내역/견적/리뷰) 업그레이드, lazy fetch + 탭 캐시 적용 / admin/page.tsx / DB변경 없음

- [2026-03-08 / 고객 받은견적 리스트 3단계 동적 정렬 로직 (미읽음>견적있음>최신순) 적용 / CustomerQuotesClient.tsx / DB 변경없음]
- [2026-03-08 / [핫픽스] 견적/매칭 탭 500 에러 해결 (answers 컬럼명 오타 수정) / admin/page.tsx / DB 변경없음]
- [2026-03-08 / 관리자 견적 상세 관리 페이지 UI 개선 및 상세답변 렌더링 추가 / admin/page.tsx / DB 변경없음]
- [2026-03-08 / 견적 요청 버튼 중복 제출 방지 로직 적용 / DynamicRequestForm.tsx / DB 변경없음]
- [2026-03-08 / DB 전체 자동 백업 스크립트 작성 및 실행 완료 / scripts/backup_db.ts 생성 / Service Role Key 누락으로 일부 테이블(users, pro_profiles) RLS 차단 발생]
- [2026-03-08 / 최신화된 전체 프로젝트 및 환경변수(env) 파일 로컬 백업 완료 / 압축(source_code_backup.zip) / Supabase SQL DB Export 진행 필요]
  2026-03-10 / DB 레벨 가격 방어 제약 조건 추가 / DB변경: match_quotes.price CHECK(>0, <=10000000, 정수), cash_ledger.amount CHECK(정수)
  [2026-03-10] 어뷰징/패널티 탭 DB 연동 + 전체 보기 필터 수정 (is_abuse_target = true) / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: user_penalty_stats 뷰 생성, auto_detect_noshow() 함수, pg_cron 등록, admin_unflag_abuser() RPC
  [2026-03-10] 신고 관리 탭 제재 모달 state 분리 — reportSuspendModal/reportSuspendReason 신규 분리, suspendModal 충돌 해소 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
  [2026-03-10] 어뷰징/신고 관리 기능 검증 완료 — auto_detect_noshow() 'pending'→'OPEN' ENUM 버그 수정, 전체 보기 필터 is_abuse_target=true 적용, 신고 탭 제재 모달 state 분리 / 수정파일: frontend/src/app/admin/page.tsx, DB auto_detect_noshow() 함수 재정의 / DB변경점: auto_detect_noshow 함수 request_status ENUM 수정
  [2026-03-10] 어뷰징 해제 버튼 RPC 파라미터 버그 수정 — admin_unflag_abuser 호출 파라미터 p_admin_id/p_customer_id → target_user_id 교체 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음

[2026-03-10] 고객 받은견적 탭 분류 스펙 동기화 — MATCHED→IN_PROGRESS 유지(리뷰완료/30일경과 시 CLOSED), isFull 조건 제거, updated_at SELECT 추가 / 수정파일: frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경점: 없음

[2026-03-10] 고수 보낸견적 탭 분류 스펙 동기화 — 48시간 만료/리뷰완료/ACCEPTED 후 30일 경과 건 보관함 이동 추가, 7일 숨김 기준 updated_at 우선 적용 / 수정파일: frontend/src/app/pro/requests/ProRequestListClient.tsx / DB변경점: 없음

[2026-03-10] 고객/고수화면 탭 분류 스펙 자동화 테스트 스크립트 생성 및 전 시나리오 8개 검증 완료 / 생성파일: scripts/test_tab_classification.ts / DB변경점: 없음

[2026-03-11] confirm_match_and_close_others RPC 6단계 확장 — 패배 고수 방 SYSTEM_CLOSE 메시지 INSERT 추가, 실시간 종료 감지 보완 / 수정파일: DB RPC only / DB변경점: confirm_match_and_close_others 함수 교체
[2026-03-11] confirm_match → confirm_match_and_close_others 프론트 RPC 교체 — 고아 방 CLOSED 처리 누락 해소, 비원자적 트랜잭션 3건 제거 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
