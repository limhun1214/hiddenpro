# 미리보기 주소에서 로그인 확인하기 · 테스트 고수 계정 (2026-12-06)

## 함정 1 — 미리보기에서 로그인하면 운영 주소로 튕긴다

- 증상: `https://<브랜치>.hiddenpro.pages.dev` 에서 Google 로그인 → `https://hidden-pro.com/?code=...` 로 돌아오고, 양쪽 모두 로그인되지 않는다.
- 원인: Supabase Auth의 Redirect URLs 허용 목록에 미리보기 주소가 없으면 Site URL(운영)로 보낸다. 로그인 확인값(PKCE)은 미리보기 쪽 브라우저 저장소에 있어서 운영에서도 로그인 교환이 실패한다.
- 해결(2026-12-06 적용): Supabase → Authentication → URL Configuration → Redirect URLs에 `https://*.hiddenpro.pages.dev/**` 추가. Site URL(`https://hidden-pro.com`)은 그대로 둔다(바꾸면 운영 로그인 깨짐).
- 안전성: `*.hiddenpro.pages.dev` 하위 주소는 우리 Cloudflare Pages 프로젝트 배포만 만들 수 있다.
- 참고: HiddenPro 프로젝트는 Supabase **limhun1214** 계정(조직 "limhun1214's Org", 프로젝트 HiddenPro-Production) 소속. callingu1004 계정(Globalling 조직)에는 없다.

## 함정 2 — 이미 가입한 고객 계정은 "고수로 가입"해도 고수가 되지 않는다

- `app/auth/complete/page.tsx`: 기존 회원은 DB 역할을 그대로 쓰고(역할 충돌 안내만 표시) 새 역할로 바꾸지 않는다.
- 고객 → 고수 전환은 DB에서 `users.role = 'PRO'` + `pro_profiles` 1줄(pro_id, current_cash 0) 추가. 그 뒤 **로그아웃 → 다시 로그인**해야 새 토큰에 역할이 반영된다 (2026-12-06 보안 강화 이후에는 DB 트리거 `trg_sync_role_to_app_metadata` 가 `app_metadata.role` 을 자동으로 맞추고 미들웨어는 그 값을 읽는다. 그 전에는 `user_metadata.role` 이었다).
- 2026-12-06 테스트 고수: `bapzocs@gmail.com`. SQL·되돌리기: `database/20261206_test_pro_bapzocs.sql`.

## 함정 3 — 운영 DB에 데이터가 없으면 로그인 화면의 절반은 빈 화면만 보인다

- 2026-12-06 기준 요청·견적·채팅·리뷰 0건. 견적 카드·견적 상세 창·고수 견적 보내기·채팅방은 측정 불가.
- 첫 실제 요청이 생기거나, 테스트 고객 → 테스트 고수 흐름으로 요청 1건을 만든 뒤 375px에서 다시 잰다(테스트 데이터는 확인 후 지우는 SQL을 함께 남긴다).

## 측정 방법

- 에고 브라우저에서 로그인 상태를 유지한 채 `page.cdp("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, mobile: true })` 로 휴대폰 너비를 흉내 내고, `page.evaluate()` 로 13px 미만 글자·44px 미만 누르는 곳·가로 넘침·16px 미만 입력칸을 센다. 끝나면 `Emulation.clearDeviceMetricsOverride`.

## 함정 3 이후 — 시험 데이터로 잰 결과와 지우는 법 (2026-12-06 실행)

- 테스트 고객 `limhun7112` 로 운영(hidden-pro.com)에서 요청서 2건 → 미리보기에서 고수 `bapzocs` 로 견적 1건(1500) → 고객이 채팅 1개. 무료 운영이라 캐시 차감 0건.
- 견적 카드·견적 상세 창·고수 견적 보내기 확인 창·보낸 견적 탭·채팅 목록·채팅방 모두 375px 측정 통과(고친 것은 main b678126).
- 지우기: `database/20261206_test_flow_cleanup.sql`. `match_requests` 를 지우면 `match_quotes`·`chat_rooms`·`chat_messages`·`reports`·`reviews` 가 FK cascade 로 함께 지워진다. 알림(`notifications`)은 따로 지운다. 상태 UPDATE 는 노쇼·환불 트리거가 돌 수 있어 쓰지 않는다.
- Supabase SQL 편집기 자동화 주의:
  - 글자를 입력하면 편집기가 괄호·따옴표를 자동으로 닫아 끝에 `)` 가 붙는다 → `window.monaco.editor.getModels()[0].setValue(sql)` 로 넣고 `getEditors()[0].focus()` 후 Ctrl+Enter.
  - DELETE·UPDATE 가 있으면 "Potential issue detected" 확인 창이 뜬다 → `Run query` 를 눌러야 실행된다.
  - 결과 칸이 길면 잘리므로 긴 목록은 한 줄씩 나오게 쿼리를 짠다.
