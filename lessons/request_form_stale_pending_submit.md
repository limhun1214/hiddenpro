# 요청서 휴대폰 인증 후 예전 요청서가 대신 제출되던 문제 (2026-12-06)

## 증상

- 고객이 요청서 A(청소)를 끝까지 작성 → 휴대폰 인증 창에서 인증 → **이전에 쓰다 만 요청서 B(발전기)** 가 대신 제출됐다.
- 2026-12-06 시험에서 실제로 발전기 요청 #34C466 이 잘못 만들어졌다.

## 원인

- `frontend/src/components/customer/DynamicRequestForm.tsx` 의 `handlePhoneVerifyAndSubmit` 은 `localStorage.pendingRequestData` 가 있으면 무조건 그것을 제출했다.
- 이 값은 "로그인 전 작성 → 로그인 후 이어서 제출" 흐름에서만 쓰이는데, 그 흐름을 끝내지 않으면 남아 있다가 나중의 다른 요청서 인증 때 끼어들었다.

## 해결 (main b678126)

- `pendingSubmitRef` 를 두고, 로그인 후 복귀 흐름(`pending_phone_verify_msg` 효과)에서 인증 창을 열 때만 `true`, 지금 화면의 요청서 제출에서 인증 창을 열 때는 `false`.
- 인증 후에는 `pendingRequestData` 를 항상 지우고, `pendingSubmitRef` 가 `true` 일 때만 저장본을 제출한다. 그 외에는 지금 작성한 내용(`doActualSubmit()`)을 제출한다.

## 교훈

- localStorage 에 남겨 두는 "이어서 하기" 값은 그 값을 만든 흐름에서 왔는지 표시(ref·플래그)하고, 쓰면 바로 지운다. 저장소에 값이 있다는 것만으로 어떤 흐름인지 판단하지 않는다.
