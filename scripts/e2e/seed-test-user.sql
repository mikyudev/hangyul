-- Test-only seed script for records E2E.
-- Strategy: facility_user + temporary users view.
-- Safe to run multiple times.

BEGIN;

INSERT INTO facility (
    id,
    name,
    contact_phone,
    contact_email,
    contract_started_at,
    send_time,
    created_at,
    updated_at
)
VALUES (
    900001,
    'E2E 테스트 시설',
    '010-0000-0000',
    'e2e-facility@local.test',
    NOW(),
    '18:00:00',
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE
SET
    name = EXCLUDED.name,
    contact_phone = EXCLUDED.contact_phone,
    contact_email = EXCLUDED.contact_email,
    contract_started_at = EXCLUDED.contract_started_at,
    send_time = EXCLUDED.send_time,
    updated_at = NOW();

INSERT INTO facility_user (
    id,
    facility_id,
    login_id,
    password,
    password_history,
    created_at,
    updated_at
)
VALUES (
    900001,
    900001,
    'facility-e2e-900001',
    '$2a$10$7EqJtq98hPqEX7fNZaFWoO5nT6f2f9sW4k1dL4n9J9x9X9X9X9X9',
    '[]'::jsonb,
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE
SET
    facility_id = EXCLUDED.facility_id,
    login_id = EXCLUDED.login_id,
    password = EXCLUDED.password,
    password_history = EXCLUDED.password_history,
    updated_at = NOW();

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_views
        WHERE schemaname = 'public'
          AND viewname = 'users'
    ) THEN
        EXECUTE 'DROP VIEW users';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'users'
          AND table_type = 'BASE TABLE'
    ) THEN
        IF EXISTS (
            SELECT 1
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name = 'users_test_backup'
              AND table_type = 'BASE TABLE'
        ) THEN
            EXECUTE 'DROP TABLE users';
        ELSE
            EXECUTE 'ALTER TABLE users RENAME TO users_test_backup';
        END IF;
    END IF;
END $$;

CREATE OR REPLACE VIEW users AS
SELECT
    fu.id AS user_id,
    fu.created_at::timestamp AS created_at,
    fu.updated_at::timestamp AS updated_at,
    NULL::timestamp AS deleted_at,
    (fu.login_id || '@facility.local')::varchar(255) AS email,
    TRUE AS email_verified,
    fu.login_id::varchar(255) AS name,
    fu.login_id::varchar(255) AS nickname,
    fu.password::varchar(255) AS password,
    NULL::text AS profile_image_url,
    'local'::varchar(20) AS provider,
    NULL::varchar(255) AS provider_id
FROM facility_user fu;

COMMIT;
