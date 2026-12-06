# HiddenPro — Cloudflare Native 아키텍처 및 i18n 규칙

> **문서 위치**: `docs/system_architecture.md`
> **적용 대상**: 안티그래비티(실행 에이전트) 및 아키텍츠(설계 에이전트) 모두
> **최종 업데이트**: 2026-12-06 (현황 점검 반영)
> **목적**: Cloudflare Native 인프라 확정 아키텍처 및 다국어 UI 일관성 보장

---

## 1. Cloudflare Native 아키텍처 (확정)

### 1.1 배경 및 목표

HiddenPro는 **Cloudflare 생태계를 핵심 인프라로 채택**한다. (2026-03-27 디렉터 공식 승인)
Vercel 이전 계획은 **전면 폐기**되었으며, Cloudflare D1 / R2 / KV / Workers를 시스템의 핵심 구성 요소로 확정한다.

> **규모 기준**: 100만 MAU, 10만 CCU 환경에서도 이 아키텍처가 유지되어야 한다.

---

### 1.2 권장 Cloudflare 엣지 리소스

아래 리소스는 활용이 승인된 항목이다. **2026-12-06 현재 코드가 실제로 쓰는 것은 Pages(Next 15 + `@cloudflare/next-on-pages`, 일반 페이지는 Edge 런타임)와 Supabase(Postgres·Auth·Storage·Realtime·pg_cron)뿐**이다. D1·R2·KV·Workers 코드는 아직 없다(필요할 때 쓰는 옵션).

| 리소스                              | 용도                      | 비고                                          |
| ----------------------------------- | ------------------------- | --------------------------------------------- |
| `Cloudflare Workers`                | 서버리스 엣지 함수        | 표준 Web API (`fetch`, `Request`, `Response`) |
| `Cloudflare Pages`                  | Next.js 프론트엔드 호스팅 | GitHub 연동 자동 배포                         |
| `Cloudflare D1` (Edge SQL)          | 엣지 경량 SQL DB (옵션)   | 주 DB는 Supabase Postgres 유지                |
| `Cloudflare R2` (오브젝트 스토리지) | 이미지/파일 저장          | Supabase Storage와 병행 사용 가능             |
| `Cloudflare KV` (키-값 캐시)        | 엣지 캐시, 세션 보조 저장 | Supabase / Upstash Redis와 병행 사용 가능     |
| `@cloudflare/*` 패키지              | Workers 바인딩            | Workers 환경에서 사용 허용                    |

---

### 1.3 인프라 레이어 구성

```
[프론트엔드 호스팅]        [백엔드 부품]
Cloudflare Pages     ──→   Supabase Postgres  (주 DB — 고정)
                     ──→   Supabase Storage   (파일 저장 — 기본)
                     ──→   Cloudflare R2      (파일 저장 — 옵션/병행)
                     ──→   Supabase Auth      (인증 — 고정)
                     ──→   Cloudflare KV      (엣지 캐시 — 옵션)
                     ──→   Upstash Redis      (캐시 — 옵션)
```

#### 1.3.1 데이터베이스 (DB)

- **필수**: Supabase Postgres (PgBouncer/Supavisor 커넥션 풀링 적용)

**PgBouncer / Supavisor 풀링 모드 상세**:

| 풀링 모드            | 적합한 용도                 | 주의 사항                                  |
| -------------------- | --------------------------- | ------------------------------------------ |
| **Session Mode**     | 장기 연결(채팅 Realtime 등) | 연결 수 제한 → CCU 높을 때 주의            |
| **Transaction Mode** | 일반 API 요청 (권장)        | SET/LISTEN 등 세션 레벨 명령 불가          |
| **Statement Mode**   | 단일 쿼리 최적화            | 트랜잭션 불가 — 금융 로직에 절대 사용 금지 |

> **10만 CCU 기준**: 일반 API는 **Transaction Mode** 사용. `cash_ledger` 등 트랜잭션이 필요한 금융 로직은 SECURITY DEFINER RPC 함수로 래핑하여 처리.

- **클라이언트**: 프론트엔드는 반드시 `@supabase/ssr`의 `createBrowserClient` 사용
  - `createClient` (legacy) 사용 **절대 금지**
- **쿼리 설계**: N+1 방지를 위해 백엔드 JOIN 우선. 프론트엔드 루프 내 개별 쿼리 금지.

```typescript
// ✅ 올바른 예시
const { data } = await supabase
  .from("match_requests")
  .select("*, match_quotes(*, users(nickname, avatar_url))")
  .eq("customer_id", userId);

// ❌ 금지 — N+1 패턴
for (const request of requests) {
  const quote = await supabase
    .from("match_quotes")
    .select("*")
    .eq("request_id", request.id);
}
```

#### 1.3.2 파일 스토리지

- **기본**: Supabase Storage
- **옵션**: Cloudflare R2 (presigned URL, Worker 기반 업로드 허용)
- 업로드 경로 패턴: `{bucket}/{userId}/{timestamp}_{filename}`

#### 1.3.3 캐시

- **1순위**: Supabase (DB 뷰, Materialized View)
- **2순위**: Cloudflare KV (엣지 캐시가 필요한 경우)
- **3순위**: Upstash Redis (외부 캐시가 필요한 경우)

---

### 1.4 환경 변수 관리 원칙

```
# .env.local (로컬 개발 전용 — 절대 Git 커밋 금지)
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...    # 서버 사이드 전용

# Cloudflare Pages 대시보드 환경 변수에 동일한 키-값 복사
```

**규칙**:

1. 모든 연결 정보(URL, Key, Secret)는 환경 변수로만 관리.
2. `process.env.XXX`를 사용하되, 클라이언트에 노출되는 키는 반드시 `NEXT_PUBLIC_` 접두사 사용.
3. `SUPABASE_SERVICE_ROLE_KEY`는 절대 클라이언트 번들에 포함되지 않도록 서버 사이드 코드에서만 사용.

---

## 2. i18n 컴플라이언스 규칙

### 2.1 개요

- **라이브러리**: `next-intl`
- **Locale 전환 방식**: 쿠키 기반 (URL 구조 변경 없음 — `/en/`, `/ko/` 경로 접두사 사용 안 함)
- **지원 언어**: `en` (영어, 기본값) / `ko` (한국어)
- **규모 기준**: 100만 MAU, 필리핀 기반 다국어 사용자 환경

---

### 2.2 UI 문자열 하드코딩 절대 금지

```typescript
// ❌ 절대 금지 — 하드코딩
<h1>Welcome to HiddenPro</h1>
<button>Submit Request</button>

// ✅ 필수 — useTranslations 훅 사용
const t = useTranslations('HomePage');
<h1>{t('welcome')}</h1>
<button>{t('submitRequest')}</button>
```

**위반 감지 시 행동 수칙**:

- 하드코딩 문자열 발견 즉시 `useTranslations` 패턴으로 리팩토링 후 번역 키 추가.
- 작업 범위가 아닌 기존 파일에서 발견한 경우, 별도로 디렉터님께 보고한다.

---

### 2.3 번역 키 동시 추가 규칙

번역 키는 반드시 `en.json`과 `ko.json` **두 파일에 동시에** 추가한다. 어느 한 파일만 추가하는 것은 금지.

**파일 위치**:

```
frontend/messages/en.json    ← 영어 번역 (기본값)
frontend/messages/ko.json    ← 한국어 번역
```

**번역 키 네이밍 규칙**:

- 네임스페이스는 페이지/컴포넌트 단위로 구분: `PageName.keyName`
- camelCase 사용: `submitRequest`, `availableCredits`
- 의미가 명확한 영어 키 이름 사용 (약어 금지)

**예시**:

```json
// en.json
{
  "QuotesPage": {
    "title": "My Quotes",
    "submitRequest": "Submit Request",
    "availableCredits": "Available Credits"
  }
}

// ko.json
{
  "QuotesPage": {
    "title": "내 견적",
    "submitRequest": "요청 제출",
    "availableCredits": "보유 크레딧"
  }
}
```

---

### 2.4 useTranslations 사용 패턴

```typescript
// 서버 컴포넌트 (page.tsx)
import { getTranslations } from 'next-intl/server';

export default async function Page() {
  const t = await getTranslations('QuotesPage');
  return <h1>{t('title')}</h1>;
}

// 클라이언트 컴포넌트 ('use client')
'use client';
import { useTranslations } from 'next-intl';

export function QuotesClient() {
  const t = useTranslations('QuotesPage');
  return <button>{t('submitRequest')}</button>;
}
```

---

### 2.5 i18n 현황 (2026-12-06 기준)

| 항목                 | 상태                                                     |
| -------------------- | -------------------------------------------------------- |
| 설정 파일            | `frontend/src/i18n.ts`, `frontend/next.config.js`        |
| 번역 파일            | `frontend/messages/en.json`, `frontend/messages/ko.json` |
| Locale 전환 컴포넌트 | `frontend/src/components/common/LanguageSwitcher.tsx`    |
| 메시지 키 수         | en.json·ko.json 각 916개 (2026-12-06, 항상 같아야 함)    |
| 관리자 화면          | `t()` 대신 `adminLocale` 삼항식 (3.2 참조). 의도된 예외  |

---

### 2.6 신규 파일 작성 시 i18n 체크리스트

- [ ] `useTranslations` 또는 `getTranslations` 임포트 확인
- [ ] 하드코딩 문자열이 단 하나도 없는지 확인
- [ ] `en.json`에 번역 키 추가
- [ ] `ko.json`에 동일 키로 한국어 번역 추가
- [ ] 키 네임스페이스가 파일명/컴포넌트명과 일치하는지 확인

---

## 3. i18n 인프라 현황 (2026-12-06 기준)

### 3.1 인프라 구성

| 항목                 | 값                                                       |
| -------------------- | -------------------------------------------------------- |
| 방식                 | `next-intl`, 쿠키 기반 locale (URL 구조 변경 없음)       |
| 지원 언어            | `en` (영어, 기본값) / `ko` (한국어)                      |
| 설정 파일            | `frontend/src/i18n.ts`, `frontend/next.config.js`        |
| 번역 파일            | `frontend/messages/en.json`, `frontend/messages/ko.json` |
| Locale 전환 컴포넌트 | `frontend/src/components/common/LanguageSwitcher.tsx`    |

### 3.2 i18n 완료 현황

| 상태    | 내용                                                                                                                         |
| ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| ✅ 완료 | 고객·고수 화면 전체 (messages 사용)                                                                                          |
| ℹ️ 예외 | 관리자 화면(`admin/page.tsx` 와 하위 탭)은 `adminLocale` 삼항식을 쓴다. 근거 `lessons/i18n_missing_keys_and_admin_locale.md` |

> **신규 페이지 작성 시**: 관리자 화면 외에는 i18n 없이 배포하지 말 것. 키는 en/ko 에 함께 추가한다.

### 3.3 i18n 네임스페이스 목록 (중복 생성 금지)

아래 네임스페이스는 이미 `en.json` / `ko.json`에 존재한다. **신규 작업 시 중복 생성 금지**, 기존 네임스페이스를 재사용할 것.

```
servicePages, supportPage, common, legal, businessInfo, inquiry, notifications, myReviews, proReviews,
profile, wallet, proRequestList, customerQuotes, footer, brandPanel, chatRoom,
requestForm, proProfileModal, quoteModal, proBidding, toast, chatList,
authComplete, landing, pcTopNav, referral, referralEnded, admin, quoteBilling
```

> 예외(2026-12-06 디렉터 승인): `/services/[slug]`의 긴 소개 본문은 messages가 아니라 서버 전용 한/영 모듈 `src/lib/servicePages.ts`에 둔다. messages는 모든 화면의 브라우저로 전송되므로 긴 본문을 넣지 않는다. 공통 라벨은 `servicePages` 네임스페이스를 쓴다.

**네임스페이스 명명 규칙**: 파일 경로 기반 camelCase

```
앱 라우트 경로             네임스페이스
pro/wallet/page.tsx    →  proWallet
admin/page.tsx         →  adminDashboard
chat/page.tsx          →  chatList
```

### 3.4 신규 언어 추가 방법 (타갈로그 등)

신규 언어(예: `tl` 타갈로그) 추가 시 **필수 3단계** 순서대로 진행:

**Step 1**: 번역 파일 생성

```bash
# en.json을 복사하여 신규 locale 번역 파일 생성
cp frontend/messages/en.json frontend/messages/tl.json
# tl.json 내의 모든 값을 타갈로그어로 번역
```

**Step 2**: `i18n.ts` validLocales 배열에 추가

```typescript
// frontend/src/i18n.ts
export const validLocales = ["en", "ko", "tl"]; // 'tl' 추가
```

**Step 3**: `LanguageSwitcher.tsx` LOCALES 배열에 추가

```typescript
// frontend/src/components/common/LanguageSwitcher.tsx
const LOCALES = [
  { code: "en", label: "EN" },
  { code: "ko", label: "KO" },
  { code: "tl", label: "TL" }, // 추가
];
```

---

## 4. MVP 기획 핵심 정책 통합 (시스템 및 인프라)

### 4.1 트래픽 방어 대원칙

프론트엔드 기기 리소스 폭주를 막기 위해 O(N) 이상의 반복문 처리 및 대규모 배열 필터링을 클라이언트 단에서 전면 금지합니다.

### 4.2 WebSocket 브로드캐스팅 통제

실시간 통신은 `postgres_changes` 구독으로 하며, **가능한 모든 구독에 서버단 필터**(`user_id=eq.`, `receiver_id=eq.`, `room_id=eq.`)를 붙이는 것이 원칙이다. 2026-12-06 점검에서 필터 없이 `match_requests`·`match_quotes` 전체를 듣는 구독이 고수 요청 목록 등에 남아 있음이 확인됐다 → 7장 참조.

### 4.3 알림 채널 정책

**앱 푸시 및 이메일**을 서비스 알림의 기본 채널로 허용한다. SMS 는 비용 정책이 정해질 때까지 추가 알림 채널로 쓰지 않는다. (MVP 원칙, 2026-03-27 디렉터 승인)

- 앱 내 알림은 `notifications` 테이블이며, **DB 트리거가 만든다**(브라우저는 쓸 수 없다. `docs/supabase_schema.md` 2-A.3). 화면은 `postgres_changes` 로 받는다. 앱 푸시(FCM)·이메일 발송은 아직 없다 (`users.device_token` 칼럼만 있음).
- **SMS OTP 본인인증은 아직 구현되지 않았다.** 2026-03-27 에 "필수 도입"으로 승인됐지만 현재 전화 인증 배지는 사용자가 입력한 값이다(`docs/abuse_prevention.md` 8장). 계정 중복 방지는 `users.phone` UNIQUE 와 소셜 로그인에만 의존한다. 도입한다면 Supabase Auth 휴대폰 OTP 또는 SMS 업체를 쓰고, 서버(Edge Function)가 `is_phone_verified` 를 세팅하게 한다.

## 5. 화면이 DB 와 통신하는 방식 (현재 구현)

> 이전 문서의 `POST /match/request`, `GET /wallet/balance` 같은 REST 명세는 **구현된 적 없는 설계안**이라 삭제했다. 실제 코드는 아래 방식이다.

- **인증**: 소셜 로그인(Supabase Auth, `@supabase/ssr`). 쿠키 세션. 콜백 `app/auth/callback/route.ts`, 가입 마무리 `app/auth/complete/page.tsx`.
- **권한 이중 차단**: `middleware.ts` 가 `app_metadata.role`/`status`(DB 가 `trg_sync_role_to_app_metadata` 로 맞춘 값)로 `/admin`·`/pro` 를 막고, DB RLS·RPC 가 `auth.uid()` 와 DB 역할로 다시 막는다. `user_metadata` 는 믿지 않는다.
- **데이터 접근**: 브라우저가 Supabase 클라이언트로 테이블 조회(RLS 적용)와 RPC 호출을 직접 한다. 서버 API Route 는 `app/api/admin/promote/route.ts`(관리자 권한 변경, 세션·DB 역할 검증) 하나뿐이다.
- **주요 RPC**: 견적 발송 `send_quote_and_deduct_cash`, 매칭 확정 `confirm_match_and_close_others`, 요청 취소 `cancel_request_and_invalidate`, 견적 읽음 `mark_quote_as_read`, 출금 신청 `request_payout`, 쿠폰 `redeem_coupon`, 관리자 `admin_manage_cash`·`admin_process_payout`·`get_user_emails` 등. 규칙과 권한은 `docs/supabase_schema.md` 2-A·5장.
- **페이지**: `/`, `/request`, `/services`, `/services/[slug]`, `/quotes/received`, `/chat`, `/chat/[room_id]`, `/notifications`, `/profile`, `/referral`(종료), `/pro/requests`, `/pro/requests/[id]`, `/pro/wallet`, `/pro/reviews`, `/customer/my-reviews`, `/legal/[type]`, `/support/...`, `/admin`. 상세 구조는 `docs/nextjs_frontend.md` 2장.

## 6. 파일 저장 경로 (참고)

업로드 경로 패턴은 `quote_images` 버킷의 `quotes/`·`templates/`·`requests/`·`inquiries/` 폴더 등이다. 쓰기 권한은 `docs/supabase_schema.md` 2-A.6.

## 7. 동시 접속·확장 위험과 Rust 판단 (2026-12-06)

근거: 같은 날 수행한 확장 점검(고수 1,000+, 고객 약 20,000, 동시 접속 1,000~3,000 가정). 자세한 SQL 과 되돌리기는 `database/20261206_security_hardening.sql` 참조. 수치는 가정이며 공식 한도는 Supabase 문서 기준(요금은 미확인).

### 7.1 먼저 터지는 곳 (위험 순)

| 순위 | 위험                                                                                                                                                                                 | 현재 상태                                                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | **Realtime 연결 수 한도**: 로그인 탭마다 소켓 1개. Pro 요금(지출 한도 켬)은 동시 연결 500, 끄면/Team 은 10,000. 메시지는 초당 500~2,500                                              | **미해결**. 500 명 이상 동시 접속 전에 지출 한도 해제 또는 Team 으로 올려야 함                                                                                                                                      |
| 2    | **필터 없는 구독과 재조회 폭풍**: 고수 요청 목록이 `match_requests`·`match_quotes` 전체 변경을 듣고, 이벤트마다 약 13개 쿼리를 다시 부른다 (고수 500명이 목록을 열면 초당 수천 호출) | **부분 해결** (2026-12-06 커밋 70d6fb9: 견적·채팅 구독을 내 것만 필터, 재조회 3초 debounce, `getUser()` 1회, 60초 반복 제거). 남은 것: 새 요청 INSERT 는 모든 고수가 듣는다 → 카테고리별 Broadcast 채널로 바꿔야 함 |
| 3    | **구독자별 RLS 검사로 Realtime 지연**: 변경 1건마다 구독자 수만큼 RLS 를 평가 (단일 스레드)                                                                                          | **미해결** (RLS 를 `(select auth.uid())` 로 감싸고 EXISTS 를 기본키로. 일부는 이번 변경에서 적용)                                                                                                                   |
| 4    | **인덱스 부족**: 알림·채팅·요청서·후기·원장 테이블이 커지면 전체 훑기                                                                                                                | **해결** — 새 인덱스 추가 (`docs/supabase_schema.md` 2-A.9)                                                                                                                                                         |
| 5    | **브라우저 쪽 알림 팬아웃**: 고객 브라우저가 고수 수백 명에게 알림 행을 하나씩 씀 (탭을 닫으면 유실, 쓰기 폭증)                                                                      | **해결** — DB 트리거 `notify_pros_on_new_request` 등으로 이전, 브라우저의 알림 쓰기는 정책으로 차단                                                                                                                 |
| 6    | **배지 쿼리**: 페이지를 새로 열 때마다 인증 1회 + 쿼리 9~11개, 읽음 이벤트마다 재집계                                                                                                | **미해결** (`get_my_badges()` RPC 한 번으로 합치기)                                                                                                                                                                 |
| 7    | **무제한 조회**: `select *` + `dynamic_answers`, `in(...)` 목록이 URL 길이를 넘음, 채팅 목록                                                                                         | **미해결** (48시간 필터·페이지·서버 쪽 JOIN RPC)                                                                                                                                                                    |
| 8    | 요청 만료 없음 → 목록이 날마다 무거워짐                                                                                                                                              | **해결** — cron `auto-close-expired-requests`(15분) + 알림 정리 cron                                                                                                                                                |

### 7.2 권장 작업 순서

완료: 인덱스, 알림 팬아웃을 DB 트리거로, 만료 cron, 고수 목록 구독 필터·debounce (모두 2026-12-06).

1. **Realtime 요금제 결정** (동시 접속 500 이전): 지출 한도 해제 또는 Team. 가장 먼저 터지는 곳.
2. 고수 새 요청 피드를 카테고리별 Broadcast 로 (모든 고수가 `match_requests` INSERT 를 듣지 않게).
3. RLS 정리 (중복 허용 정책 합치기, `auth.uid()` 를 `(select auth.uid())` 로 감싸기).
4. 배지 RPC 와 채팅 목록 RPC (URL `in(...)` 제거).
5. Supabase 보고서(`pg_stat_statements`)를 보고 컴퓨트 크기 결정.
6. 저장소 이미지 압축, 정적 공개 페이지(일반 라우트에서 `cookies()` 제거), Cloudflare 요금 한도 확인.
7. 그 다음에야 Rust 검토.

### 7.3 Rust 판단

**현재 구조에는 Rust 를 넣을 이유가 없다.** 병목은 Postgres(인덱스·RLS)·Supabase Realtime(관리형, 단일 스레드)·브라우저 동작(재조회, 필터 없는 구독)이며 CPU 를 쓰는 애플리케이션 코드가 아니다. 화면을 Rust(Leptos·Dioxus)로 바꿔도 같은 쿼리를 부르므로 아무것도 안 풀리고 `next-intl`·SEO 를 잃는다.

나중에 의미가 있을 수 있는 곳은 두 가지뿐이며, **지표가 정당화할 때만** 한다:

- **푸시 알림 큐 소비자(FCM/APNs)**: 하루 수백만 건이 되거나 이미 Rust 서비스를 운영할 때. 그 전에는 TypeScript Worker·Edge Function 으로 충분.
- **WebSocket 게이트웨이**: 동시 소켓 약 10,000 개를 넘거나 Realtime 요금이 지배적일 때. 그 전에는 Supabase Broadcast(비공개 채널)로 채팅을 옮기는 것이 먼저.

검색(87개 서비스, pg_trgm)·매칭(SQL 한 번)·이미지 변환은 Rust 이득이 없다.
