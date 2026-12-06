# HiddenPro — 배포 전 필수 체크리스트 (DEPLOY_CHECKLIST.md)

> **문서 위치**: `DEPLOY_CHECKLIST.md` (프로젝트 루트)
> **최종 업데이트**: 2026-03-22
> **목적**: 런칭(Go-Live) 전 반드시 완료해야 하는 항목들을 추적. 현재 **절대 활성화 금지** 항목 포함.

> [!CAUTION]
> 아래 항목들은 **런칭 전까지 절대 활성화 금지**. 프로덕션 배포 시 아래 모든 항목을 완료 후 활성화해야 한다.

---

## 🚀 Go-Live Pending Checklist

### 보안 / 모니터링

- [ ] **Sentry 에러 트래킹 전면 연결 및 Key 주입**
  - `SENTRY_DSN` 환경 변수를 `.env.local` 및 Cloudflare/Vercel 대시보드에 설정
  - 에러 발생 시 Slack/이메일 알림 연동 확인

- [ ] **Supabase Rate Limit 전면 활성화 (DDoS 방어)**
  - Supabase 대시보드 → Auth → Rate Limits 설정 활성화
  - API 요청 Rate Limit 정책 적용 확인

- [ ] **이메일 가입 2FA (Confirm Email) 기능 ON**
  - Supabase 대시보드 → Auth → Email Confirmations → Enable 설정
  - 가입 플로우에서 이메일 인증 완료 전 서비스 접근 차단 확인

---

### 결제 / 정산 연동

- [ ] **PG 결제 연동 시 1:1 문의 폼에 "Transaction ID" 입력 필드 연동 확인**
  - `support/inquiry/page.tsx` — Transaction ID 입력 필드 추가
  - 결제 관련 문의 시 거래 ID 필수 입력 처리

- [ ] **PG 결제 연동 시 "Request Withdrawal" 버튼 복원**
  - 파일: `frontend/src/app/pro/wallet/page.tsx`
  - 현재 코드: `{false && (...)}` → `{true && (...)}` 또는 조건 제거
  - 출금 신청 플로우 전체 테스트 필수

---

### 배치 / 자동화

- [ ] **쿠폰 만료 자동 처리 배치 구축**
  - pg_cron 또는 Supabase Edge Function으로 구현:
    ```sql
    UPDATE coupons
    SET status = 'EXPIRED'
    WHERE status = 'ACTIVE'
      AND expires_at < NOW();
    ```
  - 실행 주기: 매일 00:00 UTC 권장
  - 처리 결과 로깅 확인

---

### 법무 / 정책

- [ ] **이용약관(Terms of Service)에 추천 프로그램 참여 조항 추가**
  - 파일: `frontend/src/app/legal/[type]/page.tsx` (또는 해당 경로)
  - 추천 보상 지급 조건, 어뷰징 시 보상 회수 정책 명시

- [ ] **DTI 허가번호 실제 번호로 교체**
  - 현재 값: `FTEB-XXXXX` (플레이스홀더)
  - 교체 대상: 이용약관 및 관련 모든 법무 문서
  - DTI(Department of Trade and Industry) 허가 취득 후 실제 번호 기입

---

## 📋 Pre-Launch 진행 순서 (권장)

```
1단계: 보안 기반 강화
   → Sentry 연결 → Rate Limit → 이메일 2FA

2단계: 결제 시스템 연동
   → PG사 결제 연동 → Transaction ID 필드 → 출금 버튼 복원

3단계: 자동화 배치
   → 쿠폰 만료 배치 → pg_cron 등록 → 테스트 확인

4단계: 법무 정책 완료
   → 이용약관 업데이트 → DTI 번호 교체
   → 법무팀 최종 검토

5단계: 스테이징 → 프로덕션 배포
   → 전체 기능 회귀 테스트 → 모니터링 대시보드 확인
```

---

## ✅ 완료 시 체크 기준

각 항목 완료 후 아래 형식으로 이 파일에 기록:

```
- [x] 항목명 — 완료일: YYYY-MM-DD / 담당자: 디렉터님 / 확인: ___
```

---

## 📌 관련 문서

- [`SYNC_STATE.md`](./SYNC_STATE.md) — 현재 프로젝트 상태 및 워크플로우
- [`docs/supabase_schema.md`](./docs/supabase_schema.md) — DB 스키마 및 RLS 정책
- [`docs/abuse_prevention.md`](./docs/abuse_prevention.md) — 어뷰징 방지 및 쿠폰 정책

---

## [Pending] 식별된 기술 부채 및 보안 취약점 (추후 작업)

- [ ] [Security: 치명적] `src/app/admin/page.tsx`, `src/app/referral/page.tsx`, `src/app/support/inquiry/page.tsx` 내의 레거시 `getSession()` 호출을 `getUser()` 기반의 서버 측 토큰 검증 로직으로 전면 교체 (※ `src/middleware.ts`의 로컬 파싱 로직은 CCU 방어 목적으로 유지할 것)
- [ ] [Tech Debt: 높음] UI 컴포넌트 내 약 1,400여 건의 한국어 하드코딩 문자열을 `useTranslations` 훅과 언어 파일(en.json/ko.json)로 교체하는 도메인 분할 리팩토링 진행
- [ ] [Performance: 검사 중] 백엔드/프론트엔드 내 `Promise.all` 루프 호출 등 잠재적인 N+1 쿼리 유발 로직 정밀 추적 및 JOIN/RPC 구조로의 최적화 전환
- [ ] [Security: 치명적] `src/app/admin/page.tsx`, `src/app/referral/page.tsx`, `src/app/support/inquiry/page.tsx` 내 레거시 `getSession()` 호출을 `getUser()` 기반 서버 측 토큰 검증 로직으로 전면 교체 (단, `src/middleware.ts`는 로컬 파싱 목적이므로 유지)
- [ ] [Architecture: 높음] `api/admin/promote/route.ts` 및 테스트 스크립트 등에 잔존하는 레거시 `@supabase/supabase-js`의 `createClient` 호출을 `@supabase/ssr` 기반 클라이언트로 마이그레이션
- [ ] [Tech Debt: 높음] 약 1,400여 건의 UI 텍스트 하드코딩을 `useTranslations` 훅과 언어 파일(en.json/ko.json)로 교체하는 도메인 분할 i18n 리팩토링 진행
- [ ] [Backend/DB: 정밀 검증] 1방향 리뷰 작성 권한이 프론트엔드 UI뿐만 아니라, DB RLS 정책 상에서도 채팅방 상태가 `MATCHED`일 때만 가능하도록 완벽히 닫혀 있는지 백엔드 교차 검증 및 보완
- [ ] [Backend/DB: 정밀 검증] 3-15-0 규칙(요청서당 최대 견적 5개 제한)이 DB RPC 함수(`send_quote_and_deduct_cash` 등) 내부에서 `COUNT(*)` 및 트랜잭션으로 원자적 차단되고 있는지 백엔드 교차 검증 및 보완

### 2026-09-28 웹 리뉴얼 검증

- [x] Next.js 15.5.26 타입 검사·린트 오류 검사·로컬 프로덕션 빌드
- [x] 새 메인 이미지 실제 로딩 및 390px 모바일 / 820px 태블릿 탐색 확인
- [x] 비인증 관리자 승급 API 요청 401 차단 확인
- [ ] 기존 middleware 세션/역할 신뢰 및 fail-open 보안 검토 후 수정
- [ ] 로그인 고객·PRO·관리자 실계정 회귀 및 결제/견적/채팅 흐름 검증
- [x] Cloudflare 배포 어댑터 호환성 및 실제 운영 배포 — 2026-10-01 / fdb5e14 / hidden-pro.com 주요 경로·새 이미지·로그인 UI 확인
- [ ] 네트워크 정상 환경에서 npm audit 재실행

### 2026-12-06 검색 개선 1단계 (서비스 공개 페이지)

- [x] 운영 기준(fdb5e14) 분리 worktree에서 typecheck·lint·프로덕션 빌드 통과
- [x] Cloudflare 미리보기(seo-services-2026-12-06): /services·소개 16개 200, 없는 slug 404, canonical·noindex·한국어 쿠키, 375px 가로 넘침 없음, 요청서 미리 채우기(분야→서비스→세부 자동 진행)
- [x] 운영 배포 — 2026-12-06 / main a10cdd0 / hidden-pro.com 신규·기존 공개 경로 200, sitemap 22개 URL, 관리자 승급 API 비인증 401 유지
- [x] Google Search Console 도메인 속성 `hidden-pro.com` 등록(Cloudflare DNS TXT `google-site-verification` 확인, 이 TXT 기록은 삭제 금지) 및 `https://hidden-pro.com/sitemap.xml` 제출 — 2026-12-06 / 상태 성공, 발견 페이지 22개
- [ ] Search Console URL 검사로 서비스 소개 16개 색인 생성 요청(하루 한도 고려해 나눠서)
  - [x] 1차 9개 — 2026-12-06 / "색인 생성 요청됨" 확인: /services, aircon-cleaning, aircon-repair, house-cleaning, move-in-cleaning, pest-control, house-moving, plumbing-repair, drain-unclogging (10번째에서 일일 할당량 초과)
  - [x] 2차 1개 — 2026-12-06 / electrical-wiring "색인 생성 요청됨" (다음 appliance-repair에서 다시 할당량 초과)
  - [ ] 3차 7개(2026-12-07 이후): appliance-repair, painting, condo-interior, event-photo-video, party-catering, bir-tax-bookkeeping, business-registration (예약 작업 `hiddenpro-index-requests-3`, 2026-12-07 09:00 KST 자동 실행)
- [x] 2단계(모바일 디자인 개편 후): 루트 layout `metadataBase`·홈/요청서 canonical, 푸터·메인에서 `/services` 링크 — 2026-12-06 main ab8f6a9
- [x] 작업 브랜치(codex/website-refresh-2026-09-28)를 main에 합치기 전 `origin/main`(a10cdd0) 먼저 병합
- [ ] 관리자에서 서비스 추가·수정·비활성화 시 `node scripts/generate_seo_catalog.mjs` 재실행 후 배포
- [ ] 모바일 개편 1단계 운영 반영 후 고객·고수 실계정으로 로그인해 휴대폰 상단바(알림·지갑)·하단 탭(받은 견적·받은 요청 배지) 확인
- [ ] 모바일 개편 1단계와 함께 나간 2026-10-01 작업(무료 견적 모드·관리자 개편) 운영 화면 확인

### 2026-12-06 화면 번역 보완 1~3순위

- [x] 운영 기준(df951bb) 분리 worktree 브랜치 `i18n-gaps-2026-12-06`에서 typecheck·lint(새 경고 없음)·프로덕션 빌드 통과, en/ko 키 874개 일치
- [x] 관리자 본 화면 변경분 AST 비교: 글자 외 구조 차이는 의도한 4곳(formatRelativeTime 언어 인자, AdminReferralTab locale prop, 한국어 조사 2곳)뿐, 비교·조회·value 문자열 개수 동일
- [x] Cloudflare 미리보기: 고객지원 문서 화면 영/한 전환(제목줄·안내 문서 라벨·없는 문서 안내), 390px 가로 넘침 없음, 관리자 승급 API 비인증 401
- [x] 운영 배포 — 2026-12-06 / main de17c91
- [ ] 디렉터 확인(로그인 필요): 한국어로 추천 화면(`/referral`)·고수 지갑 초대 배너에 키 이름 대신 한국어가 나오는지, 관리자 화면 언어 버튼으로 견적·리뷰·설정·CMS·문의·출금·감사 로그·추천 탭·고수 상세 창이 한/영으로 바뀌는지, PC 상단 관리자 PIN 창
- [ ] 작업 브랜치(codex/website-refresh-2026-09-28)를 main에 올리기 전 `origin/main`(de17c91) 병합 — 2026-12-06 확인 시 충돌 없음
- [ ] (4순위·별도 계획) 알림 문구를 받는 사람 언어로 — DB 변경 필요
- [ ] (5순위·디자인 개편 후) 요청서 세부 질문 약 660개 한국어
- [ ] 고객지원 문서 본문 8개가 한국어로만 되어 있음(영어 사용자에게도 한국어) — 영어 본문 작성 또는 언어별 본문 칸 추가. `/support/intro/company` 본문은 "중요내용 적용할것…"으로 시작하는 내부 메모로 보임 → 공개 여부 디렉터 확인

### 2026-12-06 모바일 앱형 디자인 개편 2~4단계

- [x] 2단계 고객 화면·3단계 고수 화면·4단계 약관/문의/404 운영 반영 — main ab8f6a9 (1단계는 df951bb)
- [x] 로그인 화면 375px 측정(고객 bapzocs·고수 bapzocs 전환 후): 작은 글씨 0·작은 버튼 0·가로 넘침 0, 1280px 넘침 0
- [x] Supabase Auth Redirect URLs에 `https://*.hiddenpro.pages.dev/**` 추가(미리보기 로그인용, Site URL 그대로)
- [x] 데이터가 있어야 보이는 화면(견적 카드·견적 상세 창·고수 견적 보내기·채팅방) 375px 재측정 — 2026-12-06 시험 데이터로 측정, 고친 것 main b678126, 시험 데이터 삭제(`database/20261206_test_flow_cleanup.sql`)
- [ ] 출시 전 테스트 고수 `bapzocs@gmail.com` 원복 여부 결정 (`database/20261206_test_pro_bapzocs.sql` 되돌리기)

### 2026-12-06 고객지원 문서·약관 영어 본문

- [x] 운영 기준 분리 worktree 브랜치 `docs-english-2026-12-06`에서 typecheck·lint(새 경고 없음)·프로덕션 빌드 통과, en/ko 키 877개 일치
- [x] 고객지원 문서·약관·사업자 정보 화면 서버 렌더(본문이 HTML에 포함), 문서별 title·description·canonical, 회사 소개·한 줄 문서 noindex, 없는 문서 404, 390px 가로 넘침 없음 — 미리보기·운영 확인
- [x] 운영 배포 — 2026-12-06 / main 00aaf86 / 문서 화면·/·/services·/request 200, sitemap 26개 URL, 관리자 승급 API 비인증 401
- [x] **디렉터 SQL 실행:** `database/20261206_docs_english.sql` (Supabase SQL Editor에서 파일 전체 실행 → 마지막 확인 표에서 회사 소개만 영어 본문 비어 있으면 정상). 되돌리기 `database/rollback/20261206_docs_english_rollback.sql` — 2026-12-06 디렉터 위임으로 에이전트가 SQL Editor에서 실행, 확인 표 14행 정상
- [ ] SQL 실행 후 확인: 영어로 `/legal/TERMS`·`/support/customer/refund` 영어 본문, 한국어로 한국어 본문·한국어 제목, 프로필 도움말 목록 제목, 관리자 고객지원 페이지·법적 문서 편집에 영어 칸 표시·저장
  - [x] 공개 화면 확인(2026-12-06): 약관·환불 정책·사업자 정보·고객지원 문서가 영어 쿠키에서 영어 본문·영어 제목, 한국어 쿠키에서 한국어 본문·한국어 제목
  - [ ] 남은 확인(로그인 필요): 프로필 도움말 목록 제목, 관리자 화면의 영어 칸 표시·저장
- [x] 문서 내용 문제 정리(빈칸·DPO 연락처·서로 다른 내용·내부 메모 공개) — `docs/current/doc-content-issues-2026-12-06.md` — 2026-12-06 아래 "고객지원 문서 내용 정리" 섹션으로 처리, 실제 회사 정보 빈칸만 남김
- [ ] 약관·환불 정책 영어판 필리핀 법률 전문가 검토, 영어판 기준본 문장 추가 여부 결정
- [ ] Search Console URL 검사로 문서 4개 색인 생성 요청(SQL 실행 후): /support/customer/refund, /support/faq/general, /support/customer/guide, /support/pro/guide
  - 예약: 2026-12-08 09:00 예약 작업 `hiddenpro-index-requests-docs`(12-07은 서비스 페이지 7개 예약으로 하루 한도 사용)

### 2026-12-06 고객지원 문서 내용 정리 (DB 데이터만 변경, 화면 코드 변경 없음)

- [x] 고객 이용 가이드·고수 이용 가이드·자주 묻는 질문을 실제 화면·코드·운영 DB 기준으로 다시 씀(한국어·영어) — 로그인 수단(Google·Facebook), 서비스 확정은 고객이 함, 무료 견적 기간·하루 한도, 출금 신청 미운영, 추천 프로그램 미운영, 리뷰 1건·수정 불가, 알림 설정 없음, 1:1 문의 분야·한도, 운영 시간(필리핀 시간). 마크다운 기호·붙은 표 없이 일반 글로 정리
- [x] 회사 소개(`/support/intro/company`, 내부 메모 본문) 숨김(is_active=false) → 운영 404 확인
- [x] 개인정보처리방침 끝 "추가 권장 사항"(작성 메모) 블록 삭제(한국어·영어). 조항은 변경 없음
- [x] 실행: `database/20261206_docs_content_fix.sql` (2026-12-06 에이전트가 SQL Editor에서 실행) / 되돌리기 `database/rollback/20261206_docs_content_fix_rollback.sql`(실행 직전 원문 그대로)
- [x] 운영 확인: 세 문서 한국어·영어 새 본문·검색 설명, 약관·환불 정책·사업자 정보·신뢰·인증 문서는 그대로
- [ ] **실제 회사 정보 반영(디렉터 제공 후):** 회사 정식 이름(HiddenPro Philippines Inc. / HiddenPro Online Services 중 확정), SEC 등록번호, TIN, DTI, 사업장 주소, 대표자, 대표 전화, DPO 이름·전화, 위탁 업체(SMS·이메일·고객센터), 연락 이메일(support@·dpo@·help@hiddenpro.ph — 사이트 주소는 hidden-pro.com이라 메일함 실제 사용 여부 확인) → 개인정보처리방침·이용약관·환불 정책·사업자 정보 한국어·영어 칸
- [ ] 결제 및 환불 정책 제8조 "견적 1건 400 Credits"가 현재 설정(quote_cost 10, 무료 견적 모드)과 다름 — 유료 전환 전 정책 개정(시행 7일 전, 불리한 변경 30일 전 공지) 필요
- [ ] 출금 기능을 열기 전: 숨겨진 출금 창은 은행 계좌 입력인데 정책 제18조는 GCash·Maya 본인 명의 — 둘 중 하나로 맞추기
- [ ] Search Console 색인 생성 요청: 내용이 바뀐 /support/customer/guide·/support/pro/guide·/support/faq/general (위 문서 4개 항목과 같은 URL, 하루 약 10건 한도)

### 2026-12-07 출시 전 전체 기능 시험·보안·개인정보 보호

- [x] 보안 강화 SQL 실행·검증 — `database/20261206_security_hardening.sql` (users RLS 를 app_metadata·DB 역할 기준으로, 관리자 RPC 직원 확인, 결제·매칭·취소 RPC 본인 확인, 채팅·후기·저장소 정책, 알림 DB 트리거, 요청 정규화·만료 cron, 인덱스 16개). 가짜 관리자·남의 요청 취소·알림 위조 차단 확인
- [x] 고수 평점 트리거 수정 — `database/20261206_fix_pro_rating.sql` (후기를 써도 평점이 안 바뀌던 문제)
- [x] 개인정보 칸 보호 — `database/20261207_privacy_step1_add.sql` → 화면 배포(main 6415f77·37c17e4) → `database/20261207_privacy_step2_restrict.sql`. 고객·고수 세션으로 막힘(403)·열림(200)·화면 이름 표시·본인 프로필 저장(204) 확인
- [x] 시험 데이터 삭제 — `database/20261207_full_test_cleanup.sql` (되돌리기 파일에 원본 행 보관)
- [ ] **Realtime 동시 연결 한도**: 동시 접속 약 500명이 되기 전에 Supabase 지출 한도 해제 또는 Team 요금제 (가장 먼저 터지는 곳, `docs/system_architecture.md` 7장)
- [ ] 고수 새 요청 알림을 카테고리별 Broadcast 채널로 (지금은 모든 고수가 match_requests INSERT 를 듣는다)
- [ ] 진짜 SMS OTP — 지금 휴대폰 '인증'은 번호 등록일 뿐. 붙인 뒤 phone·is_phone_verified 를 보호 칼럼 목록에 추가
- [ ] 관리자 PIN 고정 숫자가 공개 JS(`PCTopNav.tsx`)에 있음 — 실제 보호는 DB 역할이라 위험은 낮지만 제거 권장
- [ ] 채팅 금지어(banned_keywords)·보내기 속도 제한, 견적 설명·후기 길이 제한
- [ ] 관리자 화면 실제 클릭 점검 (관리자 로그인 필요 — 이번에는 SQL·RPC 로만 확인)
- [ ] 첫 화면 '추천 후기' 작성자 이름이 방문자에게 안 보임 (users 직접 끼워 읽기, 이번 변경 전부터) — 닉네임만 공개하는 방식으로 바꿀지 결정
- [ ] 받는 사람 언어별 알림 문구 (지금은 영어로 저장)
