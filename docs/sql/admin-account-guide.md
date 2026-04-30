# 시설 직원 계정 발급 가이드

운영자가 시설 직원 계정을 직접 만들어주는 절차다. 회원가입 API는 없다.

---

## 절차

### 1. 비밀번호 해시 만들기

`backend/src/test/.../tools/HashGenerator.java` 의 `main` 을 실행한다.

- IntelliJ에서 ▶︎ 옆 **Modify Run Configuration** → **Program arguments** 에 평문 비밀번호 입력 (예: `Temp1234!`)
- 실행하면 콘솔에 해시(`$2a$10$...`)가 출력됨

### 2. SQL INSERT 실행

`admin-account-template.sql` 을 복사해 아래 4개 자리만 채운 뒤 운영 DB에서 실행한다.

| 자리표시자 | 값 예시 |
| --- | --- |
| `:email` | `'staff01@yodam.local'` (실제 메일 안 보내면 가짜 도메인 OK) |
| `:name` | `'시설직원01'` (UNIQUE) |
| `:nickname` | `'시설직원01'` 또는 `NULL` |
| `:bcrypt_hash` | 1단계 해시 (작은따옴표로 감싸기) |

`provider`는 항상 `'local'`, `email_verified`는 `TRUE` 로 둔다.

### 3. 비밀번호 전달

평문 비밀번호(`Temp1234!`)를 직원에게 **대면 / 전화 / 1Password** 로 전달한다.
카톡·이메일·Git 커밋에는 절대 남기지 않는다.

---

## 검증

```sql
SELECT user_id, email, provider, email_verified, deleted_at
FROM users WHERE email = '발급한 이메일';
```

`provider='local'`, `email_verified=true`, `deleted_at=NULL` 이면 정상.
이후 직원이 `POST /api/auth/login` 으로 로그인 성공하면 끝.

---

## 부가 작업

**계정 회수**
```sql
UPDATE users SET deleted_at = NOW() WHERE email = '회수할 이메일';
```

**비밀번호 변경**
1단계로 새 해시 생성 후:
```sql
UPDATE users SET password = :new_bcrypt_hash WHERE email = '대상 이메일';
```
※ 기존 access 토큰(30분)은 만료까지 살아있다.