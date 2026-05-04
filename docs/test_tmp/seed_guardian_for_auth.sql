INSERT INTO users (email,name,nickname,password,provider,provider_id,user_type,email_verified,created_at,updated_at)
VALUES (
  'guardian-a-20260504@example.com',
  '테스트보호자A계정',
  'guardianA',
  crypt('GuardianPass1234!', gen_salt('bf')),
  'local',
  NULL,
  'GUARDIAN',
  TRUE,
  NOW(),
  NOW()
)
ON CONFLICT (email) DO UPDATE
SET name=EXCLUDED.name,
    nickname=EXCLUDED.nickname,
    password=EXCLUDED.password,
    user_type=EXCLUDED.user_type,
    email_verified=EXCLUDED.email_verified,
    deleted_at=NULL,
    updated_at=NOW();
