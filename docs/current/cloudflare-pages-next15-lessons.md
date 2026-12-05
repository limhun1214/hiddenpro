# Cloudflare Pages / Next 15 배포 호환성 — 2026-10-01

## 생성되는 404 페이지

`globalNotFound`를 켜도 Next 15.5.26은 `app/not-found.tsx`를 전역 404의 loader tree에 함께 포함한다. 이 컴포넌트에서 `getLocale()` → `cookies()`를 호출하면 `/_not-found`가 동적으로 분류된다. 기존 next-on-pages 어댑터는 이 Node 함수를 배포하지 못한다.

- 전역 404는 `app/global-not-found.tsx`의 독립 HTML 문서로 구성한다.
- route-level 404는 클라이언트 `useLocale()`로 기존 provider의 언어를 읽는다.
- 루트 layout과 404에 Edge를 선언하면 정적 생성을 막으므로, 실제 서비스 경로에만 Edge 선언을 유지한다.
- `next build`의 `○ /_not-found`와 실제 미존재 URL의 HTTP 404를 모두 확인한다.

## 요청서의 비동기 청크

`next/dynamic`의 `ssr: false`로 요청서를 불러오면 이 어댑터에서 빌드는 통과하지만 `/request` 실행 시 `async__chunk_61135 is not defined`가 발생했다. 요청서 모듈을 경로 번들에 직접 포함하고, guard에서 hydration 이후 렌더하면 브라우저 상태 의존 동작을 보존하면서 비동기 청크 변환을 피할 수 있다.

## 검증 원칙

Next 로컬 빌드 성공만으로 Pages 배포 호환성을 판정하지 않는다. Cloudflare 미리보기 빌드와 공개 경로 HTTP 응답, 브라우저 요청서 렌더를 확인하고 운영에 반영한다. 어댑터는 유지보수가 중단되었으므로 장기적으로는 Cloudflare OpenNext/Workers 전환을 별도 검토한다.
