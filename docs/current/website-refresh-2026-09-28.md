# HiddenPro 웹 리뉴얼 — 2026-09-28

> 이 문서는 2026-10-01 기준 기록이며 현재와 다를 수 있음 (현재 홈은 `app/page.tsx` 서버 껍데기 + `HomePageClient.tsx`, 디자인은 `design-system.css` `ds-*`).

## 적용 범위

- 메인을 딥그린·크림색의 새로운 편집형 레이아웃으로 재구성. 큰 타이포그래피, 서비스 탐색, 실제 후기, 이용 단계, 전문가 등록, FAQ 구성.
- 메인 검색/CMS 데이터를 `LandingExperience.tsx`로 분리. 기존 소셜 로그인·가입·계정 상태 흐름은 `app/page.tsx`에 유지.
- 공통 내비게이션·푸터·로고·타이포그래피·포커스 스타일을 변경하고 요청·견적·채팅·프로필·지갑·리뷰·지원·관리자 화면의 브랜드 색상과 작은 라벨을 통일.
- 태블릿 768–1023px에서 주 내비게이션이 사라지던 문제 해결. 로그인·안내 모달의 키보드 포커스, Escape, 본문 바로가기 추가. 일반 내부 페이지는 문서 스크롤, 채팅방은 고정 높이 유지.
- 기존 가상 후기·12k+ 전문가 수 등 확인되지 않은 홍보 데이터를 삭제. 후기에는 실제 CMS 노출 데이터만 사용. 데이터 로딩 실패를 빈 검색 결과와 구분.
- 검색 방향키/Enter, 현재 요청서 경로로 오래된 CMS 링크 변환, 가입 오류 표시와 중복 로그인 클릭 방지.
- 관리자 권한 변경 API가 요청 본문 관리자 ID를 신뢰하던 취약점 수정. Auth `getUser()`로 세션 검증 후 활성 ADMIN 역할을 DB에서 확인. 비인증 요청은 401, 권한 부족은 403. 외부 DB 스키마·금융 RPC 변경 없음.
- Next.js 14.2.3 → 15.5.26. 기존 React 18 및 Edge runtime 유지. `cookies()` await, client dynamic import, 동적 경로 params 호환 처리. `typecheck`와 실제 ESLint 명령 추가.

## 새 메인 이미지

- 사용 파일: `frontend/public/images/hero-craftsman.webp` (1120×1400, 126,616 bytes).
- 원본: `frontend/public/images/hero-craftsman.png`.
- 생성 방법: 내장 ImageGen. 실제 고객이나 전문가의 활동 기록이 아닌 브랜드용 생성 이미지.
- 메인에는 2026-09-28 00:00 KST 이전의 기존 CMS 배너 대신 새 로컬 이미지를 사용. 이후 관리자가 새로 업로드한 CMS 배너는 계속 우선 적용. 운영 DB를 직접 수정하지 않음.
- 프롬프트: “Use case: photorealistic-natural. Asset type: premium home-services marketplace landing page hero photo. Create a completely new high-end editorial photograph for HiddenPro, no reference image. A friendly Filipino male craftsman in his early 30s wearing a plain deep forest-green cotton work shirt with rolled sleeves and a natural beige canvas work apron, carefully installing a beautiful light oak floating shelf in a bright modern lived-in home. Candid side three-quarter view, focused on his work with relaxed natural expression, not looking into camera. One hand supports the shelf, other hand uses a small cordless drill naturally and safely. Tasteful warm cream plaster wall, leafy plant at edge, muted sage furnishings and subtle sunlight from a side window. Visible realistic natural skin, linen and timber textures. Frame medium-wide at eye level, subject slightly right of center, body and task both visible, enough margin for a tall rounded crop. Warm natural daylight, gentle shadows, calm confident human mood, elegant magazine lifestyle photography, 35mm lens. Vertical 4:5 composition. Avoid certificates, awards, text, logos, watermark, badges, staged handshakes, collage, cheesy stock-photo pose, extreme blur, oversaturation, extra hands or fingers. Entire image is photographic, no interface or typography.”

## 검증 결과

- 추가 요청: 로그인/가입 창도 메인 사진과 같은 딥그린 `#173e31`, 크림 `#f7f8f2`, 세이지 톤으로 통일. 로고 헤더, 소셜 버튼, 약관, 로그인 필요 안내 및 인증 처리 화면에 적용. 기존 OAuth 동작은 유지.

- `npm run typecheck`: 통과.
- `npm run lint -- --quiet`: 오류 0. 기존 Hook 의존성 및 img 최적화 등 경고는 남아 있음.
- `NEXT_BUILD_DIR=.next-login npm run build`: 로그인 색상 변경을 포함한 전체 경로 프로덕션 빌드 통과. 빌드 로그는 `docs/current/redesign-preview/build-verification.log`.
- Windows에서 기존 `.next` 파일이 잠겨 변경이 갱신되지 않는 문제를 피하기 위해 별도 빌드 디렉터리 옵션 추가. 임시 빌드 디렉터리는 Git 제외.
- 실제 브라우저에서 메인 새 이미지 로딩, 가로 넘침 없음(1280px·390px), 모바일 메뉴, 로그인 모달·Escape, 검색 추천·방향키·Enter → 선택한 서비스가 반영된 요청서 진입 확인.
- 820px 요청 화면에서 모바일 내비 표시·데스크톱 내비 숨김 확인. 일반 공개 화면은 로그인 없는 세션으로 검증.
- 추가 로그인 검증: PC·390px 모바일에서 딥그린 헤더/버튼과 크림 본문 확인. 모바일 dialog 358px, 화면 390px로 가로 넘침 없음. 닫기 버튼 초기 포커스 및 Escape 닫기 후 로그인 버튼으로 포커스 복원 확인. 소셜 로그인 계정 전송은 실행하지 않음.
- HTTP: `/`, `/request`, `/legal/TERMS`, `/legal/PRIVACY`, `/support/business-info`, `/support/customer/refund` 모두 200. 존재하지 않는 페이지 404.
- 로그인하지 않고 관리자 ID를 본문에 넣은 권한 변경 요청 401 확인. 실제 사용자 권한 변경·운영 데이터 쓰기는 실행하지 않음.
- `locale=ko`의 HTML 언어·한국어 메인 제목 확인. 기존 번역 값 보존.
- 스크린샷: `docs/current/redesign-preview/`.

## 운영 배포 및 후속 확인

1. (당시 기록) `middleware.ts` 는 변경하지 않았고 `user_metadata.role` 을 믿는 구조가 남아 있었다. **2026-12-06 보안 강화로 해결됨**: 미들웨어·`adminAuth.ts` 는 `app_metadata` 만 믿고 DB 가 `app_metadata` 를 동기화한다 (`docs/supabase_schema.md` 2-A.1). 예외 시 통과(fail-open)하는 `catch` 구조는 별도 검토 대상이다.
2. 로그인한 고객/PRO/관리자의 실계정 화면과 실제 견적 발송·결제·환불·채팅 전송은 미실행. 운영 데이터에 영향을 주는 회귀 테스트는 별도 필요.
3. `npm audit`은 레지스트리 보안 API 네트워크 오류로 결과를 얻지 못함. 취약점 0건으로 판정하지 않음.
4. 2026-10-01 Cloudflare 미리보기/운영 배포 완료. `https://hidden-pro.com/`에서 새 메인 이미지와 로그인 창 확인, 요청서를 포함한 주요 공개 경로 200 검증. 배포 ID와 호환성 수정 내역은 [배포 기록](deployment-2026-09-28.md) 참조.
5. 매우 큰 기존 파일(`admin/page.tsx`, `DynamicRequestForm.tsx`)의 기능별 분리는 후속 유지보수 과제.

(참고: 당시 보존했던 `docs/current/task.md` 는 일회성 버그 메모(추천인 조회 RPC)로, 해당 RPC 가 이미 운영 DB 에 있어 2026-12-06 에 삭제했다.)
