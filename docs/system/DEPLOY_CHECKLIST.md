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
  - [ ] 2차 8개(2026-12-07 이후): electrical-wiring, appliance-repair, painting, condo-interior, event-photo-video, party-catering, bir-tax-bookkeeping, business-registration
- [x] 2단계(모바일 디자인 개편 후): 루트 layout `metadataBase`·홈/요청서 canonical, 푸터·메인에서 `/services` 링크 — 2026-12-06 main ab8f6a9
- [x] 작업 브랜치(codex/website-refresh-2026-09-28)를 main에 합치기 전 `origin/main`(a10cdd0) 먼저 병합
- [ ] 관리자에서 서비스 추가·수정·비활성화 시 `node scripts/generate_seo_catalog.mjs` 재실행 후 배포
- [ ] 모바일 개편 1단계 운영 반영 후 고객·고수 실계정으로 로그인해 휴대폰 상단바(알림·지갑)·하단 탭(받은 견적·받은 요청 배지) 확인
- [ ] 모바일 개편 1단계와 함께 나간 2026-10-01 작업(무료 견적 모드·관리자 개편) 운영 화면 확인

### 2026-12-06 모바일 앱형 디자인 개편 2~4단계

- [x] 2단계 고객 화면·3단계 고수 화면·4단계 약관/문의/404 운영 반영 — main ab8f6a9 (1단계는 df951bb)
- [x] 로그인 화면 375px 측정(고객 bapzocs·고수 bapzocs 전환 후): 작은 글씨 0·작은 버튼 0·가로 넘침 0, 1280px 넘침 0
- [x] Supabase Auth Redirect URLs에 `https://*.hiddenpro.pages.dev/**` 추가(미리보기 로그인용, Site URL 그대로)
- [x] 데이터가 있어야 보이는 화면(견적 카드·견적 상세 창·고수 견적 보내기·채팅방) 375px 재측정 — 2026-12-06 시험 데이터로 측정, 고친 것 main b678126, 시험 데이터 삭제(`database/20261206_test_flow_cleanup.sql`)
- [ ] 출시 전 테스트 고수 `bapzocs@gmail.com` 원복 여부 결정 (`database/20261206_test_pro_bapzocs.sql` 되돌리기)
