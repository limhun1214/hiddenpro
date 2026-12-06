# 칼럼 권한으로 개인정보 칸 막기 — select("*")·끼워 읽기가 통째로 깨지는 함정 (2026-12-07)

## 무엇이 문제였나

- `pro_profiles` SELECT 정책이 `USING (true)` 라 로그인한 누구나 모든 고수의 `phone`·`business_registration_no`·`current_cash`·`bonus_cash` 를 읽을 수 있었다.
- `users` 의 교차 읽기 정책 두 개(`users_select_pro_matched_customers`, `users_select_customer_matched_pros`)가 **행 전체**를 열어 줘서, 고수는 48시간 안 요청을 낸 모든 고객의 전화·이메일·기기 토큰을, 고객은 견적 보낸 고수의 같은 정보를 읽을 수 있었다.
- RLS 는 행만 거른다. 칸을 숨기려면 칼럼 권한이나 보기(view)가 필요하다.

## 함정

1. 표 SELECT 를 회수하고 칼럼 몇 개만 다시 주면, 브라우저의 `select("*")` 와 끼워 읽기 `pro_profiles(*)` 는 **0행이어도** `42501 permission denied for table` 로 통째로 실패한다. 칸 하나만 막힌 게 아니라 화면 전체가 빈다.
2. 관리자도 브라우저에서는 `authenticated` 역할이다. 칼럼 권한은 행 조건이 없으므로 관리자 화면의 직접 조회도 같이 막힌다 → 관리자 데이터는 SECURITY DEFINER RPC(`get_all_pro_profiles`)로 읽어야 한다.
3. `users` 는 관리자 화면이 전화·이메일을 직접 읽어서 칼럼 권한을 쓸 수 없었다 → 교차 읽기 정책을 지우고, 안전한 칸만 담은 보기 `user_cards` 를 따로 만들었다.
4. 조건 검사 `.eq("phone", …)` 도 그 칸의 SELECT 권한이 필요하다 (WHERE 에 쓰인 칸). 중복 번호 확인은 RPC `is_phone_registered` 로 옮겼다.

## 해결 순서 (화면이 중간에 깨지지 않게)

1. **새 창구 SQL**(추가만): `get_my_pro_private()`, `is_phone_registered()`, 보기 `user_cards`(`security_barrier`).
2. **화면 배포**: 공개 칸 상수 `PRO_PUBLIC_COLUMNS`, 다른 사람 이름은 `from("user_cards")`, 끼워 읽기는 별칭 `users:user_cards(name, nickname, avatar_url)` (기존 `.users` 접근 코드 그대로).
3. 운영·미리보기에 새 코드가 올라간 것을 확인한 뒤 **옛 통로 닫기 SQL** (표 SELECT 회수 + 공개 칸 GRANT, 교차 정책 DROP).
4. 고객·고수 세션으로 REST 를 직접 불러 막힘(403)·열림(200)을 확인하고, 데이터가 있는 상태로 화면을 열어 이름이 "Unknown" 으로 나오는 곳을 찾는다. (이번에 `customer/my-reviews` 의 고수 이름 조회 하나를 놓쳐 추가로 고쳤다 — `-A3` 같은 좁은 grep 은 여러 줄로 나뉜 쿼리를 놓친다.)

## 확인된 사실

- PostgREST 는 보기의 칸이 원래 표의 외래키 칸을 그대로 가리키면 보기도 끼워 읽기 관계로 인식한다 (`pro_profiles(…, users:user_cards(…))` 200).
- 표 SELECT 를 회수해도 `PATCH` (Prefer: return=minimal) 는 WHERE 칸(`pro_id`)만 SELECT 권한이 있으면 동작한다 (204).
- 새 칼럼을 추가할 때 공개 칸이면 `grant select (칼럼) on public.pro_profiles to authenticated` 를 잊지 말 것.

관련: `database/20261207_privacy_step1_add.sql`, `database/20261207_privacy_step2_restrict.sql`, `docs/supabase_schema.md` 2-A.12, `docs/nextjs_frontend.md` 8.2-A.
