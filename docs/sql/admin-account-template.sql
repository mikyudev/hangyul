-- 시설 직원(일반 로그인) 계정 발급 템플릿
-- 사용 전: docs/sql/admin-account-guide.md 의 절차대로 :bcrypt_hash 값을 생성하고
-- 아래 :email, :name, :nickname, :bcrypt_hash 자리에 실제 값을 채워 실행한다.

INSERT INTO users (
    email,
    name,
    nickname,
    password,
    provider,
    provider_id,
    profile_image_url,
    email_verified,
    deleted_at,
    created_at,
    updated_at
) VALUES (
    :email,            -- 예: 'staff01@example.com'
    :name,             -- 예: '시설직원01'        (users.name UNIQUE)
    :nickname,         -- 예: '시설직원01' 또는 NULL
    :bcrypt_hash,      -- BCrypt 해시 (HashGenerator로 생성)
    'local',           -- AuthProvider.local (소문자 enum 이름 그대로)
    NULL,
    NULL,
    TRUE,
    NULL,
    NOW(),
    NOW()
);

-- 검증
-- SELECT user_id, email, name, provider, email_verified, deleted_at, created_at
-- FROM users
-- WHERE email = :email;
