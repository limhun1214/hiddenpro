# 2026-09-28 웹 리뉴얼 배포 기록

> 이 문서는 2026-10-01 기준 배포 기록이며 현재와 다를 수 있음 (현재 배포 방식은 `npm run build:pages`, 운영 주소 hidden-pro.com).

- 사용자 지시: 디자인·새 메인 이미지·로그인 색상 변경 운영 배포.
- 기존 운영: Cloudflare Pages `hiddenpro`, 도메인 `hidden-pro.com` 및 `hiddenpro.pages.dev`.
- 원격 저장소: `limhun1214/hiddenpro`, 운영 브랜치 `main`.
- 배포 검증 브랜치: `codex/website-refresh-2026-09-28`.
- 기존 정상 운영 배포 ID: `b52d5502-d085-4710-978e-826604e2cac9` (커밋 `f363939ae9cb87d77a7af2baddaab562d57e6ca9`). 문제 시 이 배포로 Cloudflare Pages rollback 가능.

## 배포 환경 보정

1. Cloudflare의 npm 10.9.2 `npm ci`에서 lock에 누락된 `@swc/helpers@0.5.23`을 확인. 같은 npm 버전으로 lock 보정 후 clean-install dry-run 통과.
2. 기존 `npx @cloudflare/next-on-pages@1`이 최신 Wrangler 4.142의 Workers 타입 5.x와 어댑터의 타입 4.x 요구 충돌로 설치 실패.
3. `npm run build:pages`에 `@cloudflare/next-on-pages@1.13.16` 및 `wrangler@4.100.0` 고정. 강제 peer 무시 없이 기존 Pages 빌드 방식 유지.
4. 미리보기에 운영과 동일한 `nodejs_compat` 플래그 적용. 환경 변수 값과 DB는 변경하지 않음.
5. Next 컴파일을 통과한 뒤 생성되는 `/_not-found`가 Node 런타임으로 분류되는 문제 확인. `globalNotFound`만 추가해도 함께 포함되는 `app/not-found.tsx`의 서버 `getLocale()` 호출 때문에 정적 생성이 중단됨. 2026-10-01에 루트/404의 Edge 선언 제거와 route-level 404의 `useLocale()` 전환 후 로컬 빌드에서 `○ /_not-found` 정적 생성 확인. 전역 404는 독립 문서를 쓰고 한국어 쿠키는 hydration 후 반영. 일반 페이지의 명시적 Edge 선언과 인증·견적 로직은 유지.
6. Windows에서 next-on-pages의 shellac/Vercel 실행 제약을 확인하여 실제 어댑터 검증은 Cloudflare Linux 빌드에서 수행.
7. `a29d0f6` 미리보기 배포 `d7de3e82-661c-469b-91fd-8afcc0bcb01f` 빌드/배포 성공. 메인·약관·사업자 정보 200, 없는 주소 404, 새 hero 이미지 200, 비인증 관리자 승급 요청 401 확인. `/request`만 500으로 `async__chunk_61135 is not defined` 발견. Pages의 비동기 청크 변환 문제를 피하도록 요청서 컴포넌트를 해당 경로 번들에 직접 포함하고 hydration 이후 렌더하는 기존 동작 유지. `fdb5e14` 수정 후 타입 검사 및 린트 오류 검사 통과.
8. GitHub 기본 저장 계정 `hun191214`는 기존 원격 `limhun1214/hiddenpro`에 쓰기 권한이 없어 403. 기존 저장 계정 `limhun1214`를 명령 단위로 명시하여 정상 push. 계정 기본값·저장소 소유자·remote 변경 없음.

기존 next-on-pages는 유지보수 중단된 어댑터이며 Next 공식 peer 범위는 15.5.2까지이다. Next 15.5.26의 실제 Cloudflare 미리보기 빌드와 주요 화면 검증을 거쳐 운영 적용한다. 이후 OpenNext/Workers 전환은 별도 인프라 유지보수 과제다.

## 결과

- 완료일: 2026-10-01 (Asia/Seoul).
- GitHub `main`: `fdb5e1422078f0cfdbb836f6ed456316c7ee5f76` (fast-forward push).
- 검증 완료 미리보기: `d310697a-f47e-4c21-a6d7-3e3b75aff48d`.
- 운영 배포: `bef1e0d0-48bb-4463-95fe-2a3c4a6d5e16`, Cloudflare deploy 단계 success.
- 운영 주소: https://hidden-pro.com/
- 운영 HTTP 검증: `/`, `/request`, `/legal/TERMS`, `/legal/PRIVACY`, `/support/business-info`, `/support/customer/refund` 200. 없는 주소 404. 새 이미지 200 (126,616 bytes). 비인증 `/api/admin/promote` POST 401.
- 미리보기 추가 검증: 한국어 쿠키의 `lang=ko`, PC/390px 요청서 카테고리 선택 후 다음 질문 표시, 콘솔 오류 없음.
- 운영 브라우저: 교체된 craftsman 이미지 실제 로딩 및 녹색/크림 로그인 모달 확인. 증빙 `redesign-preview/production-home-desktop.png`, `production-login-desktop.png`.
- 소셜 로그인 완료 및 실제 견적 제출·결제·채팅 전송은 수행하지 않음. 당시 남긴 middleware 보안 부채는 2026-12-06 보안 강화로 해결됨.
- 복구: 필요 시 위의 기존 정상 배포 `b52d5502-d085-4710-978e-826604e2cac9`를 Cloudflare Pages rollback 대상으로 사용. 운영 DB 변경 없음. (`docs/current/task.md` 는 2026-12-06 에 삭제됨)
