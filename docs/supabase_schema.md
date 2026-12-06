# HiddenPro — 데이터베이스 스키마 및 RLS 정책

> **문서 위치**: `docs/supabase_schema.md`
> **적용 대상**: 안티그래비티(실행 에이전트) 및 아키텍츠(설계 에이전트) 모두
> **최종 업데이트**: 2026-12-06 (운영 DB 점검·보안 강화 반영)
> **규모 기준**: 100만 MAU / 10만 CCU (설계 목표). 실제 현재 부하 판단은 `docs/system_architecture.md` 7장 참조
> **목적**: Supabase Postgres 기반 DB 스키마 설계 기준, RLS 보안 원칙, 쿼리 최적화 규칙 기록

> [!IMPORTANT]
> DB 관련 작업(RPC 설계, Migration, RLS 수정)은 **PHASE 6 에스컬레이션** 대상입니다.
> 고난이도 작업 시작 전 반드시 Claude Opus를 사용할 것을 강력 권장합니다.

> [!NOTE]
> **실제 구조의 기준은 운영 DB다.** 2.x장의 표는 최초 설계 기준이며 칼럼명이 다른 곳이 있어 2026-12-06에 운영 DB 기준으로 고쳤다.
> 저장소 `database/*.sql`은 예전 버전이거나 되돌리기용일 수 있다 → 함수·정책·트리거는 운영 DB에서 읽기 전용으로 확인한다 (`lessons/db_functions_check_live_not_repo.md`).
> 가장 최근 변경과 현재 보안 상태는 **2-A장 "2026-12-06 보안 강화 이후 현재 상태"** 를 먼저 본다.

---

## 1. 설계 핵심 원칙 (10만 CCU 기준)

### 1.1 커넥션 풀링 필수

```
Supabase PgBouncer / Supavisor 커넥션 풀링 반드시 활성화
→ 10만 CCU 동시 접속 시 Postgres 직접 연결 한계(약 300~500) 초과 방지
→ 프론트엔드 클라이언트는 Session Mode 또는 Transaction Mode 풀링 사용
```

**Supabase 클라이언트 초기화 필수 패턴**:

```typescript
// ✅ 필수 — @supabase/ssr의 createBrowserClient 사용 (SSR + 쿠키 세션 보장)
import { createBrowserClient } from "@supabase/ssr";
const supabase = createBrowserClient(url, anonKey);

// ❌ 절대 금지 — createClient (레거시, 세션 동기화 불가)
import { createClient } from "@supabase/supabase-js";
```

### 1.2 페이로드 최소화 원칙

- `SELECT *` 절대 금지 → 필요한 컬럼 명시적 선택
- 리스트 API: 페이지네이션 필수 (`limit`, `offset` 또는 커서 기반)
- 대용량 텍스트(JSONB 등): 리스트에서는 제외, 상세 조회 시에만 포함

```typescript
// ❌ 금지
const { data } = await supabase.from("match_requests").select("*");

// ✅ 올바른 예시 — 필요한 컬럼만 선택 + 페이지네이션
const { data } = await supabase
  .from("match_requests")
  .select("id, status, created_at, expires_at, category_id")
  .eq("customer_id", userId)
  .order("created_at", { ascending: false })
  .range(0, 19); // 20개씩 커서 기반
```

### 1.3 Insert-Only Ledger 원칙

- `cash_ledger` 테이블은 **INSERT ONLY** — UPDATE/DELETE 절대 금지
- 모든 Credits 변동은 반드시 이 테이블에 기록
- 잔액은 `pro_profiles.current_cash`(유상)와 `pro_profiles.bonus_cash`(무상, 만료 있음)에 캐싱 (원장 집계는 감사 목적으로만 사용). `users.available_credits` 칼럼은 없다.
- **재무 정합성 보장:** 삭제/수정이 불가능한 원장 형태로 100% 재무 무결성을 보장합니다.

---

## 2. 핵심 테이블 스키마

> 이 문서는 운영 기준의 물리적 테이블 명세, 확장 정책 및 인덱스/RLS 규칙을 다룹니다.

### 2.1 통합 계정 및 권한 분리 (Users & Auth)

#### Table: `users`

고객과 고수를 하나의 테이블에서 관리하며, `role` 값으로 권한을 스위칭합니다.

| 컬럼명                                                           | 타입          | Null | 설명 및 비즈니스 로직                                                                              |
| :--------------------------------------------------------------- | :------------ | :--: | :------------------------------------------------------------------------------------------------- |
| `user_id`                                                        | UUID (PK)     |  N   | 유저 고유 식별자 (= `auth.users.id`). `id` 칼럼은 없다                                             |
| `social_provider`                                                | VARCHAR       |  Y   | 소셜 가입 출처 (Google, Apple, FB 등)                                                              |
| `social_id`                                                      | VARCHAR       |  Y   | 소셜 고유 ID (선 작성 후 로그인 매핑용)                                                            |
| `role`                                                           | ENUM          |  N   | 'CUSTOMER', 'PRO', 'ADMIN', 'ADMIN_OPERATION'(쓰기 관리자), 'ADMIN_VIEWER'(읽기 관리자)            |
| `name` / `nickname`                                              | VARCHAR       |  Y   | 이름 / 닉네임(UNIQUE, 변경 30일 쿨다운). `display_name` 칼럼은 없다                                |
| `email`, `phone`                                                 | TEXT          |  Y   | 이메일 / 전화번호(`phone` UNIQUE). `is_phone_verified`는 **본인 입력 표시**일 뿐 SMS 인증이 아니다 |
| `device_token`                                                   | VARCHAR       |  Y   | [MVP] 앱 푸시(FCM) 발송용 기기 토큰                                                                |
| `sns_messenger_id`                                               | VARCHAR       |  Y   | **[V2 대비] 추후 외부 메신저 알림용 빈 공간**                                                      |
| `status`                                                         | ENUM          |  N   | 'ACTIVE', 'SUSPENDED'(`suspended_until`·`suspension_type` 포함), 'DELETED'                         |
| `consecutive_noshow`, `total_noshow`, `is_flagged`, `flagged_at` | 혼합          |  N   | 고객 노쇼·어뷰저 표시. `auto_detect_noshow`가 갱신 (`docs/abuse_prevention.md` 3장)                |
| `referral_code`, `referred_by`                                   | VARCHAR, UUID |  Y   | 추천 코드 / 추천인 (추천 프로그램은 2026-10-01 종료)                                               |
| `created_at`                                                     | TIMESTAMP     |  N   | 가입 일시                                                                                          |

#### Table: `pro_profiles`

`users` 테이블과 1:1 관계. 고수 권한('PRO')을 가진 유저의 추가 정보만 저장합니다.

| 컬럼명                                                              | 타입                      | Null | 설명 및 비즈니스 로직                                                                                    |
| :------------------------------------------------------------------ | :------------------------ | :--: | :------------------------------------------------------------------------------------------------------- |
| `pro_id`                                                            | UUID (PK)                 |  N   | = `users.user_id`. 별도 `user_id` 칼럼은 없다 (`users` insert 시 `trg_auto_create_pro_profile`이 만든다) |
| `business_registration_no`                                          | VARCHAR                   |  Y   | 사업자 등록 번호                                                                                         |
| `is_verified`                                                       | BOOLEAN                   |  N   | 신분/사업자 인증 표시                                                                                    |
| `region`, `services`                                                | TEXT, JSONB               |  Y   | 활동 지역(문자열) / 제공 서비스 배열(최대 5개). `category_ids` 배열도 있음                               |
| `intro`, `detailed_intro`, `nickname`, `avatar_url`, `facebook_url` | 혼합                      |  Y   | 프로필 표시 정보                                                                                         |
| `current_cash`, `bonus_cash`, `bonus_expires_at`                    | NUMERIC, INT, TIMESTAMPTZ |  N   | 유상 캐시 / 무상 캐시 / 무상 캐시 만료 시각 (`expire_bonus_cash`가 매일 소멸)                            |
| `average_rating`, `review_count`                                    | NUMERIC, INT              |  N   | `tr_update_pro_rating` 트리거가 후기 변경 시 갱신                                                        |
| `is_accepting_requests`                                             | BOOLEAN                   |  N   | false면 새 요청 알림(`notify_pros_on_new_request`)을 받지 않는다                                         |
| `phone`, `is_phone_verified`                                        | TEXT, BOOLEAN             |  Y   | 전화번호 / 본인 입력 표시 (SMS 인증 아님)                                                                |

### 2.2 캐시 원장 시스템 (Cash Ledger)

#### Table: `cash_ledger`

에스크로 정산을 배제하고, 오직 플랫폼 내 캐시의 흐름만 기록하는 단방향 재무 테이블입니다. (UPDATE/DELETE 절대 금지)

| 컬럼명             | 타입      | Null | 설명 및 비즈니스 로직                                                                                                                                                                                                       |
| :----------------- | :-------- | :--: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ledger_id`        | UUID (PK) |  N   | 거래 고유 식별자 (`transaction_id` 아님)                                                                                                                                                                                    |
| `pro_id`           | UUID (FK) |  N   | 거래 발생 고수 ID (`pro_profiles` 연동)                                                                                                                                                                                     |
| `tx_type`          | ENUM      |  N   | 'CHARGE', 'DEDUCT_QUOTE'(유상 차감), 'DEDUCT_BONUS_QUOTE'(무상 차감), 'REFUND'(유상 환불), 'BONUS_REFUND'(무상 환불), 'ADMIN_CHARGE', 'ADMIN_BONUS_CHARGE', 'ADMIN_REFUND', 'ADMIN_BONUS_REFUND', 'ADMIN_DEDUCT'(출금 승인) |
| `amount`           | DECIMAL   |  N   | 변동 금액 (충전/환불은 +, 차감은 -)                                                                                                                                                                                         |
| `balance_snapshot` | DECIMAL   |  N   | 거래 직후의 잔액 (환불/어뷰징 추적용 핵심 데이터)                                                                                                                                                                           |
| `reference_id`     | UUID      |  Y   | 연관 데이터 ID (요청서 ID 또는 PG사 결제 고유번호)                                                                                                                                                                          |
| `created_at`       | TIMESTAMP |  N   | 거래 발생 일시 (수정 불가)                                                                                                                                                                                                  |

### 2.3 핵심 매칭 시스템 (Core Matching & 1:N Bidding)

#### Table: `match_requests`

서버 마비 방지를 위해 핵심 검색 조건(카테고리, 지역)은 인덱싱 컬럼으로 빼고, 세부 질문만 JSONB로 저장합니다.

| 컬럼명            | 타입      | Null | 설명 및 비즈니스 로직                                                                                                  |
| :---------------- | :-------- | :--: | :--------------------------------------------------------------------------------------------------------------------- |
| `request_id`      | UUID (PK) |  N   | 매칭 요청서 고유 식별자 (`id` 아님)                                                                                    |
| `customer_id`     | UUID (FK) |  N   | 요청자 ID (`users` 연동)                                                                                               |
| `category_id`     | UUID      |  N   | 서비스 카테고리 (`categories.id`). 화면 호환용 `service_type`(TEXT)·`region`(TEXT)도 함께 저장                         |
| `region_id`       | VARCHAR   |  Y   | 서비스 요청 지역 코드                                                                                                  |
| `dynamic_answers` | JSONB     |  N   | 카테고리별 세부 챗봇 응답 데이터 (무한 확장)                                                                           |
| `status`          | ENUM      |  N   | 'OPEN', 'MATCHED'(고객이 확정), 'CLOSED'(48시간 자동 마감), 'EXPIRED', 'CANCELED'. 새 요청은 DB가 항상 OPEN으로 만든다 |
| `quote_count`     | INT       |  N   | 현재 입찰한 고수 수 (1:N 제한 검증용, 기본값: 0)                                                                       |
| `expires_at`      | TIMESTAMP |  N   | 48시간 자동 마감 타이머 (생성 시점 + 48h)                                                                              |
| `created_at`      | TIMESTAMP |  N   | 작성 일시                                                                                                              |

#### Table: `match_quotes`

고수가 고객의 요청서에 캐시를 소모하여 견적을 보낸 내역입니다.

| 컬럼명          | 타입      | Null | 설명 및 비즈니스 로직                                            |
| :-------------- | :-------- | :--: | :--------------------------------------------------------------- |
| `quote_id`      | UUID (PK) |  N   | 견적 발송 고유 식별자 (`id` 아님). `(request_id, pro_id)` UNIQUE |
| `request_id`    | UUID (FK) |  N   | 연관된 요청서 ID (`match_requests` 연동)                         |
| `pro_id`        | UUID (FK) |  N   | 견적을 보낸 고수 ID                                              |
| `cost_deducted` | DECIMAL   |  N   | 이 견적 발송에 소모된 캐시 비용                                  |
| `is_read`       | BOOLEAN   |  N   | 고객의 견적 열람 여부 (48시간 미열람 자동 환불 체크용)           |
| `is_matched`    | BOOLEAN   |  N   | 최종 거래 성사 여부 (1방향 리뷰 작성 권한 트리거)                |
| `created_at`    | TIMESTAMP |  N   | 견적 발송 일시                                                   |

### 2.4 실시간 소통 및 검증 리뷰 시스템 (Communication & Review)

#### Table: `chat_rooms`

고객과 고수 간의 1:1 채팅방입니다. 견적이 발송되면 생성되며, [매칭 확정하기] 스위치 작동 시 상태가 변경됩니다.

| 컬럼명        | 타입      | Null | 설명 및 비즈니스 로직                                        |
| :------------ | :-------- | :--: | :----------------------------------------------------------- |
| `room_id`     | UUID (PK) |  N   | 채팅방 고유 식별자. `(request_id, pro_id)` UNIQUE            |
| `request_id`  | UUID (FK) |  N   | 연관된 요청서 ID (`match_requests` 연동)                     |
| `customer_id` | UUID (FK) |  N   | 방을 개설한(요청한) 고객 ID                                  |
| `pro_id`      | UUID (FK) |  N   | 견적을 보낸 고수 ID                                          |
| `status`      | ENUM      |  N   | 'OPEN'(대화중), 'MATCHED'(거래성사/리뷰가능), 'CLOSED'(종료) |
| `created_at`  | TIMESTAMP |  N   | 채팅방 생성 일시                                             |

#### Table: `chat_messages`

WebSocket 서버와 통신하여 텍스트 및 이미지를 저장합니다. V2 보이스콜(WebRTC) 확장을 위한 뼈대가 포함되어 있습니다.

| 컬럼명         | 타입      | Null | 설명 및 비즈니스 로직                                                                             |
| :------------- | :-------- | :--: | :------------------------------------------------------------------------------------------------ |
| `message_id`   | UUID (PK) |  N   | 메시지 고유 식별자 (`id` 아님). `receiver_id` 칼럼으로 수신자 지정                                |
| `room_id`      | UUID (FK) |  N   | 소속 채팅방 ID (`chat_rooms` 연동)                                                                |
| `sender_id`    | UUID (FK) |  N   | 메시지 발송자 ID (`users` 연동)                                                                   |
| `message_type` | VARCHAR   |  N   | 'TEXT'(참여자는 이것만 쓸 수 있음), 시스템 메시지는 관리자만. IMAGE·CALL_LOG는 설계만 있고 미사용 |
| `content`      | TEXT      |  Y   | 텍스트 내용, 이미지 URL, 또는 통화 기록 메타데이터                                                |
| `is_read`      | BOOLEAN   |  N   | 상대방 읽음 여부 (안 읽음 탭 구현용)                                                              |
| `created_at`   | TIMESTAMP |  N   | 메시지 전송 일시                                                                                  |

#### Table: `reviews`

어뷰징 방지를 위해 `chat_rooms`의 상태가 'MATCHED'인 경우에만 고객이 작성할 수 있는 1방향 검증 리뷰 테이블입니다.

| 컬럼명        | 타입      | Null | 설명 및 비즈니스 로직                                  |
| :------------ | :-------- | :--: | :----------------------------------------------------- |
| `review_id`   | UUID (PK) |  N   | 리뷰 고유 식별자 (`id` 아님). `room_id` UNIQUE         |
| `room_id`     | UUID (FK) |  N   | 매칭이 성사된 채팅방 ID (1방향 검증용 필수 키, UNIQUE) |
| `pro_id`      | UUID (FK) |  N   | 평가를 받는 고수 ID                                    |
| `customer_id` | UUID (FK) |  N   | 평가를 작성하는 고객 ID                                |
| `rating`      | DECIMAL   |  N   | 평점 (1.0 ~ 5.0)                                       |
| `comment`     | TEXT      |  Y   | 텍스트 리뷰 내용                                       |
| `created_at`  | TIMESTAMP |  N   | 리뷰 작성 일시                                         |

### 2.5 인덱스 필수 컬럼 목록

10만 CCU 동시 조회 시 Full Table Scan을 방지하기 위해 아래 컬럼에 반드시 인덱스를 설정한다.

| 테이블           | 인덱스 대상 컬럼                                     | 이유                                                 |
| ---------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| `users`          | `role`, `status`, `referred_by`                      | 역할/상태 필터링 빈번                                |
| `match_requests` | `customer_id`, `category_id`, `status`, `created_at` | 매칭 목록 조회 핵심 (인덱스는 아래 "새 인덱스" 참조) |
| `match_quotes`   | `request_id`, `pro_id`, `status`, `is_read`          | 견적 목록 + 읽음 처리                                |
| `cash_ledger`    | `pro_id`, `tx_type`, `created_at`                    | 원장 집계 및 내역 조회 (`user_id` 칼럼은 없다)       |
| `chat_rooms`     | `customer_id`, `pro_id`, `request_id`, `status`      | 채팅방 목록 조회                                     |
| `chat_messages`  | `room_id`, `is_read`, `created_at`                   | 커서 기반 페이지네이션                               |
| `notifications`  | `user_id`, `is_read`, `created_at`                   | 알림 목록 조회                                       |
| `reviews`        | `pro_id`, `customer_id`, `room_id`                   | 리뷰 리스트 + 중복 방지                              |

**복합 인덱스 (실제 운영 DB 기준)**: 아래는 `database/20261206_security_hardening.sql`에서 만든 인덱스다.

```sql
-- chat_messages: 방별 최신순 + 안 읽은 수신 건
idx_chat_messages_room_created (room_id, created_at DESC)
idx_chat_messages_receiver_unread (receiver_id, room_id) WHERE is_read = false

-- match_requests: 고객 목록 / 고수 목록(OPEN만 부분 인덱스)
idx_match_requests_customer_created (customer_id, created_at DESC)
idx_match_requests_open_created (created_at DESC) WHERE status = 'OPEN'
idx_match_requests_open_category (category_id, created_at DESC) WHERE status = 'OPEN'

-- match_quotes (이전부터 있음): idx_match_quotes_pro_created, idx_match_quotes_pro_request, UNIQUE (request_id, pro_id)
```

### 2.6 JSONB 컬럼 GIN 인덱스

동적 폼 데이터(`dynamic_answers`)에 대해 JSON 내부 키 검색이 필요해지면 아래처럼 만든다. **현재 운영 DB에는 이 인덱스가 없다** (GIN 은 `detailed_services.search_tags`·`service_name` 두 개뿐).

```sql
-- 전체 JSONB GIN 인덱스 (JSON 키 존재 여부 검색)
CREATE INDEX idx_match_requests_answers_gin ON match_requests USING GIN (dynamic_answers);

-- 특정 키 경로 검색 최적화 (자주 검색하는 키가 있는 경우)
CREATE INDEX idx_match_requests_answers_path ON match_requests USING GIN (dynamic_answers jsonb_path_ops);
```

### 2.7 DB 스키마 변경 원칙 (무중단 마이그레이션)

```
1. 신규 컬럼 추가 (NULL 허용 또는 DEFAULT 값)
2. 이중 쓰기 — 기존 + 신규 컬럼 동시 업데이트
3. 데이터 마이그레이션 — 기존 데이터를 신규 컬럼으로 복사
4. 구 컬럼 접근 차단 (코드에서 참조 제거)
5. 구 컬럼 삭제 (안전함을 확인한 후)
```

> **❌ 절대 금지**: 기존 컬럼을 한 번에 DROP하거나 RENAME하는 방식 — Supabase는 마이그레이션 롤백이 불완전할 수 있음

---

## 2-A. 2026-12-06 보안 강화 이후 현재 상태

> 적용 SQL: `database/20261206_security_hardening.sql`(운영 DB 적용·검증 완료), `database/20261206_emergency_penalty_view_grants.sql`. 되돌리기: `database/rollback/` 의 같은 이름 `_rollback.sql`. 이 장은 **적용 후** 상태를 적는다.
> 원칙: 사용자가 바꿀 수 있는 값(`user_metadata`, 요청 본문의 id)을 믿지 않고, 판단은 DB 역할과 `auth.uid()` 로 한다.

### 2-A.1 users 읽기 규칙과 역할 판단

- `users` SELECT 는 `user_metadata` 가 아니라 **DB 역할**로 정한다 (`is_staff()`, `get_user_role()`).
  - `users_select_self_or_staff`: 본인 행 또는 직원(ADMIN·ADMIN_OPERATION·ADMIN_VIEWER).
  - ~~`users_select_pro_matched_customers`~~, ~~`users_select_customer_matched_pros`~~: **2026-12-07 삭제** (다른 사람의 users 행 전체 — 전화·이메일·기기 토큰 — 가 보였다). 다른 사람의 이름·사진은 보기 `user_cards` 로만 읽는다 (2-A.12).
  - 예전 정책 `admin_search_users_by_email`, `users_select_jwt_safe` 는 삭제됨 (JWT `user_metadata.role` 을 믿던 구멍).
- **app_metadata 동기화**: 트리거 `trg_sync_role_to_app_metadata` (users AFTER INSERT/UPDATE OF role, status) 가 `auth.users.raw_app_meta_data` 의 `role`·`status` 를 DB 값과 맞춘다. 사용자가 못 바꾸는 값이라 `middleware.ts`·`lib/adminAuth.ts` 는 `app_metadata` 만 보안 판단에 쓴다 (`user_metadata` 는 화면 안내용). 역할이 바뀌면 사용자가 **다시 로그인**해야 토큰에 반영된다.
- 노쇼 통계 뷰 `user_penalty_stats` 는 소유자 권한(RLS 우회)으로 동작하므로 `anon`·`authenticated` 의 INSERT/UPDATE/DELETE 를 회수하고 **로그인 사용자 SELECT 만** 남겼다 (이전에는 뷰로 고객 정보를 바꾸거나 지울 수 있었다).

### 2-A.2 도우미 함수

| 함수                                          | 역할                                                                                                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `is_staff(p_write boolean default false)`     | 호출자의 DB 역할이 직원인지. `p_write=true` 면 쓰기 직원(ADMIN·ADMIN_OPERATION)만. SECURITY DEFINER, authenticated 만 실행                                                |
| `assert_staff(p_write boolean default false)` | 직원이 아니면 `[FORBIDDEN] staff only` 예외. 관리자 RPC 맨 앞에서 호출                                                                                                    |
| `pro_quoted_request(p_request_id uuid)`       | 호출자가 그 요청서에 견적을 보낸 고수인지. RLS 재귀를 피하려고 SECURITY DEFINER. 정책 `match_requests_select_quoted_pro` 가 사용 (견적 보낸 요청은 OPEN 이 아니어도 읽힘) |
| `is_client_request()`                         | 지금 실행 주체가 `anon`/`authenticated`(브라우저)인지. 트리거가 브라우저 요청만 검증할 때 사용                                                                            |

### 2-A.3 알림은 DB 트리거가 만든다

브라우저는 더 이상 남에게 알림을 **쓸 수 없다**. `notifications` INSERT 정책은 `notifications_insert_staff`(쓰기 직원) 하나뿐이고, 옛 `notifications_insert_as_sender` 는 삭제됐다. 아래 트리거 함수는 SECURITY DEFINER 이며 아무도 직접 호출할 수 없다 (권한 전부 회수).

| 트리거                             | 발생 시점                        | 받는 사람 / 종류                                                                                             |
| ---------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `trg_notify_pros_on_new_request`   | `match_requests` INSERT          | 서비스·지역이 맞고 요청을 받는 중인 고수 → `MATCH` (지역 "전체" 포함). 예전의 고객 브라우저 발송 방식을 대체 |
| `trg_notify_customer_on_new_quote` | `match_quotes` INSERT            | 요청서 주인 고객 → `QUOTE`                                                                                   |
| `trg_notify_on_chat_message`       | `chat_messages` INSERT (TEXT 만) | 상대방 → `CHAT`                                                                                              |
| `trg_notify_pro_on_review`         | `reviews` INSERT                 | 해당 고수 → `SYSTEM` (별점 포함)                                                                             |

- 알림 문구는 영어로 한 번 저장된다 (받는 사람 언어별 표시는 미해결).
- 정리: cron `purge-old-notifications` (2-A.7).

### 2-A.4 새 요청서 규칙 (`normalize_new_request`)

`match_requests` BEFORE INSERT 트리거 `trg_normalize_new_request`. 브라우저(`is_client_request()`)에서 들어온 행만 대상:

- `created_at = now()`, `status = 'OPEN'`, `quote_count = 0`, `expires_at = now() + 48시간` 으로 **DB 가 덮어쓴다** (조작한 날짜로 영구 만료 안 되는 요청서 방지).
- 정지(SUSPENDED, 기간 정지는 만료 전) 회원이면 `[SUSPENDED]` 예외.
- 최근 24시간에 5건 이상 올렸으면 `[RATE_LIMIT] You can post up to 5 requests a day.` 예외.

### 2-A.5 채팅·후기 규칙

- **채팅 메시지 INSERT** (`chat_messages_insert_participant`): 본인이 보낸 것(`sender_id = auth.uid()`), `message_type = 'TEXT'`, 내용 1~2000자, 그 방의 고객 또는 고수이고 방 상태가 OPEN/MATCHED, 정지 회원 아님. 시스템 메시지는 **쓰기 직원만** (`chat_messages_insert_staff`).
- **채팅 메시지 UPDATE** (`chat_messages_update_read`): 상대가 보낸 메시지의 **`is_read` 칼럼만** (칼럼 권한 `grant update (is_read)`, 그 외 UPDATE 권한 회수). `mark_messages_as_read` RPC 는 회수돼 쓰지 못한다.
- **채팅방 INSERT** (`chat_rooms_insert_customer_quoted`): 요청서 주인 고객만, 그 요청에 견적을 보낸 고수와의 방만, 상태 OPEN. `(request_id, pro_id)` UNIQUE 인덱스 `chat_rooms_request_pro_uniq`. 옛 `chat_rooms_insert_participant`, `chat_rooms_update_participant` 삭제 (방 상태 변경은 `confirm_match_and_close_others` 같은 RPC 로만).
- **후기 INSERT** (`reviews_insert_matched_customer_only`): 작성자 본인 고객, 별점 1~5, 숨김·메인 노출 표시는 false 로만, 그 고수와의 방이 `MATCHED` 이고 요청도 `MATCHED` 일 때만. DB 제약 `reviews_rating_range CHECK (rating BETWEEN 1 AND 5)`. `submit_verified_review` RPC 는 회수.
- 견적 읽음 표시 `mark_quote_as_read`: 요청서 주인만. 요청 취소 `cancel_request_and_invalidate`, 매칭 확정 `confirm_match_and_close_others`: 요청서 주인(고객)만 (`[NOT_OWNER]`/`[FORBIDDEN]` 예외). 옛 `confirm_match` 는 회수.
- 문의(`inquiries`)·신고(`reports`) 작성 시 관리자 답변·처리 칸은 비워야 하고, `search_fail_logs` 키워드는 1~100자.

### 2-A.6 저장소(storage) 규칙

버킷: `service_images`(공개, 제한 없음), `avatars`·`portfolios`·`quote_images`(공개, 5MB, jpeg/png/webp). 공개 버킷은 주소를 알면 읽힌다 (SELECT 정책 불필요).

- `quote_images`: 비로그인(anon)은 `requests/` 폴더에만 올릴 수 있다 (`qi_anon_request_upload`). 로그인 사용자는 `quotes/`·`templates/`·`requests/`·`inquiries/` 아래에만 올리고(`qi_user_insert`, 둘째 폴더가 `replies` 면 거부), **목록 조회·덮어쓰기는 자기 파일만** (`qi_owner_select`, `qi_owner_update`). 배너·CMS·답변 첨부 같은 나머지 경로는 쓰기 직원만 (`qi_staff_all`). 옛 "Allow public INSERT/SELECT/UPDATE on quote_images", "Public Access", "Pro Update/Upload Access" 는 삭제됨.
- `avatars`: 본인 폴더(`<auth.uid()>/...`)만 수정 (`avatars_own_update`). 옛 "Avatar auth update/upload" 삭제.

### 2-A.7 예약 작업 (pg_cron)

| 작업                          | 시각 (UTC) | 내용                                                                                                                                        |
| ----------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `auto-close-expired-requests` | 15분마다   | `auto_close_expired_requests()` — 만든 지 48시간 지난 OPEN 요청을 `CLOSED` 로. 미열람 견적 환불은 `trg_refund_unread_on_close` 가 자동 수행 |
| `purge-old-notifications`     | 매일 03:30 | 읽은 지 30일 지난 알림, 만든 지 90일 지난 알림 삭제                                                                                         |
| `auto-detect-noshow`          | 매일 03:00 | `auto_detect_noshow()` — 노쇼 집계와 어뷰저 표시 (아래)                                                                                     |
| `expire-bonus-cash`           | 매일 00:00 | `expire_bonus_cash()` — 유효기간이 지난 보너스 캐시를 소멸시키고 원장에 `ADMIN_BONUS_REFUND`(음수)로 기록                                   |

- `auto_close_expired_requests`, `auto_detect_noshow`, `expire_bonus_cash` 는 이제 anon·authenticated 가 직접 못 부른다 (cron 만 실행).
- **`auto_detect_noshow` 는 요청 한 건을 한 번만 센다**: 견적을 열람했는데 매칭이 없고 48시간이 막 지난(지난 하루 안에 만료된) OPEN/CLOSED 요청의 고객만 `users.consecutive_noshow`·`total_noshow` 를 +1 한다 (요청이 만료되는 날 한 번만 반영되는 하루 창을 쓰고, 한 번 실행에서 고객 한 명은 +1 만 오른다). 이어서 3-15-0 조건(`abuse_prevention.md` 3장)에 맞는 고객을 `is_flagged = true`, `flagged_at = now()` 로 표시한다.

### 2-A.8 제거된 트리거 `trg_track_noshow`

`match_requests` 의 `trg_track_noshow`(함수 `fn_track_user_noshow`)는 **삭제**했다. 요청이 취소·만료로 바뀔 때마다 `user_penalty_stats`(뷰)에 INSERT 하려 했는데 뷰에는 없는 칸에 쓰는 코드라 **취소·만료 UPDATE 가 항상 실패**했다. 노쇼 집계는 `auto_detect_noshow` 가 `users` 에 직접 한다. (`fn_track_user_noshow` 함수 본체는 남아 있으나 어떤 트리거도 부르지 않는다.)

### 2-A.9 새 인덱스

알림 `idx_notifications_user_unread_type (user_id, type) WHERE is_read=false`, `idx_notifications_user_created`, `idx_notifications_reference_user`; 채팅 `idx_chat_messages_room_created`, `idx_chat_messages_receiver_unread`, `idx_chat_rooms_customer_created`, `idx_chat_rooms_pro_created`, `chat_rooms_request_pro_uniq`(UNIQUE); 요청서 `idx_match_requests_customer_created`, `idx_match_requests_open_created`, `idx_match_requests_open_category`; 후기 `idx_reviews_pro_created`, `idx_reviews_customer`; 원장 `idx_cash_ledger_pro_created`, `idx_cash_ledger_ref_pro_type`; 추천 `idx_users_referred_by`.

### 2-A.10 회수된 함수 권한

- **직원 확인을 넣고 비로그인(anon) 실행 금지, 로그인만 허용**: `get_all_pro_profiles`, `get_user_emails`, `get_user_last_sign_in`, `get_admin_unread_counts`, `upsert_admin_read_marker`, `get_search_fail_stats`, `map_search_tag_to_category`, `ignore_search_fail_keyword` (이 함수들 안에서 `assert_staff()` 호출). 본인 확인을 넣은 것: `update_nickname`(본인 또는 쓰기 직원), `admin_process_payout`(호출자=관리자 본인, 행 잠금), `cancel_request_and_invalidate`·`confirm_match_and_close_others`·`mark_quote_as_read`(요청서 주인).
- **아무도(anon·authenticated) 직접 호출 불가**: `update_pro_services`, `update_avatar_with_cooldown`, `update_nickname_with_cooldown`, `submit_verified_review`, `confirm_match`, `mark_messages_as_read`, `sync_role_to_app_metadata`, `notify_*` 4개, `auto_close_expired_requests`, `auto_detect_noshow`, `expire_bonus_cash`, `reset_test_transaction_data`(운영 DB 를 비우는 시험용 함수, 함수는 남김).
- 새 함수를 만들면 기본으로 anon 에게도 실행 권한이 붙는다 → 만들 때마다 `revoke all ... from public, anon` 을 같이 쓴다.

### 2-A.11 아직 열려 있는 것

- 전화번호 인증은 **진짜 SMS OTP 가 아니다** (`is_phone_verified`·`phone` 을 브라우저가 직접 저장). `docs/abuse_prevention.md` 8장 참조.
- `banned_keywords` 는 쓰이지 않고, 채팅 보내기 속도 제한이 없다. 견적 설명·후기·요청 답변 길이 제한도 DB 에 없다.
- 백업 테이블 `backup_*_temp` 12개와 `db_function_backups` 가 운영 DB 에 남아 있다 (RLS 켜짐, 일반 사용자 접근 불가). 정리 여부는 별도 판단.

### 2-A.12 개인정보 칸 보호 (2026-12-07)

적용 SQL: `database/20261207_privacy_step1_add.sql`(새 창구) → 화면 배포 → `database/20261207_privacy_step2_restrict.sql`(옛 통로 닫기). 되돌리기는 `database/rollback/` 의 같은 이름. 운영 적용·검증 완료.

- **`pro_profiles` 칼럼 권한**: `anon`·`authenticated` 의 표 전체 SELECT 를 회수하고, `authenticated` 에 공개 칸만 SELECT 를 준다: `pro_id, intro, detailed_intro, region, services, average_rating, review_count, is_phone_verified, facebook_url, nickname, avatar_url, is_accepting_requests, category_ids, is_verified, updated_at`.
  - 막힌 칸: `phone`, `business_registration_no`, `current_cash`, `bonus_cash`, `bonus_expires_at`. 브라우저에서 `select("*")` 나 이 칸을 고르면 `42501 permission denied` 가 난다 → 화면은 `frontend/src/lib/proPrivate.ts` 의 `PRO_PUBLIC_COLUMNS` 를 쓴다.
  - 본인 민감 정보: RPC `get_my_pro_private()` (jsonb: phone, business_registration_no, current_cash, bonus_cash, bonus_expires_at). 관리자: `get_all_pro_profiles()`. 둘 다 SECURITY DEFINER 라 칼럼 권한과 무관.
  - UPDATE·INSERT 권한과 RLS 는 그대로 (본인 행 수정 204 확인).
- **보기 `user_cards`** (`security_barrier`, 소유자 권한): `user_id, role, name, nickname, avatar_url, is_phone_verified` 만. 보이는 행 = 나, 직원, 내 요청에 견적을 보낸 고수, (내가 고수일 때) 내가 견적 보낸 고객·48시간 안 OPEN 요청 고객, 숨기지 않은 후기를 쓴 고객. `authenticated` 만 SELECT. 끼워 읽기는 별칭으로: `pro_profiles(..., users:user_cards(name, nickname, avatar_url))`.
- **전화번호 중복 확인**: RPC `is_phone_registered(p_phone)` — users·pro_profiles·withdrawal_logs 에서 다른 계정의 같은 번호가 있는지 참/거짓만. 예전 브라우저 조회는 RLS 때문에 남의 번호를 못 찾아 중복 차단이 사실상 동작하지 않았다.
- 새 칼럼을 `pro_profiles` 에 추가하면 공개 칸이면 `grant select (새칼럼) on public.pro_profiles to authenticated` 를 같이 실행해야 화면에서 읽힌다.

---

## 3. RLS (Row Level Security) 정책 원칙

### 3.1 기본 원칙

```
모든 테이블은 RLS를 반드시 활성화한다.
RLS 없이 새 테이블을 생성하는 것은 절대 금지.
```

**RLS 활성화 필수**:

```sql
ALTER TABLE new_table ENABLE ROW LEVEL SECURITY;
```

### 3.2 정책 설계 패턴

#### 고객(CUSTOMER) 전용 접근

```sql
-- 본인 데이터만 SELECT 가능
CREATE POLICY "customer_select_own" ON match_requests
  FOR SELECT USING (auth.uid() = customer_id);

-- 본인만 INSERT 가능
CREATE POLICY "customer_insert_own" ON match_requests
  FOR INSERT WITH CHECK (auth.uid() = customer_id);
```

#### 고수(PRO) 전용 접근

```sql
-- 실제 운영 정책: 로그인한 사용자는 OPEN 요청서를 읽을 수 있고, 견적을 보낸 고수는 OPEN이 아니어도 읽는다
CREATE POLICY "match_requests_select_safe" ON match_requests
  FOR SELECT TO authenticated USING (
    get_user_role(auth.uid()) = 'ADMIN'
    OR customer_id = auth.uid()
    OR status = 'OPEN'
  );
CREATE POLICY "match_requests_select_quoted_pro" ON match_requests
  FOR SELECT TO authenticated USING ((SELECT public.pro_quoted_request(request_id)));
```

#### 관리자(ADMIN) 전용

```sql
-- 관리자 판단은 users 를 다시 조회하지 않고 DB 역할 함수(SECURITY DEFINER)를 쓴다 (RLS 재귀 방지)
CREATE POLICY "users_select_self_or_staff" ON users
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid()) OR (SELECT public.is_staff())
  );
```

### 3.3 RLS 완전성 체크 의무 (PHASE 9 준수)

프론트엔드에서 사용하는 모든 CRUD 작업에 대해 RLS 정책이 존재해야 한다.

```sql
-- 정책 존재 여부 확인 쿼리 (새 테이블 또는 신규 CRUD 추가 시 반드시 실행)
SELECT policyname, cmd FROM pg_policies WHERE tablename = '대상_테이블명';
```

**체크리스트**:

- [ ] `SELECT` 정책 존재 여부 확인
- [ ] `INSERT` 정책 존재 여부 확인
- [ ] `UPDATE` 정책 존재 여부 확인 (프론트에서 `.update()` 호출 시 필수)
- [ ] `DELETE` 정책 존재 여부 확인 (프론트에서 `.delete()` 호출 시 필수)

> **사고 사례 (상세)**: PHASE 9 기준
>
> | 단계            | 내용                                                                                                                                                  |
> | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
> | **발단**        | `chat_messages` 테이블에 `SELECT`, `INSERT` 정책만 존재 — `UPDATE` 정책 누락                                                                          |
> | **증상**        | 프론트엔드 읽음 처리 코드(`is_read = true` UPDATE)가 RLS에 의해 **조용히 차단**됨                                                                     |
> | **미발견 이유** | Supabase `.update()` 실패 시 에러가 콘솔에 명시적으로 표시되지 않음 — 응답이 빈 배열로 반환됨                                                         |
> | **결과**        | 읽음 배지가 사라지지 않는 UI 버그로 장기간 미발견                                                                                                     |
> | **해결**        | DB에서 `UPDATE` RLS 정책 추가. (2026-12-06부터 정책은 `is_read` 칼럼만 바꾸게 제한되고 `mark_messages_as_read` RPC는 아무도 못 부르게 회수됨 — 2-A장) |

**재발 방지 규칙**:

1. 프론트엔드에서 `.update()`를 호출하는 테이블 → **반드시** UPDATE RLS 정책 존재 확인
2. 프론트엔드에서 `.delete()`를 호출하는 테이블 → **반드시** DELETE RLS 정책 존재 확인
3. RLS 정책 누락 발견 시 코드 작성 전에 디렉터님께 SQL을 먼저 제공하여 정책 생성
4. 신규 테이블 생성 시 사용 예정인 모든 CRUD 작업에 대한 RLS 정책을 함께 설계

### 3.4 Service Role Key 사용 원칙

| 사용 위치                | 허용 Key           | 이유                        |
| ------------------------ | ------------------ | --------------------------- |
| 프론트엔드 클라이언트    | `ANON_KEY`         | RLS 적용 — 사용자 권한 제한 |
| 서버 사이드 API Route    | `SERVICE_ROLE_KEY` | RLS 우회 — 관리자 작업만    |
| 테스트 스크립트          | `SERVICE_ROLE_KEY` | RLS 우회 — 자동 정리 보장   |
| 프로덕션 클라이언트 번들 | **절대 금지**      | 보안 치명적 취약점          |

---

## 4. N+1 쿼리 금지 원칙 (엄격 적용)

### 4.1 정의

**N+1 패턴**: 리스트 N개를 가져온 뒤, 각 항목에 대해 개별 추가 쿼리를 N번 실행하는 구조.
→ 10만 CCU 환경에서 DB 연결을 N배로 증폭시켜 서비스 전체를 마비시킬 수 있음.

### 4.2 금지 패턴과 대체 방법

#### ❌ 금지 — 루프 내 개별 쿼리

```typescript
// 심각한 N+1 패턴 — 절대 금지
const { data: requests } = await supabase
  .from("match_requests")
  .select("id, pro_id");

for (const req of requests) {
  // N번 추가 쿼리 발생 → DB 연결 N배 증폭
  const { data: pro } = await supabase
    .from("users")
    .select("display_name")
    .eq("id", req.pro_id)
    .single();
}
```

#### ✅ 필수 — 백엔드 JOIN (단일 쿼리)

```typescript
// Supabase 내장 JOIN — 단일 쿼리로 처리
const { data } = await supabase
  .from("match_requests")
  .select(
    `
    id, status, created_at,
    match_quotes (
      id, price, status, is_read,
      users ( id, display_name, avatar_url )
    )
  `,
  )
  .eq("customer_id", userId)
  .order("created_at", { ascending: false });
```

#### ✅ 대안 — `IN` 쿼리 일괄 처리

```typescript
// 여러 ID를 한 번에 조회
const proIds = requests.map((r) => r.pro_id);
const { data: pros } = await supabase
  .from("users")
  .select("id, display_name, avatar_url")
  .in("id", proIds); // 단 1번의 쿼리

// 프론트엔드에서 Map으로 매핑
const proMap = new Map(pros.map((p) => [p.id, p]));
```

#### ✅ 최선 — RPC 함수로 복잡한 JOIN 캡슐화

```sql
-- 복잡한 다중 테이블 JOIN은 RPC 함수로 캡슐화
CREATE OR REPLACE FUNCTION get_customer_quote_list(p_customer_id UUID)
RETURNS TABLE (...) AS $$
BEGIN
  RETURN QUERY
  SELECT mr.id, mr.status, mq.price, u.display_name
  FROM match_requests mr
  LEFT JOIN match_quotes mq ON mq.request_id = mr.id
  LEFT JOIN users u ON u.id = mq.pro_id
  WHERE mr.customer_id = p_customer_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 4.3 Realtime 구독에서의 N+1 방지

```typescript
// ❌ 금지 — Realtime 이벤트마다 전체 재패치
supabase.channel('quotes').on('postgres_changes', { ... }, async () => {
  // 이벤트 발생 시마다 전체 목록 재조회 — N+1 유발
  const { data } = await supabase.from('match_quotes').select('*, users(*)');
  setQuotes(data);
});

// ✅ 올바른 방법 — 변경된 레코드만 부분 업데이트
supabase.channel('quotes').on('postgres_changes',
  { event: 'INSERT', schema: 'public', table: 'match_quotes' },
  (payload) => {
    // 기존 state에 새 레코드만 추가 (재패치 없음)
    setQuotes(prev => [payload.new, ...prev]);
  }
);
```

---

## 5. RPC 함수 설계 원칙

### 5.1 금융 관련 RPC (SECURITY DEFINER 필수)

| RPC 함수                           | 역할                                                                             | 주의사항                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `send_quote_and_deduct_cash()`     | 견적 발송 + 캐시 원자적 차감 (보너스 우선)                                       | `FOR UPDATE` 행 잠금. 본인만 호출. 무료 견적 모드(`quote_free_mode=1`)면 비용 0 |
| `refund_unread_quotes()`           | 미열람 견적 환불 (요청이 OPEN 을 벗어날 때 `trg_refund_unread_on_close` 가 호출) | 원장을 따라 유상은 `REFUND`, 무상은 `BONUS_REFUND` 로 분리 기록. 직접 호출 불가 |
| `admin_manage_cash()`              | 관리자 캐시 수동 조정 (`p_cash_type` REAL/BONUS)                                 | 감사 로그 필수                                                                  |
| `admin_process_payout()`           | 고수 출금 승인·거절                                                              | 호출자 본인이 ADMIN 이어야 하고 행 잠금으로 이중 승인 방지 (2-A장)              |
| `confirm_match_and_close_others()` | 낙찰 확정 + 나머지 방 일괄 종료                                                  | 요청서 주인(고객)만 호출 가능. 원자적 상태 전환                                 |
| `process_referral_reward()`        | 추천 보상 지급 (**추천 프로그램 2026-10-01 종료, `referral_enabled=0`**)         | 중복 지급 방지 UNIQUE 제약                                                      |

### 5.2 RPC 작성 필수 패턴

```sql
CREATE OR REPLACE FUNCTION function_name(...)
RETURNS ... AS $$
DECLARE
  v_result ...;
BEGIN
  -- 1. 행 잠금으로 Race Condition 방어 (금융 로직 필수)
  SELECT ... INTO v_result FROM table_name WHERE id = p_id FOR UPDATE;

  -- 2. 유효성 검증
  IF v_result IS NULL THEN
    RAISE EXCEPTION 'RECORD_NOT_FOUND';
  END IF;

  -- 3. 비즈니스 로직 수행
  ...

  -- 4. 감사 로그 기록 (금융/권한 변경 시 필수)
  INSERT INTO admin_action_logs (...) VALUES (...);

  RETURN ...;
EXCEPTION
  WHEN OTHERS THEN
    -- 트랜잭션 자동 롤백 (Postgres 보장)
    RAISE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 6. 에러 디버깅 순서 (DB 관련)

```
에러 발생 시 반드시 아래 순서로 디버깅:

1. DB/RLS 레이어
   → pg_policies 정책 존재 여부 확인
   → Supabase 대시보드 Error Logs 확인
   → RLS 정책이 올바른 auth.uid() 조건을 가지는지 확인

2. 백엔드 쿼리/RPC 레이어
   → RPC 함수 내 EXCEPTION 메시지 확인
   → JOIN 구조가 올바른지 확인
   → 인덱스가 실제로 사용되는지 EXPLAIN ANALYZE로 확인

3. 캐시 레이어
   → Realtime 구독 이벤트가 올바른 데이터를 전달하는지 확인
   → 클라이언트 state가 최신 DB 값과 동기화되는지 확인

4. 프론트엔드 레이어 (마지막)
   → 위 3단계가 모두 정상인 경우에만 UI 문제로 판단
```

> **절대 금지**: 1~3단계를 건너뛰고 프론트엔드 Fallback으로 우회 처리

---

## 7. 추천인 시스템 DB 스키마

> **2026-10-01 추천 프로그램 종료** (`platform_settings.referral_enabled = 0`, 화면은 `REFERRAL_PROGRAM_ENABLED` 로 감춤). 테이블·RPC 는 남아 있다. 실제 `referral_rewards` 칼럼은 `referrer_id`, `referred_id`, `referrer_role`, `referred_role`, `trigger_event`, `referrer_reward_type`, `referrer_reward_amount`, `referred_reward_type`, `referred_reward_amount`, `status`, `completed_at` 이고, `coupons` 는 `coupon_id`, `owner_id`, `coupon_code`, `discount_amount`, `status`, `source`, `used_by_pro_id` 등이다 (아래 표는 최초 설계).

### 7.1 관련 테이블

#### Table: `referral_rewards`

추천 보상 지급 이력. 중복 지급 방지를 위한 UNIQUE 제약 포함.

| 컬럼명             | 타입              | 설명                                 |
| ------------------ | ----------------- | ------------------------------------ |
| `id`               | UUID (PK)         | 보상 이력 고유 식별자                |
| `referrer_id`      | UUID (FK → users) | 추천인 ID                            |
| `referred_user_id` | UUID (FK → users) | 피추천인 ID                          |
| `reward_type`      | ENUM              | 보상 종류 (BONUS_CREDITS, COUPON 등) |
| `amount`           | INT               | 지급된 Credits 또는 쿠폰 금액        |
| `status`           | ENUM              | 'PENDING', 'PAID', 'REVOKED'         |
| `created_at`       | TIMESTAMP         | 보상 지급 일시                       |

**제약 조건**:

```sql
-- 중복 보상 방지
CREATE UNIQUE INDEX idx_referral_rewards_unique
  ON referral_rewards(referrer_id, referred_user_id);

-- 자기 추천 방지
ALTER TABLE users ADD CONSTRAINT chk_no_self_referral
  CHECK (referred_by != user_id);
```

#### Table: `coupons`

고객이 고수에게 제시하는 쿠폰. 고수가 등록 시 Bonus Credits로 전환.

| 컬럼명       | 타입               | 설명                            |
| ------------ | ------------------ | ------------------------------- |
| `id`         | UUID (PK)          | 쿠폰 고유 식별자                |
| `code`       | VARCHAR(16) UNIQUE | 쿠폰 코드                       |
| `issued_to`  | UUID (FK → users)  | 쿠폰 발급 대상 사용자           |
| `amount`     | INT                | 쿠폰 금액                       |
| `status`     | ENUM               | 'ACTIVE', 'REDEEMED', 'EXPIRED' |
| `expires_at` | TIMESTAMP          | 만료 일시 (기본 1년)            |
| `created_at` | TIMESTAMP          | 발급 일시                       |

> **만료 자동 처리**: 쿠폰 만료를 집행하는 cron 은 현재 없다 (운영 cron 목록은 2-A장). 추천 프로그램이 종료돼 쿠폰 신규 발급도 멈춘 상태다. 재개할 때 `UPDATE coupons SET status='EXPIRED' ...` cron 을 만든다.

### 7.2 users 테이블 컬럼 확장 (추천인)

```sql
-- 추천인 시스템을 위해 users 테이블에 추가된 컬럼
ALTER TABLE users
  ADD COLUMN referral_code VARCHAR(8) UNIQUE,  -- 본인 추천 코드
  ADD COLUMN referred_by UUID REFERENCES users(user_id); -- 추천인 ID
```

### 7.3 추천인 관련 RPC 함수

| RPC 함수                                      | 역할                            | 주의사항                              |
| --------------------------------------------- | ------------------------------- | ------------------------------------- |
| `process_referral_reward(p_referred_user_id)` | 추천 보상 지급 처리             | 중복 지급 방지 UNIQUE 제약 + 트랜잭션 |
| `redeem_coupon(p_pro_id, p_coupon_code)`      | 고수의 쿠폰 등록 → Credits 전환 | 쿠폰 상태 검증 + 만료 체크            |

### 7.4 추천인 보상 매트릭스 (4-Way)

보상 트리거 시점: 피추천인의 **첫 번째 행동** 완료 시

| 추천인 역할 | 피추천인 역할 | 트리거 조건                    | 추천인 보상        | 피추천인 보상      |
| ----------- | ------------- | ------------------------------ | ------------------ | ------------------ |
| Pro         | Pro           | 피추천 Pro의 첫 견적서 발송    | +150 Bonus Credits | +150 Bonus Credits |
| Customer    | Pro           | 피추천 Pro의 첫 견적서 발송    | 할인 쿠폰          | +150 Bonus Credits |
| Customer    | Customer      | 피추천 Customer의 첫 견적 요청 | 할인 쿠폰          | 할인 쿠폰          |
| Pro         | Customer      | 피추천 Customer의 첫 견적 요청 | +150 Bonus Credits | 할인 쿠폰          |

**보상 종류**:

- `BONUS_CREDITS`: `pro_profiles.bonus_cash` 에 적립 (보너스는 `bonus_expires_at` 에 `expire_bonus_cash` cron 이 매일 소멸시킨다. 기간은 `platform_settings.bonus_expiry_days`, 현재 30일)
- `COUPON`: `coupons` 테이블에 발급 (`expires_at` 기반 1년 만료, 만료 집행 cron 은 미구현. 프로그램 종료로 현재 발급 중단)

**`process_referral_reward` 호출 시점**:

- CUSTOMER 첫 견적 요청 후: `auth/complete/page.tsx` 내 `pendingRequestData` 처리 블록에서 fire-and-forget 호출
- PRO 첫 견적서 발송 후: 견적서 발송 API / RPC에서 호출 (별도 구현 필요)

```sql
-- process_referral_reward 핵심 로직 구조 (4-Way 보상 매트릭스 반영)
CREATE OR REPLACE FUNCTION process_referral_reward(p_referred_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_referrer_id   UUID;
  v_referrer_role TEXT;
  v_referred_role TEXT;
BEGIN
  -- 1. 피추천인·추천인 역할 확인
  SELECT role, referred_by INTO v_referred_role, v_referrer_id
    FROM users WHERE user_id = p_referred_user_id;
  IF v_referrer_id IS NULL THEN RETURN; END IF;

  SELECT role INTO v_referrer_role FROM users WHERE user_id = v_referrer_id;

  -- 2. 중복 보상 방지 (UNIQUE 제약: referrer_id + referred_user_id)
  -- 3. 4-Way 매트릭스 분기:
  --    Pro→Pro:       추천인 +150 Credits, 피추천인 +150 Credits
  --    Customer→Pro:  추천인 쿠폰 발급,   피추천인 +150 Credits
  --    Customer→Cust: 추천인 쿠폰 발급,   피추천인 쿠폰 발급
  --    Pro→Customer:  추천인 +150 Credits, 피추천인 쿠폰 발급
  -- 4. referral_rewards 테이블에 이력 기록
  -- 5. 알림 발송
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 7-B. 공개 문서 테이블 (고객지원·약관)

- 원본 정의: `database/update_cms_v2.sql`. RLS: 공개 읽기(`*_public_read`), 쓰기는 관리자 (2026-10-01 보안 강화에서 적용, 되돌리기 파일 `database/rollback/20261001_security_hardening_rollback.sql`; 정방향 SQL 파일은 저장소에 없다 → 운영 DB 정책이 기준).
- `support_categories`: `slug`, `title`(한국어), `title_en`(영어, 2026-12-06), `sort_order`.
- `support_pages`: `category_id`(FK → support_categories), `slug`, `title`(한국어), `title_en`, `content`(한국어), `content_en`(영어), `is_active`, `sort_order`. `(category_id, slug)` 유일.
- `legal_documents`: `document_type`(TERMS/PRIVACY), `version`, `title`(한국어), `title_en`, `content`(한국어), `content_en`, `effective_date`, `is_active`. `(document_type, version)` 유일.
- 언어 규칙: 기본 칸은 한국어, `_en`은 영어(비어 있으면 화면이 기본 칸을 보여 줌).
  - 2026-12-06 `database/20261206_docs_english.sql`로 `_en` 칸을 추가했다. 되돌리기는 `database/rollback/20261206_docs_english_rollback.sql`.
  - 그 전에는 고객지원 제목이 영어였다.

---

## 8. MVP 기획 핵심 정책 통합 (DB 스키마)

### 8.1 하이브리드 동적 폼 데이터 구조

데이터 검색 및 매칭 성능 보장을 위해 핵심 데이터와 유연한 데이터를 분리하여 저장합니다:

- **검색 필수 조건**: 지역, 카테고리 ID, 예산 등 쿼리에 자주 사용되는 핵심 조건은 독립된 인덱싱 컬럼으로 분리합니다.
- **동적 세부 질문**: 그 외의 세부 질문 데이터는 `JSONB` 형태로 분리 저장하여 풀 스캔을 방지하고 무한 확장성을 확보합니다.

### 8.2 동적 폼 JSON 표준 스키마 (dynamic_answers)

**설계 목적 및 규칙**:

- **프론트엔드 UI 자동화**: 앱(Front-end)은 카테고리 수와 무관하게 이 JSON을 읽고 자동으로 챗봇형 질문 화면(UI)을 렌더링해야 합니다. (`DynamicRequestForm.tsx` 등에서 활용)
- **백엔드 파싱 최적화**: 모든 카테고리의 요청서 응답(Answers)은 예외 없이 아래의 규격을 준수하여 `match_requests.dynamic_answers` 컬럼에 저장되어야 합니다. 순서 보장을 위해 JSON 배열(Array) 형태를 사용합니다.

**DB 저장용 JSONB 페이로드 예시**:

```json
[
  {
    "question_id": "q_001",
    "question_type": "SINGLE_CHOICE",
    "question_text": "어떤 청소 서비스를 원하시나요?",
    "answer": "이사/입주 청소"
  },
  {
    "question_id": "q_002",
    "question_type": "MULTI_CHOICE",
    "question_text": "추가로 필요한 옵션이 있나요? (중복 선택 가능)",
    "answer": ["새집 증후군 시공", "냉장고 내부 청소"]
  },
  {
    "question_id": "q_003",
    "question_type": "TEXT_INPUT",
    "question_text": "고수님께 전달할 특이사항을 적어주세요.",
    "answer": "오후 2시 이후에 방문 부탁드립니다. 집에 강아지가 있습니다."
  },
  {
    "question_id": "q_004",
    "question_type": "DATE_PICKER",
    "question_text": "서비스 희망일을 선택해주세요.",
    "answer": "2026-03-15"
  }
]
```
