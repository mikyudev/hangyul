# 시설 직원 계정 발급 가이드

시설 직원 계정은 가능하면 관리자 API로 발급한다. API는 `users.user_type='FACILITY'`와 `/api/management/**`에서 필요한 `facility` 행을 같은 트랜잭션에서 함께 만든다.

## 권장 발급 방법

```bash
curl -X POST "https://k14f207.p.ssafy.io/api/admin/users/facility" \
  -H "Content-Type: application/json" \
  -H "X-Admin-Api-Key: ${APP_ADMIN_API_KEY}" \
  -d '{
    "email": "staff01@yodam.local",
    "name": "요양원A",
    "nickname": "요양원A",
    "password": "Temp1234!"
  }'
```

응답에 `userId`와 `facilityId`가 모두 있으면 정상이다.

## SQL 발급이 필요한 경우

운영 DB에 직접 SQL을 실행해야 한다면 `docs/sql/admin-account-template.sql`을 사용한다. 단순히 `users`에만 insert하면 로그인은 일부 성공해도 시설 화면 API가 전부 403으로 막힌다.

필수 조건:

- `users.user_type = 'FACILITY'`
- `facility.user_id = users.user_id`인 행이 존재
- `users.deleted_at IS NULL`
- `users.provider = 'local'`

## 검증 쿼리

```sql
SELECT
    u.user_id,
    u.email,
    u.provider,
    u.user_type,
    u.email_verified,
    u.deleted_at,
    f.id AS facility_id
FROM users u
LEFT JOIN facility f ON f.user_id = u.user_id
WHERE u.email = '발급한 이메일';
```

정상 값은 `provider='local'`, `user_type='FACILITY'`, `email_verified=true`, `deleted_at=NULL`, `facility_id IS NOT NULL`이다.

## 기존 dev 계정 복구

랜딩 이후 시설 화면이 모두 먹통이고 백엔드 로그에 `users` 조회만 반복된다면, 기존 계정에 `user_type` 또는 `facility` 행이 빠졌을 가능성이 높다. 아래 SQL에서 이메일만 바꿔 실행한다.

```sql
BEGIN;

UPDATE users
SET user_type = 'FACILITY'
WHERE email = '복구할 이메일'
  AND user_type IS NULL;

INSERT INTO facility (
    user_id,
    name,
    contact_phone,
    contact_email,
    contract_started_at,
    contract_ended_at,
    send_time,
    created_at,
    updated_at
)
SELECT
    u.user_id,
    u.name,
    NULL,
    u.email,
    NOW(),
    NULL,
    NULL,
    NOW(),
    NOW()
FROM users u
WHERE u.email = '복구할 이메일'
  AND u.user_type = 'FACILITY'
  AND NOT EXISTS (
      SELECT 1
      FROM facility f
      WHERE f.user_id = u.user_id
  );

COMMIT;
```

## 계정 회수

```sql
UPDATE users
SET deleted_at = NOW()
WHERE email = '회수할 이메일';
```

## 비밀번호 변경

`backend/src/test/.../tools/HashGenerator.java`로 새 BCrypt 해시를 만든 뒤 실행한다.

```sql
UPDATE users
SET password = :new_bcrypt_hash
WHERE email = '대상 이메일';
```
