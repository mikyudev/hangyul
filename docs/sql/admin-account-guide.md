# 시설 직원 계정 발급 가이드

이 문서는 **운영자가 직접 시설 직원(일반 로그인) 계정을 발급하는 절차**를 안내한다.
프로젝트에는 회원가입 API가 없으므로, 새 계정은 아래 절차에 따라 SQL INSERT로만 추가한다.

> 보호자 계정(카카오 OAuth2)은 이 절차의 대상이 아니다. 이 가이드는 `provider='local'` 계정 전용이다.

---

## 1단계 — 비밀번호 BCrypt 해시 생성

`backend/src/test/java/com/ssafy/k14f207/backend/tools/HashGenerator.java` 의 `main` 메서드를 사용한다.

### 옵션 A — IDE에서 실행 (권장)

1. IntelliJ에서 `HashGenerator` 클래스를 연다.
2. `main` 옆의 ▶︎ 버튼 → **Modify Run Configuration…** → **Program arguments** 에 평문 비밀번호 입력 (예: `Temp@1234`).
3. 실행하면 콘솔에 BCrypt 해시 한 줄이 출력된다 (`$2a$10$...`).

### 옵션 B — Gradle에서 실행

```bash
cd backend
./gradlew -q test --tests "*HashGenerator*"  # 만약 테스트 래퍼를 추가했다면
```

또는 임시로 IDE 실행이 가장 단순하다.

> 주의: 평문 비밀번호와 출력된 해시는 **커밋·로그·메신저·이슈 본문에 절대 남기지 않는다.** 1Password 등 비밀 관리 도구를 통해 당사자에게만 전달한다.

---

## 2단계 — SQL 템플릿으로 INSERT

`docs/sql/admin-account-template.sql` 을 복사해 다음 자리표시자를 채운다.

| 자리표시자 | 설명 | 예시 |
| --- | --- | --- |
| `:email` | 로그인 ID로 쓰일 이메일. `users.email` UNIQUE | `'staff01@example.com'` |
| `:name` | 시설 직원 표시 이름. `users.name` UNIQUE, NOT NULL | `'시설직원01'` |
| `:nickname` | 닉네임(선택). 없으면 `NULL` | `'시설직원01'` 또는 `NULL` |
| `:bcrypt_hash` | 1단계에서 생성한 해시 문자열 | `'$2a$10$...'` |

채운 후 운영 DB에서 실행한다.

> `provider`는 반드시 `'local'` 이어야 한다 (소문자). `CustomUserDetailsService`가 `AuthProvider.local` 가 아닌 계정의 비밀번호 로그인을 차단한다.
> `email_verified`는 운영자가 직접 발급한 계정이므로 `TRUE` 로 둔다.
> `created_at` / `updated_at` 은 JPA Auditing 컬럼이지만, SQL 직접 INSERT 시에는 NOT NULL 충돌을 피하려고 `NOW()` 로 채운다.

---

## 3단계 — 검증

```sql
SELECT user_id, email, name, provider, email_verified, deleted_at, created_at
FROM users
WHERE email = '발급한 이메일';
```

- `provider = 'local'`
- `email_verified = true`
- `deleted_at IS NULL`

확인 후 해당 계정으로 `POST /api/auth/login` 호출 (이메일/비밀번호) → 200 응답과 함께 `access_token`/`refresh_token` 쿠키가 세팅되면 정상.

---

## 계정 회수 (소프트 삭제)

```sql
UPDATE users SET deleted_at = NOW() WHERE email = '회수할 이메일';
```

이후 해당 계정으로 로그인 시 `CustomUserDetailsService`가 차단한다.

---

## 비밀번호 변경

운영자가 새 해시를 1단계 절차로 다시 만들고 다음을 실행한다.

```sql
UPDATE users SET password = :new_bcrypt_hash WHERE email = '대상 이메일';
```

기존 발급된 access/refresh 토큰은 즉시 무효화되지 않는다 (JWT). 즉시 차단이 필요하면 별도 정책(Redis의 RefreshToken 삭제 + 짧은 access TTL 의존 또는 토큰 블랙리스트)이 추가되어야 한다 — 현재 구조에서는 access 30분 만료까지는 기존 토큰이 유효함을 인지한다.
