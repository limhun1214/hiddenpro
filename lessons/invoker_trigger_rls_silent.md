# INVOKER 트리거가 RLS 에 막혀 오류 없이 아무것도 안 하는 함정 (2026-12-06)

## 증상

고객이 후기를 남겨도 고수의 `average_rating`·`review_count` 가 바뀌지 않았다. 오류 메시지는 어디에도 없었다.

## 원인

- 후기 INSERT 트리거 함수 `update_pro_rating` 이 **SECURITY INVOKER**(기본값)였다. 트리거는 후기를 쓴 **고객 권한**으로 `pro_profiles` 를 UPDATE 한다.
- `pro_profiles` UPDATE 정책은 본인 행(`pro_id = auth.uid()`)만 허용한다. 고객에게 고수 행은 안 보이므로 UPDATE 는 **0행**이 되고, PostgreSQL 은 이것을 오류로 보지 않는다.

## 해결

- 남의 행을 고치는 집계 트리거는 `SECURITY DEFINER` + `SET search_path = public` 로 만든다. 숨긴 후기는 평균에서 빼고, `pro_id` 가 바뀌는 UPDATE 도 양쪽 고수를 다시 계산한다.
- 적용: `database/20261206_fix_pro_rating.sql` (되돌리기 `database/rollback/20261206_fix_pro_rating_rollback.sql`). 적용 뒤 모든 고수 평점을 한 번 다시 계산했다.

## 점검 방법

- 트리거 함수 목록에서 `prosecdef = false` 이면서 다른 사람 행을 UPDATE 하는 함수를 찾는다:
  `select proname from pg_proc where not prosecdef and pg_get_functiondef(oid) ~* 'update\s+public\.'` (집계 함수는 `prokind = 'f'` 로 걸러야 `array_agg` 오류가 안 난다).

## 함께 겪은 것 (운영 함수 고칠 때)

- 운영 DB 함수 본문(`pg_get_functiondef`)은 줄바꿈이 **CRLF** 로 저장된 것이 있다. 문자열 치환으로 패치를 만들 때 `\r\n` 을 먼저 `\n` 으로 맞추지 않으면 일치하지 않는다.
- Supabase SQL 편집기는 DROP·DELETE·REVOKE 가 들어간 SQL 에 "Potential issue detected" 확인 창을 띄운다. 자동화할 때는 창의 "Run query" 를 눌러야 실제로 실행된다 (첫 클릭이 안 먹으면 결과 표로 실행 여부를 다시 확인).
- 편집기에 SQL 을 넣을 때는 Monaco API(`monaco.editor.getModels()[0].setValue`)로 넣는다. 키 입력은 괄호 자동 닫힘 때문에 SQL 이 깨진다.
