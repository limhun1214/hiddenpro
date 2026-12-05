# HiddenPro - History Archive (2026-03)

[2026-03-22] 레거시 데이터 도메인 문서 이관 2차 완료 — supabase_schema.md (RLS 사고 사례 상세 표+재발 방지 4규칙), system_architecture.md (i18n 네임스페이스 23개 목록+신규 언어 추가 3단계+Vercel 이전 체크리스트), nextjs_frontend.md (디렉토리 트리 최신화: referral/support/AdminReferralTab/ProRequestListClient 등 반영) / DB변경 없음
[2026-03-22] SYNC_STATE.md 레거시 데이터 도메인 문서 분산 이관 완료 — abuse_prevention.md (상태전환 전체표+추천인 시스템 6절), system_architecture.md (PgBouncer 풀링 모드 상세+i18n 인프라 현황 섹션), nextjs_frontend.md (인증 클라이언트 강제 규칙+AUP 준수+체크리스트 4항 추가), supabase_schema.md (referral_rewards/coupons 테이블+users 컬럼 확장+RPC 함수 2개), DEPLOY_CHECKLIST.md 신규 생성 (Go-Live 7개 항목) / DB변경 없음
[2026-03-22] 누락된 2개 도메인 문서 세팅 완료 — docs/supabase_schema.md (DB 스키마+RLS 정책+N+1 방지 원칙), docs/nextjs_frontend.md (프론트엔드 아키텍처+무관용 에러처리+상태관리 규칙) 신규 생성 / DB변경 없음
[2026-03-22] CLAUDE.md 도메인 문서 분리 완료 — docs/system_architecture.md (플랫폼 중립 아키텍처 + i18n 규칙), docs/abuse_prevention.md (비즈니스 룰 + 3-15-0 어뷰징 방지 정책), scripts/README.md (테스트 자동화 스크립트 작성 규칙) 신규 생성 / DB변경 없음
[2026-03-17] Credits Phase 3 완료 — ₱ 제거 및 캐시→Credits 한글 하드코딩 수정 (4개 파일: pro/wallet/page.tsx L364/370/376, ProBiddingDetail.tsx L443/844/848/854, ChatRoom.tsx L186, QuoteDetailModal.tsx L101) / DB변경 없음
[2026-03-16] admin/page.tsx JSX 한글→영어 직치환 완료 — Reviews/SearchLogs/Settings(BillingCtrl)/CMS(배너+카테고리+Support+Legal)/Inquiries/Payout/AuditLog 탭 + 전체 모달(Inquiry/Cash/Drilldown/ChatLog/Suspend/CSChat/ProDetail/Confirm/SuspendReason/Timeout) + Suspense fallback / frontend/src/app/admin/page.tsx / DB변경 없음
[2026-03-16] i18n: admin/page.tsx ④-C단계 완료 — 대시보드 개요 + 미답변 문의 + 카드 라벨 10개 + 캐시 원장 제목 + stat 카드 4개 + 카테고리 탭 + 검색 placeholder/버튼 + 기간 옵션 + CSV 헤더/버튼 + 로딩 + 테이블 헤더 8개 + 빈 상태 + 페이지네이션 / frontend/src/app/admin/page.tsx / DB변경 없음
[2026-03-16] CLAUDE.md PHASE 11 i18n 규칙 추가 완료 — next-intl 기반 신규 컴포넌트/페이지 작성 시 번역 키 의무화 + 기존 네임스페이스 목록 + 인프라 파일 위치 + 신규 언어 추가 3단계 정의 / CLAUDE.md / DB변경 없음
[2026-03-16] i18n: PCTopNav next-intl 연동 완료 (pcTopNav 네임스페이스 8키) — customerItems/proItems t() 연동 + 배지 조건 7곳 동기화 / frontend/src/components/common/PCTopNav.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-16] i18n: PCTopNav nav label 영어 직치환 완료 + profile/page.tsx joinDate locale ko-KR→en-US 교체 / frontend/src/components/common/PCTopNav.tsx, frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-16] i18n: app/page.tsx (랜딩) next-intl 연동 완료 (landing 네임스페이스 52키) — placeholderTexts 영어직치환 + categoryUI desc 6개 영어직치환 + fallback + alert + 배너 + 헤더 + 히어로 + 리뷰 + 신뢰도 + 고수배너 + 모달 전체 / frontend/src/app/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-16] i18n: auth/complete/page.tsx next-intl 연동 완료 (authComplete 네임스페이스 9키) — setStatus 4개 + 역할충돌 msg + sessionStorage 2개 + JSX fallback / frontend/src/app/auth/complete/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-16] i18n: chat/[room_id]/page.tsx next-intl 연동 완료 (chatRoom 네임스페이스 51키) — showToast 4개 + alert 2개 + locale 교체 2곳 + JSX 텍스트 전체 / frontend/src/app/chat/[room_id]/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: chat/page.tsx next-intl 연동 완료 (chatList 네임스페이스 20키) — formatChatTime + userMap/mappedRooms fallback + lastMsgMap + JSX 텍스트 전체 / frontend/src/app/chat/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: Toast next-intl 연동 완료 (toast 네임스페이스 2키) — aria-label 닫기 + 확인 버튼 t() 연동 / frontend/src/components/ui/Toast.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: ProBiddingDetail 전체 next-intl 연동 완료 (proBidding 네임스페이스 78키) — showToast 14개 + JSX 텍스트 40개 + labelMap 19개 + 플로팅버튼 삼항 전체 / frontend/src/components/pro/ProBiddingDetail.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: QuoteDetailModal next-intl 연동 완료 (quoteModal 네임스페이스 18키) + labelMap 전체 영문 직변환 (~140개 키) / frontend/src/components/customer/QuoteDetailModal.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: ProProfileDetailModal next-intl 연동 완료 (proProfileModal 네임스페이스 20키) / frontend/src/components/customer/ProProfileDetailModal.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: DynamicRequestForm 전체 next-intl 연동 완료 — STEP 배열 70+개 영문 직변환(PART 1) + JSX UI t() 연동 22키 (requestForm 네임스페이스 22키) / frontend/src/components/customer/DynamicRequestForm.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: ChatRoom next-intl 연동 완료 (chatRoom 네임스페이스 25키) / frontend/src/components/common/ChatRoom.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: BrandSidePanel next-intl 연동 완료 (brandPanel 네임스페이스 7키) / frontend/src/components/common/BrandSidePanel.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: GlobalFooter next-intl 연동 완료 (footer 네임스페이스 3키) / frontend/src/components/common/GlobalFooter.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: CustomerQuotesClient 전체 next-intl 연동 완료 (customerQuotes 네임스페이스 73키) / frontend/src/app/quotes/received/CustomerQuotesClient.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: ProRequestListClient 전체 next-intl 연동 완료 (proRequestList 네임스페이스 36키) / frontend/src/app/pro/requests/ProRequestListClient.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: wallet 페이지 전체 next-intl 연동 완료 / frontend/src/app/pro/wallet/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] i18n: profile 페이지 전체 next-intl 연동 완료 (ProfilePage, ProfileHeader, CustomerProfile, CustomerSupportSection, ProProfile) / frontend/src/app/profile/page.tsx, frontend/messages/en.json, frontend/messages/ko.json / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 4개 추가 (수영 레슨 / 댄스·줌바 레슨 / 요리·베이킹 레슨 / 피아노·기타·보컬 레슨) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 2개 추가 (IELTS/OET/TOEFL 준비 / PRC 보드 시험 준비) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 3개 추가 (BPO/콜센터 취업 준비 / 가상 비서 실무 교육 / 프로그래밍/코딩 레슨) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 3개 추가 (외국인 대상 영어 회화 / 기초 타갈로그어/비사야어 레슨 / 비즈니스 영어 튜터링) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 4개 추가 (스냅 사진 및 영상 촬영 / 행사 진행자 섭외 / 라이브 밴드/DJ/가수 섭외 / 헤어 및 메이크업) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-15] 견적 요청 플로우 신규 서비스 전용 질문 3개 추가 (비디오케 및 사운드 시스템 대여 / 텐트/테이블/의자 대여 / 파티 소품/포토부스 대여) / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-13] 감사 로그 "관리자 지정/해제" 필터 탭 추가 (PROMOTE_ADMIN + REVOKE_ADMIN) / admin/page.tsx / DB변경 없음
[2026-03-13 / auth/complete 역할 충돌 감지 추가 — ADMIN 계열 예외, PRO·CUSTOMER 불일치 시 강제 로그아웃 및 에러 안내 / frontend/src/app/auth/complete/page.tsx 수정 / DB변경: 없음]
[2026-03-13 / auth/callback route.ts 교체 (/auth/complete 위임 방식) + auth/complete ADMIN_OPERATION·ADMIN_VIEWER 라우팅 보완 / frontend/src/app/auth/callback/route.ts, frontend/src/app/auth/complete/page.tsx 수정 / DB변경: 없음]
[2026-03-13 / 로그인 모달 이메일/비밀번호 폼·프로덕션 가드 제거 (소셜 로그인 전용 전환) / frontend/src/app/page.tsx 수정 / DB변경: 없음]
[2026-03-13 / middleware.ts isProRoute 버그 수정 (/pro → /pro/) — 고객의 /profile 접근 시 잘못된 리다이렉트 방지 / frontend/src/middleware.ts 수정 / DB변경: 없음]
[2026-03-13 / 대시보드 카드 중복 제거·레이블 명확화·배치 재정렬·문의 클릭 이동 추가 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음]
[2026-03-13 / 대시보드 미답변 1:1문의·신규 출금신청 카드 추가 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음]
[2026-03-13] 정지 해제 시 사유 입력 필수화 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음
[2026-03-13] 고수/고객 정지·해제 사유 입력 및 감사 로그 기록 버그 수정 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음
[2026-03-13] 고수/고객 관리 페이지 커스텀 모달 교체 / 고수·고객 관리 관련 admin 페이지 수정 / DB변경: 없음
[2026-03-13] ADMIN_OPERATION·ADMIN_VIEWER 로그인 후 /admin 리다이렉트 버그 수정 / frontend/src/app/page.tsx 수정 / DB변경: 없음
[2026-03-13] 관리자 승급/권한 회수 RPC 방식으로 교체 (auth.users JWT 동시 업데이트) / frontend/src/app/admin/page.tsx 수정 / DB변경: promote_admin, revoke_admin RPC 함수 신규 생성
[2026-03-13] 관리자 관리 탭 커스텀 모달 교체 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음
[2026-03-13] 관리자 승급 및 권한 회수 기능 구현 / frontend/src/app/admin/page.tsx 수정 / DB변경: 없음 (admin_action_logs INSERT, users role+status UPDATE)
[2026-03-13] 관리자 등급별(ADMIN/ADMIN_OPERATION/ADMIN_VIEWER) 사이드바 메뉴 접근제어 및 버튼 권한 분리 / 수정파일: frontend/src/app/admin/page.tsx, frontend/src/lib/adminAuth.ts(신규) / DB변경없음
[2026-03-12] 어드민 사이드바 전체 그룹 접이식(Accordion) 구조 전환 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 채팅 읽음 처리 RLS 정책 누락 수정 — chat_messages UPDATE 정책 추가 / 수정파일: 없음 (SQL만) / DB변경: chat_messages_update_read RLS 정책 생성 + mark_messages_as_read RPC 함수 생성
[2026-03-12] 채팅방 목록 UI 카카오톡 스타일 개선 / 수정파일: frontend/src/app/chat/page.tsx / DB변경없음
[2026-03-12] 지갑 충전 안내/완료 모달 (alert 교체) / 수정파일: frontend/src/app/pro/wallet/page.tsx / DB변경없음
[2026-03-12] 관리자 고객 상세 모달 내 캐시 내역 탭 비활성화 (운영정책) / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] ProfileHeader useToast 누락에 따른 ReferenceError 수정 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-12] 관리자 회원 정지 기능을 사유 입력 모달(suspendModal)로 교체 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 빠른 정지(toggleSuspend) 시 감사 로그 누락 버그 수정 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 뷰어 관리자 전용 개인정보 마스킹(가림 처리) 기능 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 등급별 권한/접근 제어(UI/메뉴 노출 제한) 적용 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 권한 승급 UI(검색/변경) 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 권한 승급 API 구현 (`/api/admin/promote`) / 수정파일: frontend/src/app/api/admin/promote/route.ts (신규) / DB변경없음
[2026-03-12] 미들웨어 관리자 접근 권한(ADMIN_OPERATION, ADMIN_VIEWER) 확장 / 수정파일: frontend/src/middleware.ts / DB변경없음
[2026-03-12] 관리자 감사 로그(Audit Log) 탭 UI/목록 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 주요 액션 감사 로그 추가 (충전/환불,출금,리뷰) / 수정파일: frontend/src/app/admin/page.tsx / DB추가점검요망(ENUM)
[2026-03-12] 관리자 고수/고객 관리 삭제 버튼 주석 처리 (운영정책) / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 대시보드 통계 카드 출금상태 연동 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 출금 관리 상태 필터 추가 및 승인/거절 UI 보강 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 관리자 출금 관리 탭 렌더링 위치 수정 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-12] 캐시 충전 금액 및 단위(₱) 수정 / 수정파일: frontend/src/app/pro/wallet/page.tsx / DB변경없음
[2026-03-11] 관리자 출금 관리 탭 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] 고수 지갑 출금 신청 폼 추가 / 수정파일: frontend/src/app/pro/wallet/page.tsx / DB변경없음
[2026-03-11] 캐시 시스템 메커니즘 스캔 및 리포트 작성 / 수정파일: CASH_SYSTEM_REPORT.md (신규) / DB변경없음
[2026-03-11] 고수 관리 탈퇴 필터 추가 + DELETED 버튼 비활성화 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] 탈퇴 nickname unique 제약 오류 수정 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-11] 탈퇴 처리 에러 핸들링 강화 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-11] DELETED 계정 로그인 사전 차단 / 수정파일: frontend/src/app/page.tsx / DB변경없음
[2026-03-11] DELETED 계정 탈퇴 배너 파라미터 추가 / 수정파일: frontend/src/middleware.ts / DB변경없음
[2026-03-11] 탈퇴 후 withdrawn 파라미터 전달 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-11] 프로필 alert → Toast 전환 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-11] 탈퇴 완료 안내 배너 추가 / 수정파일: frontend/src/app/page.tsx / DB변경없음
[2026-03-11] 탈퇴 완전 차단 (middleware DELETED 추가 + JWT 메타데이터 업데이트) / 수정파일: middleware.ts, profile/page.tsx / DB변경없음
[2026-03-11] 탈퇴 후 재로그인 차단 버그 수정 / 수정파일: frontend/src/app/profile/page.tsx / DB변경없음
[2026-03-11] 회원 탈퇴 기능 추가 (withdrawal_logs 보존 + 마스킹) / 수정파일: frontend/src/app/profile/page.tsx / withdrawal_logs 테이블 신규
[2026-03-11] admin_action_logs DELETE 타입 에러 수정 (neq UUID → gt 0) / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] DANGER ZONE FK 에러 수정 (admin_action_logs 선삭제) / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] DANGER ZONE 초기화에 inquiries 삭제 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] 관리자 팝업 답변이미지 표시 버그 수정 / 수정파일: frontend/src/app/admin/page.tsx / DB변경없음
[2026-03-11] 1:1 문의 상태전환버튼 추가 — 팝업 모달 하단에 접수대기/처리중/답변완료 상태 전환 버튼 추가, inquiryStatusUpdating 상태 및 handleUpdateInquiryStatus 함수 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-11] 1:1 문의 관리 개선 — 닉네임/이메일 검색창, 답변보기 버튼(resolved), 팝업 읽기전용 처리, 상태표시 개선(in_progress 포함) / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-11] 1:1 문의 추가 기능 — 관리자 답변 이미지 첨부(최대 5장, imageOptimizer/webp), 고객 하루 10건 제한, 고객 내역에서 답변 이미지 표시 / 수정파일: frontend/src/app/admin/page.tsx, frontend/src/app/support/inquiry/page.tsx / DB변경점: inquiries.admin_reply_images TEXT[] 컬럼 추가(완료)
[2026-03-11] 알림 클릭 라우팅 추가 — 1:1 문의 답변 알림 클릭 시 /support/inquiry?tab=history 이동, inquiry 페이지 tab 파라미터 초기값 처리 / 수정파일: frontend/src/app/notifications/page.tsx, frontend/src/app/support/inquiry/page.tsx / DB변경점: 없음
[2026-03-11] 관리자 1:1 문의 버그 수정 완료 — loadInquiries JOIN 제거(별도 조회 병합), 답변 저장 alert→showToast 교체 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-11] 1:1 문의 기능 개선 — 이미지 첨부 5장(imageOptimizer/webp/quote_images 버킷), 406 에러 수정(.maybeSingle), 관리자 답변 시 작성자 알림 발송, 관리자 모달 첨부 이미지 표시 / 수정파일: frontend/src/app/support/inquiry/page.tsx, frontend/src/app/admin/page.tsx / DB변경점: inquiries.image_urls TEXT[] 컬럼 추가(완료)
[2026-03-11] reports 조회 406 에러 수정 — .single() → .maybeSingle() 교체 (신고내역 0건 케이스 정상 처리) / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-11] 스크롤 useEffect isInitialLoad 빈 배열 소비 버그 방어 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-11] 채팅 메시지 커서 기반 페이지네이션 구현 — 최초 30개 로드, 위로 스크롤 시 추가 로드, 읽음 처리 분리, 스크롤 위치 유지 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-11] confirm_match → confirm_match_and_close_others RPC 교체 — 고아 채팅방 CLOSED 처리 누락 해소, 프론트 비원자적 트랜잭션 3건 제거 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-10] 고수 요청 리스트 고객 이름/아바타 미표시 버그 수정 — else 분기에 고객 맵 구성 로직 추가 / 수정파일: frontend/src/app/pro/requests/ProRequestListClient.tsx / DB변경점: 없음
[2026-03-10] MATCH_SUCCESS 알림 클릭 라우팅 수정 — /pro/requests/[id] → chat_rooms 조회 후 채팅방 이동 / 수정파일: frontend/src/app/notifications/page.tsx / DB변경점: 없음
[2026-03-10] 확정 시스템 메시지 문구 중립화 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-10] 서비스 확정 완료 alert() → 커스텀 성공 모달 교체 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-10] 서비스 확정 confirm() 팝업 → 커스텀 모달 교체 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-10] 견적 발송 가격 제약 에러 메시지 한국어화 — chk_price_max 위반 시 토스트 안내 추가 / 수정파일: frontend/src/components/pro/ProBiddingDetail.tsx / DB변경점: 없음
[2026-03-10] 받은견적 GNB 배지 즉시 미소멸 버그 수정 — quotes-read 이벤트 발송을 RPC 완료 후로 이동 / 수정파일: frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경점: 없음
[2026-03-10] 새 견적 확인하기 미변경 버그 수정 — match_requests Realtime UPDATE 전체 리패치 제거, 부분 state 업데이트로 교체 / 수정파일: frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경점: 없음
[2026-03-10] 채팅방 실시간 제재 미반영 버그 수정 — UPDATE 구독 3개 제거(chat_rooms/users/reports), SYSTEM_CLOSE/SYSTEM_REVIEWED INSERT 기반 감지 전환 / 수정파일: frontend/src/app/admin/page.tsx, frontend/src/app/chat/[room_id]/page.tsx / DB변경점: 없음
[2026-03-10] 신고 탭 제재 모달 state 완전 분리 — reportSuspendModal/reportSuspendReason 추가, handleSuspend 내부 전면 교체, 사용자 탭 suspendModal 무결성 확인 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-10] 신고 관리 탭 빌드 에러 수정 — 중복 state(suspendModal, suspendReason) 제거 및 기존 타입 재사용 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-10] 관리자 신고 관리 탭(reports) 추가 / 수정파일: frontend/src/app/admin/page.tsx / DB변경점: 없음
[2026-03-10] 채팅방 신고 기능 + 관리자 3단계 제재 추가 / 수정파일: frontend/src/app/chat/[room_id]/page.tsx, frontend/src/app/admin/AdminDashboard.tsx, frontend/src/components/common/ChatRoom.tsx / DB변경점: 없음 (reports 테이블, users.suspended_until, users.suspension_type 컬럼은 기존 DB 준비 완료 상태)

[2026-03-27] CLAUDE.md 모듈형 라우터 리팩토링 — MCP 섹션 docs/system/mcp_guidelines.md 분리, PHASE 1~6 불릿포인트 압축, archive:history 명령어 추가, 92줄→63줄(32% 감소) / CLAUDE.md, docs/system/mcp_guidelines.md / DB변경 없음
[2026-03-27] 루트 디렉토리 제로 노이즈 정리 — MD 5개(docs/system/, history_archive/), JS 3개(scripts/) 이동, temp_pg_script/ → \_backups/ 격리, CLAUDE.md 경로 반영, archive_history.js HISTORY_PATH 수정 / CLAUDE.md, scripts/archive_history.js / DB변경 없음
[2026-03-27] 백업 자산 격리 — \_backups/ 생성 후 backup 관련 4개 항목 이동, .gitignore + .claudeignore + CLAUDE.md 3중 차단 계층 확장 / .gitignore, .claudeignore, CLAUDE.md / DB변경 없음
[2026-03-27] 개인 전용 폴더 구축 및 에이전트 접근 차단 — \_개인메모/ 생성, 개인 파일 2개 이동, .gitignore + .claudeignore 업데이트, CLAUDE.md 접근 금지 규칙 추가 / .gitignore, .claudeignore, CLAUDE.md / DB변경 없음
[2026-03-27] HISTORY.md 롤링 아카이브 스크립트 구현 — scripts/archive_history.js 신규 생성, 루트 package.json 신규 생성 (archive:history), 108줄 아카이빙 → docs/history_archive/2026-03_history.md / DB변경 없음
[2026-03-27] 아키텍처 방향성 전환 — Vercel 이전 계획 폐기 + Cloudflare Native 확정 + SMS OTP 도입 공식화 / docs/system_architecture.md, docs/nextjs_frontend.md / DB변경 없음
[2026-03-27] CLAUDE.md MCP 도구 활용 원칙 섹션 추가 — 5대 MCP 서버(supabase-postgres/cloudflare/git/memory/stitch) 활용 원칙 명문화 / CLAUDE.md / DB변경 없음
[2026-03-27] supabase-postgres MCP 서버 크래시 복구 — command/args 구조 오류(전체 명령줄이 command 단일 문자열로 잘못 저장됨) 진단 및 자동 교정, .claude.json.bak 백업 후 command="npx"+args 배열 분리 구조로 업데이트 / DB변경 없음
[2026-03-27] Cloudflare MCP 서버 크래시 복구 — .claude.json args에 "run" + account_id 추가로 stdio 대기 정상화 + CLAUDE.md 인프라 정책 업데이트(Cloudflare 금지→엣지 리소스 활용 승인) / DB변경 없음

[2026-03-31] 랜딩 페이지 재디자인 — Stitch 다크 변수 시스템 → 라이트 명시적 색상 전환, #ff88b5/#a68cff 핑크/퍼플 → #0020A0 네이비, bg-background → bg-[#F8F9FA], 히어로 bg-[#0020A0] 솔리드 네이비, 카드 rounded-2xl 다크 → rounded-lg border-gray-200 라이트, 카테고리 아이콘 색상 다양화 / frontend/src/app/page.tsx / DB변경 없음
[2026-03-31] 환불정책 링크 경로 수정 — /legal/REFUND → /support/customer/refund (GlobalFooter, profile/page.tsx ×2) / DB변경 없음 (legal_documents REFUND row 삭제는 디렉터 직접 실행 필요)
[2026-03-31] 환불정책 CMS 경로 불일치 버그 수정 — admin legal_documents 드롭다운에 REFUND 옵션 추가, 목록 라벨에 "Refund Policy" 케이스 추가 / frontend/src/app/admin/page.tsx / DB변경 없음 (데이터 마이그레이션은 디렉터 직접 실행 필요)
[2026-03-31] 모달 하단 네비 위 가두기 — CustomerQuotesClient 3개 모달(리뷰/My Request/취소확인) max-h-[90vh|80vh] → max-h-[calc(100vh-72px)], ProProfileDetailModal overlay pb-[72px] 추가 + 내부박스 max-h-[calc(100vh-72px)] / CustomerQuotesClient.tsx, ProProfileDetailModal.tsx / DB변경 없음
[2026-03-31] /quotes/received "My Request" 모달 Close 버튼 항상 노출 — 외부 div overflow-y-auto 제거, flex flex-col 구조로 변경, 본문만 flex-1 overflow-y-auto, 헤더·푸터 flex-none 고정 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-31] /request 페이지 Stitch Sapphire 디자인 적용 — 헤더(Manrope/ambient-shadow/h-16), depth1 카드(w-14 아이콘/Sapphire shadow/그룹호버), Pro Verification 배너 추가, #D32D7D→#0020a0 전체 교체 / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-31] Chat Room 헤더 아이콘 버튼 압축 — "Quote/Request Details" 텍스트 제거, 32×32 description/priority_high 아이콘 버튼으로 교체, gap-[6px], 클릭 이벤트 유지 / frontend/src/app/chat/[room_id]/page.tsx / DB변경 없음
[2026-03-31] /chat 페이지 Stitch Sapphire Ledger 디자인 적용 — fixed 헤더(Manrope/햄버거/wallet/notifications), 검색바(animated underline), 채팅 카드(ambient-shadow/ring/uppercase badge), FAB(add_comment) 추가 / frontend/src/app/chat/page.tsx, messages/en.json, messages/ko.json / DB변경 없음
[2026-03-31] Quote Details 모달 날짜/시간 영어 형식 변환 — toLocaleString([]→"en-US") + year 추가 + hour12:true → "Mar 30, 2026, 10:52 PM" / frontend/src/components/customer/QuoteDetailModal.tsx / DB변경 없음
[2026-03-31] Quote Details 모달 레이아웃 개선 — PROPOSED AMOUNT 섹션 p-5→py-3 px-5 패딩 축소; 하단 sticky 노란 CTA 버튼 바 완전 제거 / frontend/src/components/customer/QuoteDetailModal.tsx / DB변경 없음
[2026-03-31] /quotes/received 한글 텍스트·날짜/시간 영어 형식 변환 — "전문가"→"Pro", {proName}님→{proName} ×2, toLocaleDateString→en-US short ×2, toLocaleTimeString→en-US hour12:true ×1 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-31] /quotes/received 카드 Closes in 텍스트 누락 수정 — 하드코딩 ⏱ 를 t("customerQuotes.timeLeft")로 교체 (EN: "⏳ Closes in ", KO: "⏳ 마감까지 "); 계산 로직 변경 없음 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-31] /quotes/received 카드 마감시간 위치 개선 — "Closes in Xh Ym"을 날짜 행 grid에서 제거하고 배지(Recruiting Quotes) 바로 아래로 이동; 배지 래퍼를 flex-col div로 변경, isExpired 조건으로 만료 시 미표시 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-31] /quotes/received 페이지 Stitch "Requests & Quotes (Sapphire Ledger)" 디자인 적용 — bg-[#f7f9fc]; 탭 pill→underline 네비; 카드 shadow-[0_32px_32px_rgba(0,15,93,0.06)]+border-[#c5c5d6]/10; ID 레이블(#로 시작); status badge bg-[#c2c9fe]/[#ffdad3]/[#e0e3e6]+Material Symbols 아이콘; info 그리드(location_on/groups/calendar_today/schedule); ViewMyRequest 버튼 primary CTA(bg-[#0020a0]); quote count bar 제거; 고수 배지 Stitch 색상; ACCEPTED 뱃지 handshake 아이콘; Discovery Banner(indigo-900); i18n bannerTitle/bannerDesc 추가; 비즈니스 로직 전량 보존 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx, messages/en.json, messages/ko.json / DB변경 없음
[2026-03-31] /support/inquiry 스크롤바 숨김 처리 — 페이지 마운트 시 <style> 주입(scrollbar-width:none / ::-webkit-scrollbar display:none), 언마운트 시 제거 → 다른 페이지 영향 없음 / frontend/src/app/support/inquiry/page.tsx / DB변경 없음
[2026-03-31] /support/inquiry 히어로 SVG 아이콘 재정비 — support_agent 배지(absolute 파란 사각형) 삭제; SVG 파란 body ellipse 제거; 마이크 끝 파란점(circle fill=#0020a0) 제거; 얼굴 y좌표 상향 조정으로 헤드셋 캐릭터 비율 개선 / frontend/src/app/support/inquiry/page.tsx / DB변경 없음
[2026-03-31] /support/inquiry 피드백 UI 보정 — 히어로 이미지 실사진→인라인 SVG 헤드셋 캐릭터; 인풋 underline→전체 border(border-[#c5c5d6] rounded-lg); Attach Photos 레이블 텍스트 크기 통일(11px); Add버튼 grid-cols-4+gap-3, 레이블 "Add"로 단순화 / frontend/src/app/support/inquiry/page.tsx / DB변경 없음
[2026-03-31] /support/inquiry 페이지 Stitch "1:1 Support Redesign" 사파이어 테마 적용 — 배경 bg-[#f7f9fc]; 헤더 glass-header(backdrop-blur); 탭 pill→underline(active-pill after 바); 폼 인풋 박스형→언더라인형(bg-[#f2f4f7] border-b-2 rounded-t-lg); 레이블 uppercase tracking-widest; 히어로 이미지 border-4+support_agent 배지; 제출버튼 bg-[#0020a0] rounded-xl; admin reply 박스 사파이어 tint; 색상 전체 핑크→사파이어(#001269/#0020a0); 비즈니스 로직 전량 보존 / frontend/src/app/support/inquiry/page.tsx / DB변경 없음
[2026-03-31] Pro Requests "Quote already sent" 배지 이모지 제거 및 SVG 체크 아이콘 교체 — <span>✅</span> → inline SVG(checkmark); i18n en.json/ko.json proRequestList.alreadySent 이모지 제거 / frontend/src/app/pro/requests/ProRequestListClient.tsx, messages/en.json, messages/ko.json / DB변경 없음
[2026-03-31] /profile 페이지 Stitch "Profile & Support (Added Services)" 라이트 테마 적용 — ProfileHeader(editorial-shadow 카드, 아바타 링, 세팅 패널 bottom-border 인풋), CustomerProfile(divide 리스트, 전화번호 인풋, 리뷰 링크), ProProfile(toggle+뱃지+바텀보더인풋+서비스칩+저장버튼), CustomerSupportSection(no-border shadow 카드, 아이콘 no-circle, slate-50 hover, Sapphire 셰브론), CUSTOMER/PRO 경로 헤더+배경+Invite Banner+로그아웃/탈퇴/법적 링크; 비즈니스 로직 전량 보존 / frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-31] /notifications 페이지 Stitch "Notifications Redesign (Sapphire Ledger)" 라이트 테마 적용 — bg-white→bg-[#f7f9fc]; 헤더 slate-200/50+shadow-sm; 빈 상태 rounded-3xl gradient 벨 아이콘(#0020a0→#001269)+스켈레톤 미리보기+새로고침 버튼; 알림 카드 border-[#c5c5d6]/bg-white(읽음), bg-[#001269]/5(안읽음); 배경 그라디언트 장식 2개; i18n refresh 키 추가; 비즈니스 로직 전량 보존 / frontend/src/app/notifications/page.tsx, messages/en.json, messages/ko.json / DB변경 없음
[2026-03-31] /pro/wallet Referral Banner 아이콘 SVG 교체 — Material Symbols text-[160px] 미적용 문제 → inline SVG 140×140 gift 아이콘으로 교체, opacity-20 우측 중앙 고정 / frontend/src/app/pro/wallet/page.tsx / DB변경 없음
[2026-03-31] /pro/wallet 디자인 2차 미세조정 — Top-up 버튼 SVG 아이콘(add_circle filled)+max-w-[300px] 폭 제한; Referral Banner redeem 아이콘 w-32→w-48/text-96→text-160 대폭 확대+수직 중앙 정렬; 루트 div font-body(Manrope) 추가로 전체 폰트 통일 / frontend/src/app/pro/wallet/page.tsx / DB변경 없음
[2026-03-30] /pro/wallet 이미지 피드백 반영 — 폰트 font-headline 적용; Credits 글자 크기 통일(text-5xl); Top-up 버튼 add_circle 아이콘 추가; Credit Summary 섹션 Referral Banner 위로 이동; ledgerTitle "Credit History"→"History"; 날짜 en-US 영어 표기; Referral Banner redeem 아이콘+Send Invite 버튼 추가 / frontend/src/app/pro/wallet/page.tsx, messages/en.json / DB변경 없음
[2026-03-30] /pro/wallet Stitch "Credit Management (Fixed Filters)" 라이트 테마 적용 — bg-white→bg-[#f7f9fc]; Hero CTA 그라디언트→솔리드 #0020A0; 보너스 뱃지 c2c9fe/20; Referral Banner bg-[#c2c9fe]/30+아이콘 #0020A0; Credit Summary bento 2-col 그리드(shadow ambient-lift); 필터 rounded-full→rounded-lg 개별 버튼; 거래 아이템 indigo-50 아이콘 bg+border; 모달 그라디언트→솔리드; 비즈니스 로직 전량 보존 / frontend/src/app/pro/wallet/page.tsx / DB변경 없음
[2026-03-29] /referral 페이지 Stitch Dark Pulse 전면 적용 — light(bg-gray-50/white) → Dark Pulse 테마; 추천코드 히어로(gradient glow 카드, 핑크+Copy/Share 버튼), 보상 벤토 그리드(pink border-l, total/pending), 추천 리스트(다크 카드), 쿠폰 티켓(notch 이펙트), 쿠폰 등록(PRO), 배너(horizontal scroll), How It Works 아코디언, 법적 고지 다크화; 비즈니스 로직 전량 보존 / frontend/src/app/referral/page.tsx / DB변경 없음
[2026-03-29] /pro/wallet 페이지 Stitch Dark Pulse 전면 적용 — light(bg-gray-50/white) → Dark Pulse 테마; Balance Hero(핑크 gradient 버튼), Referral Bento 카드(보라 glow), 요약 카드(horizontal scroll, green/red border-l), 히스토리 아이템(아이콘 원형+dark bg), 필터 탭(pill), 모달 전체 다크화; 비즈니스 로직 전량 보존; 상단/하단 네비 ClientLayout 유지 / frontend/src/app/pro/wallet/page.tsx / DB변경 없음
[2026-03-29] 지갑 아이콘 active 색상 제거 — PC(PCTopNav) + 모바일(ClientLayout) 지갑 아이콘 active 색상 구분 없애고 벨 아이콘과 동일한 기본색(white/50, white/70)으로 통일 / frontend/src/components/common/PCTopNav.tsx, frontend/src/app/ClientLayout.tsx / DB변경 없음
[2026-03-29] ClientLayout 모바일 헤더 지갑 아이콘 추가 — 알림 벨 왼쪽에 account_balance_wallet 버튼 삽입(isProUser 조건, 아이콘 전용); /pro/wallet 라우팅; currentPath 기반 active 상태(text-[#ff88b5]+FILL 1); aria-label pcTopNav.wallet 활용 / frontend/src/app/ClientLayout.tsx / DB변경 없음
[2026-03-29] PCTopNav 지갑·알림 아이콘 라벨 추가 — 아이콘 단독→flex(아이콘+라벨) 패턴 통일; active 상태 text-[#ff88b5]+FILL 1 적용; 알림은 unreadCount>0일 때도 FILL 1; i18n 수정 없음 / frontend/src/components/common/PCTopNav.tsx / DB변경 없음
[2026-03-29] PCTopNav 지갑 아이콘 추가 — 알림 아이콘 왼쪽에 account_balance_wallet 버튼 삽입(PRO 전용, navState.isProUser 조건); /pro/wallet 라우팅; pcTopNav.wallet aria-label 활용; i18n 추가 없음(키 기존 존재) / frontend/src/components/common/PCTopNav.tsx / DB변경 없음
[2026-03-29] Archive 배너 Stitch 디자인 반영 — 단순 텍스트→lightbulb material icon + 왼쪽 핑크 accent border(border-l 3px #ff6ea9) + dark glass 카드 구조로 교체; archiveBanner i18n 이모지 제거(en/ko) / frontend/src/app/pro/requests/ProRequestListClient.tsx, messages/en.json, ko.json / DB변경 없음
[2026-03-29] Archive empty state Stitch 디자인 반영 — inventory_2 아이콘+glass card(#ff6ea9 glow)+noArchived 제목+noArchivedSubtext 서브텍스트 구조로 교체; noArchivedSubtext i18n 키 추가(en/ko) / frontend/src/app/pro/requests/ProRequestListClient.tsx, messages/en.json, ko.json / DB변경 없음
[2026-03-29] ProRequestListClient Stitch Dark Pulse 테마 전면 적용 — bg-[#0f0d13] 배경, pill 토글(#211e26 wrapper/#ff88b5 active), glass-panel 카드(backdrop-blur+border-white/10), 빈 상태(assignment_late 아이콘 -rotate-6+장식 glow+bolt/history 부동카드+Refresh Feed 버튼), 상태 배지/버튼 다크 팔레트 전환; emptyTitle/emptySubtext/refreshFeed i18n 키 추가 / frontend/src/app/pro/requests/ProRequestListClient.tsx, messages/en.json, ko.json / DB변경 없음
[2026-03-29] CustomerQuotesClient empty state 아이콘 확대 — 원형 w-20→w-28/opacity 30→40, 내부박스 w-14→w-20+shadow-lg, SVG 28→48px/strokeWidth 1.5→1.2/opacity 0.5→0.7, 점선 패턴→긴 가로줄 2개(M9 12h6,M9 16h6) / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-29] CustomerQuotesClient empty state 최종 확정 — 아이콘 구조(w-14 h-14 내부, 28px SVG, opacity 0.5) 교체; CTA 버튼 ⊕ 아이콘+createNewRequest i18n 키 적용; en/ko.json에 createNewRequest 키 추가; tsc 컴파일 에러 없음 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx, frontend/messages/en.json, ko.json / DB변경 없음
[2026-03-29] lucide-react 미설치 hotfix — ClipboardList import 제거 → 인라인 SVG 교체 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx / DB변경 없음
[2026-03-29] CustomerQuotesClient IN_PROGRESS empty state 리디자인 — ClipboardList 아이콘+헤딩+서브텍스트+CTA버튼+텍스트링크 구조로 교체; i18n 키 2개 추가(noActiveRequests, browseProfessionals); 외부컨테이너 p-4→p-6 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx, frontend/messages/en.json, ko.json / DB변경 없음
[2026-03-29] CustomerQuotesClient 다크 에디토리얼 UI 전면 적용 — Stitch 디자인(#0f0d13/#ff88b5/#a68cff/#b5ffc2) 팔레트로 전체 UI 교체; 탭바·카드·빈 상태·뱃지·버튼·3개 모달(리뷰/요청보기/취소확인) 다크화; page.tsx 배경도 bg-[#0f0d13]로 통일; 비즈니스 로직 전량 보존 / frontend/src/app/quotes/received/CustomerQuotesClient.tsx, page.tsx / DB변경 없음
[2026-03-28] ClientLayout 로그인 내부 페이지 전체 다크 배경 적용 — isInternalPage(!!userId&&!isAdminPage&&!isLandingPage) 조건 추가; rootContainerClasses+rightPanelClasses bg-white→bg-[#0f0d13] 조건부 전환; 랜딩/어드민 무영향 / frontend/src/app/ClientLayout.tsx / DB변경 없음
[2026-03-28] Profile 페이지 화살표 크기 통일 + PRO 배경 + 카드 너비 통일 — 1:1 Support ›(text-sm)→chevron_right material-symbols text-[20px]; PRO main bg-[#0f0d13] 추가; ProfileHeader/CustomerProfile/ProProfile/CustomerSupportSection 호출부 px-4 래퍼 추가(Invite&Earn과 동일 너비) / frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-28] Profile 페이지 PC 배경 다크 통일 + View History 제거 — CUSTOMER+PRO main에 bg-[#0f0d13] 추가(ClientLayout bg-white 오버라이드), 1:1 Support inquiryHistory span 완전 제거(›만 유지) / frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-28] Profile 페이지 CustomerSupport+하단 레이아웃 리디자인 — CustomerSupportSection: 드롭다운▼→아이콘(bg원형)+텍스트+›화살표 방식, getCatIcon 매핑 함수 추가, 펼침로직 보존; Invite & Earn: Send Invite 버튼(#ff88b5) 추가+설명 텍스트 변경; 순서변경: Invite&Earn→로그아웃|탈퇴(가로flex)→법적링크; CUSTOMER+PRO 동일 적용 / frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-28] Profile 페이지 Stitch 다크 테마 전면 적용 — CUSTOMER+PRO 공통: bg-[#0f0d13] 배경, #ff88b5/#a68cff/#b5ffc2 팔레트, 섹션헤더 uppercase pink, Invite & Earn 그라디언트 배너, ProfileHeader/CustomerProfile/ProProfile/CustomerSupportSection 컴포넌트 전체 다크화, 비즈니스 로직 100% 보존 / frontend/src/app/profile/page.tsx / DB변경 없음
[2026-03-28] 모바일 알림 헤더 + 홈 네비 + 로그인 상태 헤더 수정 — pcTopNav.home 번역키 추가(en/ko), NavStateContext에 isLoggedIn 추가, ClientLayout에 모바일 sticky 헤더(알림벨+언어전환) 추가, 로그인 시 홈(/) 하단 네비 표시, PCTopNav 랜딩 로그인 시 표시, page.tsx 로그인 시 랜딩 헤더 숨김+pt-20 제거 / en.json, ko.json, NavStateContext.tsx, ClientLayout.tsx, page.tsx / DB변경 없음
[2026-03-28] 하단 nav 6→4 축소 + PC 상단 알림 아이콘 + Profile Invite & Earn 항목 추가 — customerNav/proNav 4개로 축소(Home 추가, Request/Invite/Notifications/Wallet 제거), PCTopNav 4탭+notifications 벨 아이콘, profile/page.tsx CUSTOMER+PRO 섹션에 Invite & Earn → /referral 링크 카드 추가 / ClientLayout.tsx, PCTopNav.tsx, profile/page.tsx / DB변경 없음
[2026-03-28] /request 헤더 요소 삭제 + 카테고리 카드 독립 카드화 — ← 뒤로가기 버튼·HiddenPro 배지·Hidden AI 라벨(history+active 모두) 삭제, depth1 외부 컨테이너 제거, 각 카드 bg-[#211e26] rounded-xl border-white/10 독립 카드로 전환, gap-3 / DynamicRequestForm.tsx / DB변경 없음
[2026-03-28] /request 히어로 타이틀 스타일 + 카드 desc 업데이트 — depth1 질문 텍스트를 text-2xl/3xl bold 중앙정렬로 교체, 서브텍스트 추가, Moving & Cleaning / 이사/청소 desc → "Residential, commercial, and specialty cleaning" / DynamicRequestForm.tsx / DB변경 없음
[2026-03-28] PC 상단 네비게이션 이모지 → Material Symbols Outlined 교체 — customerItems/proItems icon 필드를 symbol 필드로 전환, 아이콘 렌더링을 material-symbols-outlined span으로 교체, active FILL 1/inactive FILL 0 적용 / PCTopNav.tsx / DB변경 없음
[2026-03-28] PC 상단 네비게이션 Stitch 다크 테마 통일 — bg-[#0f0d13] border-white/10, active text-[#ff88b5], inactive text-white/50, 뱃지 border 다크화 / PCTopNav.tsx / DB변경 없음
[2026-03-28] /request 카테고리 카드 영어 모드 아이콘+설명 미반영 수정 — DEPTH1_STITCH에 영어 키 6개 추가(Moving & Cleaning 등), 한국어 동작 보존 / DynamicRequestForm.tsx / DB변경 없음
[2026-03-28] /request 카테고리 카드 desc 수정 + 하단 nav Stitch 다크 스타일 적용 — 이사/청소 desc 교체, NAV_ICONS 맵 추가(Material Symbols), nav bg-[#1a1721] border-white/10, active text-[#ff88b5], inactive text-white/50, 뱃지 border 다크화 / DynamicRequestForm.tsx, ClientLayout.tsx / DB변경 없음
[2026-03-28] 전체 내부 페이지 BrandSidePanel 및 max-w-4xl 너비 제약 포괄 제거 — BrandSidePanel 완전 미렌더(import 제거), main 태그 max-w-4xl mx-auto 삭제, lg:overflow-y-auto custom-scrollbar는 유지 / frontend/src/app/ClientLayout.tsx / DB변경 없음
[2026-03-28] /request 페이지 좌측 사이드바 제거 및 폼 전체 너비 확장 — ClientLayout.tsx에서 isRequestForm 조건 추가: BrandSidePanel 비렌더, max-w-4xl 제약 제거 / frontend/src/app/ClientLayout.tsx / DB변경 없음
[2026-03-28] /request 페이지 Stitch 다크 디자인 적용 — DynamicRequestForm.tsx UI 레이어 전면 교체(비즈니스 로직 보존), depth1 카테고리 카드 UI, bg-[#0f0d13] 다크테마, #a68cff primary, #ff88b5 submit, 전화번호 모달 다크화 / frontend/src/components/customer/DynamicRequestForm.tsx / DB변경 없음
[2026-03-28] 서비스 카드 구조 변경 — 카드 내부 순서 [아이콘→제목→설명→태그]로 재배치, 하단 화살표 링크 삭제, 설명 text-sm text-gray-400 전문 표시 / frontend/src/app/page.tsx / DB변경 없음
[2026-03-28] 서비스 섹션 텍스트·링크 수정 — 섹션 타이틀/서브타이틀 하드코딩, "View All Services →" 링크 추가, categoryStitchUI에 title+desc 필드 추가하여 카드 6개 영문 하드코딩 / frontend/src/app/page.tsx / DB변경 없음
[2026-03-28] 히어로 섹션 텍스트·레이아웃 수정 — 타이틀 하드코딩("HiddenPro: Your Trusted Home Service"), 서브텍스트 교체, searchBtn 삭제, 전폭 CTA 버튼 추가("Get a Free Quote in 1 Minute"), 아바타 통계 "12k+ professionals active this week" 변경 / frontend/src/app/page.tsx / DB변경 없음
[2026-03-28] 메인 홈 화면 Stitch 디자인 교체 완료 — JSX return 블록 전체 교체 (비즈니스 로직 100% 보존), 섹션: Header/Hero/Explore Services/Live Reviews/HiddenPro Difference/Join as a Pro/Footer, Stitch 다크테마 색상+폰트+Material Symbols 적용 / frontend/src/app/page.tsx, tailwind.config.ts, layout.tsx, public/images/ / DB변경 없음
