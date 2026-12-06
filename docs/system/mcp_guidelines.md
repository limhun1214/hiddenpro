# MCP 도구 활용 원칙 (Vibe Coding Toolchain)

> 2026-12-06 정리: 프로젝트 `CLAUDE.md`(MCP 활용 원칙·활성화 정책)와 맞췄다. 이전 판은 "DDL/DML 도 에이전트가 자동 실행하라"고 적어 `CLAUDE.md`의 "읽기 전용 + SQL 은 디렉터가 실행" 규칙과 충돌했다. 충돌하면 `CLAUDE.md` 가 우선한다.

프로젝트 개발 중 다음 상황이 발생하면, 해당하는 MCP 도구를 활용한다. 동시에 켜 두는 MCP 는 작업 도메인에 필요한 2~3개로 제한한다.

## DB 스키마 확인 및 쿼리 (`supabase-postgres`)

- **읽기 전용(SELECT)으로만** 쓴다. 코드 작성 전 `docs/supabase_schema.md` 와 함께 실제 테이블/컬럼/타입/함수 정의를 직접 조회해 교차 검증한다.
- 함수·트리거·정책·예약 작업의 실제 동작은 저장소 SQL 이 아니라 **운영 DB** 가 기준이다 (`lessons/db_functions_check_live_not_repo.md`).
- 스키마 변경(DDL)·데이터 조작(DML)이 필요하면 직접 실행하지 말고, **되돌리기 SQL 과 함께 마이그레이션 SQL 파일을 `database/` 에 작성**해 디렉터에게 전달한다. 디렉터가 Supabase SQL Editor 에서 실행한다.

## 인프라 제어 및 엣지 배포 (`cloudflare`)

- 도메인 설정, Pages 배포 상태 확인, (필요 시) D1/KV/R2 리소스 조회·관리에 쓴다. Cloudflare 전면 사용 승인됨 (2026-03-27 디렉터 공식 승인).
- 현재 실제 사용 중인 Cloudflare 리소스는 Pages 뿐이다 (`docs/system_architecture.md` 1.2).

## 형상 관리 (`git`)

- 현재 브랜치 상태 파악, 커밋 이력 조회, 변경 사항(Diff) 확인에 쓴다. 커밋 전 `git diff --name-only` 로 누락 파일을 대조한다 (`lessons/commit_missing_files.md`). 같은 폴더를 여러 세션이 쓰므로 내 파일만 경로를 지정해 `git add` 한다 (`lessons/shared_folder_parallel_sessions.md`).

## 프로젝트 장기 기억 (`memory`)

- 기본 비활성. ECC 세션 훅이 대신한다. 꼭 필요할 때만 켜서 핵심 아키텍처 결정·비즈니스 규칙을 기록·조회한다.

## UI/UX 디자인 (`stitch`)

- 프론트엔드 컴포넌트 설계, 디자인 시스템(`src/app/design-system.css` 의 `ds-*`) 기반 화면 생성·수정에 쓴다.
