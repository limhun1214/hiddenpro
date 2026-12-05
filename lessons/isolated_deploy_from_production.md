# 운영 기준 분리 배포와 worktree 로컬 실행 함정 — 2026-12-06

## 상황

- 검색 개선(서비스 공개 페이지) 작업 중, 같은 폴더의 다른 세션이 "개편 전 체크포인트" 커밋(70111cf)을 만들었다.
- 이 커밋에는 아직 운영에 나가지 않은 2026-10-01 작업이 들어 있었다. 무료 견적 모드는 DB 마이그레이션 SQL이 먼저 실행돼야 하는 변경이다.
- 현재 브랜치 HEAD를 그대로 배포하면, DB 준비가 안 된 코드까지 운영에 함께 나갈 위험이 있었다.

## 해결

1. 운영 커밋(`origin/main`, 당시 fdb5e14)에서 별도 브랜치로 worktree를 만든다: `git worktree add -b <branch> <경로> origin/main`.
2. 이번 작업 파일만 복사한다. 공용 파일(messages json 등)은 운영 버전에 같은 변경만 적용한다.
3. 그 worktree에서 typecheck·lint·build를 돌리고 커밋한다.
4. 브랜치를 push해 Cloudflare 미리보기로 검증한 뒤, `origin/main`이 조상인지 확인하고 fast-forward로 main에 push한다.
5. 공용 json에 넣는 블록은 양쪽 브랜치에서 같은 위치(파일 맨 앞 키)에 같은 내용으로 넣는다. 나중에 작업 브랜치를 main과 합칠 때 충돌이 나지 않는다.

## 함정: worktree의 node_modules 정션

- 원본 `frontend/node_modules`를 정션(junction)으로 연결한 worktree에서 `next build`는 성공한다.
- 하지만 `next start`/`next dev`는 기존 화면까지 모두 500을 낸다. 오류: `Could not find the module ... in the React Server Consumer Manifest`
- 원인: Next가 모듈 실제 경로(원본 폴더)와 worktree 경로를 다르게 인식해 RSC 매니페스트가 어긋난다.
- 대응
  - 이 구성에서 로컬 실행 결과로 코드 문제를 판단하지 않는다.
  - 실제 실행 검증은 Cloudflare 미리보기(`<브랜치>.hiddenpro.pages.dev`)에서 한다.
  - 로컬 실행이 꼭 필요하면 worktree에 `npm ci`로 별도 설치한다.

## 체크

- 배포 전 `git log origin/main..HEAD`로, 미배포 커밋이 섞이지 않았는지 확인한다.
- DB 선행 SQL이 필요한 커밋은 디렉터가 SQL을 실행한 것을 확인하기 전까지 운영 main에 올리지 않는다.
