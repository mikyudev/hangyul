CREATE EXTENSION IF NOT EXISTS pgcrypto;

WITH upsert_user AS (
  INSERT INTO users (
    email, name, nickname, password, provider, provider_id, user_type, email_verified, created_at, updated_at
  ) VALUES (
    'facility-a-20260504@example.com',
    '테스트요양원A계정',
    'facilityA',
    crypt('TestPass1234!', gen_salt('bf')),
    'local',
    NULL,
    'FACILITY',
    TRUE,
    NOW(),
    NOW()
  )
  ON CONFLICT (email) DO UPDATE
    SET name = EXCLUDED.name,
        nickname = EXCLUDED.nickname,
        password = EXCLUDED.password,
        provider = EXCLUDED.provider,
        provider_id = EXCLUDED.provider_id,
        user_type = EXCLUDED.user_type,
        email_verified = EXCLUDED.email_verified,
        deleted_at = NULL,
        updated_at = NOW()
  RETURNING user_id
)
INSERT INTO facility (
  user_id, name, contact_phone, contact_email, contract_started_at, send_time, created_at, updated_at
)
SELECT
  u.user_id,
  '테스트요양원A',
  '02-0000-0000',
  'test-facility-a@example.com',
  '2026-05-04T00:00:00+09:00'::timestamptz,
  '18:00:00'::time,
  NOW(),
  NOW()
FROM upsert_user u
ON CONFLICT (user_id) DO UPDATE
  SET name = EXCLUDED.name,
      contact_phone = EXCLUDED.contact_phone,
      contact_email = EXCLUDED.contact_email,
      contract_started_at = EXCLUDED.contract_started_at,
      send_time = EXCLUDED.send_time,
      updated_at = NOW();

SELECT u.user_id, u.email, u.name, u.user_type, f.id AS facility_id, f.name AS facility_name
FROM users u
JOIN facility f ON f.user_id = u.user_id
WHERE u.email = 'facility-a-20260504@example.com';
