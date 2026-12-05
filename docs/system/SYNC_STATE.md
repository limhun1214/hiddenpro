# HiddenPro - SYNC_STATE (현재 작업 동기화 상태)

이 문서는 Claude Sonnet 4.6(AI 에이전트)가 현재 진행 중인 단기 작업의 맥락을 유지하기 위한 휘발성 상태 파일입니다.
작업이 완료되면 [Current Workflow]는 비워집니다.

## [Current Workflow]

- 2026-12-06: 사용자 승인(OK)으로 모바일 우선 전체 디자인 개편 시작. 1단계 = 공통 디자인 규칙(글자 단계·버튼 48px·입력 16px·간격·모서리)·공통 부품, 상단바·하단 탭 통일(로그인 전에도 노출), 메인 짧게 재구성, 로그인 창, 아이콘 글꼴 경량화. 기능 로직·DB·금융 RPC·middleware·후로그인 흐름 변경 없음. 메인을 미리보기에 올려 방향 확인 후 2단계(고객 화면)·3단계(고수 화면)·4단계(지원·약관·404) 진행. 시작 전 현재 작업 트리를 되돌릴 지점으로 커밋. 서비스 공개 페이지·sitemap은 별도 세션이 공용 파일을 피해 진행.

- 2026-10-01: 사용자 요청으로 관리자 화면 디자인 개편. 메뉴/통계/목록/상세/모달을 메인 브랜드와 통일하고 반응형 탐색 개선. DB·금융 RPC·권한 필터·관리 동작 유지, 타입/린트/빌드 및 시각 검증 후 기존 Cloudflare 경로로 반영.
- 2026-10-01: 무료 운영 1단계(견적 비용 0 + 고수 하루 견적 한도 10건 + 결제 화면 숨김) 및 유료 전환 대비 설계. `platform_settings`에 `daily_quote_limit`·`payment_enabled` 추가, `send_quote_and_deduct_cash` 서버 단가 산정·본인 확인·일일 한도 검사, `charge_pro_cash` 일반 사용자 실행 권한 회수, 관리자 Billing Controller·고수 견적/지갑 화면 조건부 노출. DB 변경은 SQL 파일로 디렉터 직접 실행.
- 2026-12-06: 검색 개선 1단계(디렉터 OK). `public/robots.txt`·`public/sitemap.xml`(생성 스크립트) 추가, `/services` 허브(활성 서비스 전체 → 요청서 연결)와 `/services/[slug]` 소개 16개(서버 전용 한/영 본문 `src/lib/servicePages.ts`), 로그인 전용 구역 segment layout noindex. DB·RLS·금융 RPC 변경 없음, 새 화면 DB 호출 0회. 모바일 디자인 개편과 동시 진행 중이라 공용 파일(layout·globals.css·ClientLayout·GlobalFooter·PCTopNav·LandingExperience·tailwind)은 2단계(개편 후: metadataBase·홈/요청서 canonical·푸터/메인 링크)로 미룸.

## [Next To-Do]
