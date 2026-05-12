-- =============================================================
-- Yodam Database DDL v2.12
-- Date: 2026-05-06
-- Target: PostgreSQL 18
--
-- Summary:
--   * Facility-Guardian relationship changed to N:M via facility_guardian
--   * Program_log renamed to program
--   * upload_history.kind value PROGRAM_LOG renamed to PROGRAM
--   * program -> personal_photo relation changed to 1:N
--   * notification creation restricted to APPROVED refined_record and CONSENTED guardian mapping
--   * users.nickname UNIQUE constraint removed
--   * guardian.birth_date is now nullable
--   * notification includes upload link and sent text snapshot for history queries
-- =============================================================

BEGIN;

-- =============================================================
-- 1. Users (auth accounts)
-- =============================================================

CREATE TABLE users (
    user_id           BIGSERIAL PRIMARY KEY,
    email             VARCHAR(100)  NOT NULL UNIQUE,
    name              VARCHAR(50)   NOT NULL,
    nickname          VARCHAR(50),
    password          VARCHAR(255),
    profile_image_url TEXT,
    provider          VARCHAR(20)   NOT NULL CHECK (provider IN ('local','kakao')),
    provider_id       VARCHAR(100),
    user_type         VARCHAR(20)   NOT NULL CHECK (user_type IN ('FACILITY','GUARDIAN')),
    birth_date        DATE,
    phone             VARCHAR(20),
    email_verified    BOOLEAN       NOT NULL DEFAULT FALSE,
    deleted_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_id)
);

COMMENT ON TABLE users IS 'Integrated auth accounts for facility staff and guardians.';
COMMENT ON COLUMN users.password IS 'BCrypt hash for local login. NULL for kakao provider.';
COMMENT ON COLUMN users.provider_id IS 'Provider user id (e.g., kakao uid).';
COMMENT ON COLUMN users.deleted_at IS 'Soft delete timestamp.';

CREATE INDEX idx_user_type ON users(user_type);


-- =============================================================
-- 2. Facility
-- =============================================================

CREATE TABLE facility (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT        NOT NULL UNIQUE
                        REFERENCES users(user_id) ON DELETE CASCADE,
    name                VARCHAR(100)  NOT NULL,
    contact_phone       VARCHAR(20),
    contact_email       VARCHAR(100),
    contract_started_at TIMESTAMPTZ   NOT NULL,
    contract_ended_at   TIMESTAMPTZ,
    send_time           TIME          DEFAULT '18:00:00',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN facility.user_id IS 'One auth account per facility (UNIQUE). users.user_type=FACILITY.';
COMMENT ON COLUMN facility.contract_ended_at IS 'Facility data is purged 30 days after this date.';
COMMENT ON COLUMN facility.send_time IS 'Reserved daily notification send time.';

CREATE INDEX idx_facility_user ON facility(user_id);


-- =============================================================
-- 3. Resident / Guardian
-- =============================================================

CREATE TABLE resident (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    name            VARCHAR(50)   NOT NULL,
    birth_date      DATE,
    room            VARCHAR(20),
    admitted_at     DATE          NOT NULL,
    discharged_at   DATE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN resident.name IS 'Resident name used for matching/parsing workflows.';
COMMENT ON COLUMN resident.discharged_at IS 'NULL means currently admitted.';

CREATE INDEX idx_resident_facility_name ON resident(facility_id, name);
CREATE INDEX idx_resident_facility_active ON resident(facility_id, discharged_at);


CREATE TABLE guardian (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT        UNIQUE
                        REFERENCES users(user_id) ON DELETE CASCADE,
    name                VARCHAR(50)   NOT NULL,
    birth_date          DATE,
    phone               VARCHAR(20)   NOT NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE guardian IS 'Guardian profile. user_id is nullable before kakao linking.';
COMMENT ON COLUMN guardian.user_id IS 'Filled when kakao OAuth2 linking succeeds.';
COMMENT ON COLUMN guardian.name IS 'Guardian legal name.';
COMMENT ON COLUMN guardian.birth_date IS 'Primary matching key with name when available.';
COMMENT ON COLUMN guardian.phone IS 'Notification destination phone number.';

CREATE INDEX idx_guardian_user  ON guardian(user_id);
CREATE INDEX idx_guardian_match ON guardian(name, birth_date);
CREATE INDEX idx_guardian_phone ON guardian(phone);


CREATE TABLE facility_guardian (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    guardian_id         BIGINT        NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (facility_id, guardian_id)
);

COMMENT ON TABLE facility_guardian IS 'Facility-Guardian N:M link table.';

CREATE INDEX idx_fg_facility_guardian ON facility_guardian(facility_id, guardian_id);
CREATE INDEX idx_fg_guardian_facility ON facility_guardian(guardian_id, facility_id);


CREATE TABLE resident_guardian (
    id                  BIGSERIAL PRIMARY KEY,
    resident_id         BIGINT        NOT NULL REFERENCES resident(id) ON DELETE CASCADE,
    guardian_id         BIGINT        NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
    relationship        VARCHAR(30),
    consent_status      VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                        CHECK (consent_status IN ('CONSENTED','REVOKED','PENDING','MATCHING_FAILED')),
    consent_given_at    TIMESTAMPTZ,
    interest_tag        VARCHAR(20)
                        CHECK (interest_tag IN ('HIGH','NORMAL','LOW')),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (resident_id, guardian_id)
);

COMMENT ON TABLE resident_guardian IS 'Resident-Guardian M:N link with consent and relationship metadata.';

CREATE INDEX idx_rg_resident ON resident_guardian(resident_id);
CREATE INDEX idx_rg_guardian ON resident_guardian(guardian_id);
CREATE INDEX idx_rg_consent  ON resident_guardian(consent_status);


-- =============================================================
-- 4. Upload history (integrated)
-- =============================================================

CREATE TABLE upload_history (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    kind            VARCHAR(30)   NOT NULL
                    CHECK (kind IN ('RESIDENT_BASE','GUARDIAN_BASE','CARE_RECORD','PROGRAM','MONTHLY_PROGRAM')),
    file_name       VARCHAR(255),
    status          VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING','PARSING','DONE','FAILED')),
    target_period   VARCHAR(10),
    resident_count  INT,
    error_message   TEXT,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

COMMENT ON COLUMN upload_history.kind IS 'Upload document type.';
COMMENT ON COLUMN upload_history.target_period IS 'Duplicate warning scope (CARE_RECORD/PROGRAM=YYYY-MM-DD, MONTHLY_PROGRAM=YYYY-MM).';

CREATE INDEX idx_upload_facility_kind ON upload_history(facility_id, kind, uploaded_at DESC);
CREATE INDEX idx_upload_facility_kind_period ON upload_history(facility_id, kind, target_period);


-- =============================================================
-- 5. Care records (raw / refined)
-- =============================================================

CREATE TABLE raw_record (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    upload_id           BIGINT        NOT NULL REFERENCES upload_history(id) ON DELETE CASCADE,
    resident_id         BIGINT        REFERENCES resident(id),
    raw_resident_name   VARCHAR(50),
    record_date         DATE          NOT NULL,
    raw_data            JSONB         NOT NULL,
    match_status        VARCHAR(20)   NOT NULL DEFAULT 'AUTO_MATCHED'
                        CHECK (match_status IN ('AUTO_MATCHED','MANUAL_RESOLVED','FAILED')),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN raw_record.resident_id IS 'NULL means matching failed.';
COMMENT ON COLUMN raw_record.raw_data IS 'Original parsed payload before structuring.';

CREATE INDEX idx_raw_record_facility_date ON raw_record(facility_id, record_date);
CREATE INDEX idx_raw_record_resident_date ON raw_record(resident_id, record_date);
CREATE INDEX idx_raw_record_match ON raw_record(match_status);


CREATE TABLE refined_record (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    raw_record_id       BIGINT        NOT NULL REFERENCES raw_record(id) ON DELETE CASCADE,
    resident_id         BIGINT        NOT NULL REFERENCES resident(id) ON DELETE CASCADE,
    record_date         DATE          NOT NULL,
    llm_text            JSONB         NOT NULL,
    current_text        JSONB         NOT NULL,
    approval_status     VARCHAR(20)   NOT NULL DEFAULT 'DRAFT'
                        CHECK (approval_status IN ('DRAFT','APPROVED','REJECTED')),
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_refined_record_raw_record UNIQUE (raw_record_id),
    CONSTRAINT uq_refined_record_resident_date UNIQUE (resident_id, record_date)
);

COMMENT ON COLUMN refined_record.raw_record_id IS '1:1 trace to raw record.';
COMMENT ON COLUMN refined_record.llm_text IS 'Original LLM output before manual edit.';
COMMENT ON COLUMN refined_record.current_text IS 'Current editable send content.';
COMMENT ON COLUMN refined_record.updated_at IS 'Approval/edit timeline tracking field.';

CREATE INDEX idx_refined_approval ON refined_record(approval_status);


-- =============================================================
-- 6. Monthly program schedule
-- =============================================================

CREATE TABLE monthly_program (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    month_start_date    DATE          NOT NULL,
    raw_data            JSONB         NOT NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (facility_id, month_start_date)
);

COMMENT ON COLUMN monthly_program.month_start_date IS 'First day of month.';


-- =============================================================
-- 7. Program + participants
-- =============================================================

CREATE TABLE program (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    upload_id           BIGINT        REFERENCES upload_history(id) ON DELETE CASCADE,
    target_date         DATE          NOT NULL,
    raw_data            JSONB,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN program.upload_id IS 'NULL means manually entered program.';
COMMENT ON COLUMN program.raw_data IS 'Program operation metadata or manual input payload.';

CREATE INDEX idx_program_facility_date ON program(facility_id, target_date DESC);


CREATE TABLE program_participant (
    id                  BIGSERIAL PRIMARY KEY,
    program_id          BIGINT        NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    resident_id         BIGINT        REFERENCES resident(id),
    raw_resident_name   VARCHAR(50)   NOT NULL,
    attended            BOOLEAN       NOT NULL DEFAULT FALSE,
    match_status        VARCHAR(20)   NOT NULL DEFAULT 'AUTO_MATCHED'
                        CHECK (match_status IN ('AUTO_MATCHED','MANUAL_RESOLVED','FAILED')),
    raw_data            JSONB,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN program_participant.attended IS 'If true and resident_id is present, personal photo delivery may proceed.';
COMMENT ON COLUMN program_participant.raw_data IS 'Evaluation/response/special-notes payload.';

CREATE INDEX idx_participant_program ON program_participant(program_id);
CREATE INDEX idx_participant_attended ON program_participant(resident_id, attended) WHERE attended = TRUE;


-- =============================================================
-- 8. Photos (group + personal)
-- =============================================================

CREATE TABLE program_photo (
    id              BIGSERIAL PRIMARY KEY,
    program_id      BIGINT        NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    photo_url       VARCHAR(500)  NOT NULL,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE program_photo IS 'Program-level group photos.';
COMMENT ON COLUMN program_photo.photo_url IS 'S3 URL. Auto-deletion policy may apply.';

CREATE INDEX idx_program_photo_program ON program_photo(program_id);


CREATE TABLE personal_photo (
    id              BIGSERIAL PRIMARY KEY,
    program_id      BIGINT        NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    resident_id     BIGINT        NOT NULL REFERENCES resident(id) ON DELETE CASCADE,
    photo_url       VARCHAR(500)  NOT NULL,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE personal_photo IS 'Personal photos under a program (program 1:N personal_photo).';
COMMENT ON COLUMN personal_photo.photo_url IS 'S3 URL. Auto-deletion policy may apply.';

CREATE INDEX idx_personal_photo_program_resident ON personal_photo(program_id, resident_id);


-- =============================================================
-- 9. Notifications
-- =============================================================

CREATE TABLE notification (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    guardian_id         BIGINT        NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
    template_code       VARCHAR(10)   NOT NULL
                        CHECK (template_code IN ('TPL-A','TPL-B')),
    target_date         DATE,
    upload_id           BIGINT        REFERENCES upload_history(id) ON DELETE SET NULL,
    refined_record_id   BIGINT        NOT NULL REFERENCES refined_record(id) ON DELETE CASCADE,
    status              VARCHAR(20)   NOT NULL DEFAULT 'QUEUED'
                        CHECK (status IN ('QUEUED','SENT','FAILED')),
    fail_reason         VARCHAR(50),
    sent_text_snapshot  TEXT,
    sent_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN notification.fail_reason IS 'Provider response error code/message.';
COMMENT ON COLUMN notification.upload_id IS 'Source upload_history.id for upload-grouped send history.';
COMMENT ON COLUMN notification.sent_text_snapshot IS 'Rendered message text captured at dispatch time.';

CREATE INDEX idx_notification_guardian ON notification(guardian_id, sent_at DESC);
CREATE INDEX idx_notification_status ON notification(status);
CREATE INDEX idx_notification_refined_record ON notification(refined_record_id);
CREATE INDEX idx_notification_facility_upload_sent ON notification(facility_id, upload_id, sent_at DESC);
CREATE INDEX idx_notification_upload_status ON notification(upload_id, status);


-- =============================================================
-- 10. Audit log
-- =============================================================

CREATE TABLE audit_log (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        REFERENCES facility(id) ON DELETE SET NULL,
    actor_type      VARCHAR(20)   NOT NULL
                    CHECK (actor_type IN ('FACILITY','GUARDIAN','SYSTEM')),
    actor_id        BIGINT,
    action          VARCHAR(50)   NOT NULL,
    target_type     VARCHAR(30),
    target_id       BIGINT,
    before_value    JSONB,
    after_value     JSONB,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE audit_log IS 'Audit records without IP/user-agent fields.';

CREATE INDEX idx_audit_facility_date ON audit_log(facility_id, created_at DESC);
CREATE INDEX idx_audit_actor ON audit_log(actor_type, actor_id);


-- =============================================================
-- 11. Nurse schedule (phase-2 MVP)
-- =============================================================

CREATE TABLE nurse_schedule (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    week_start_date DATE          NOT NULL,
    schedule_json   JSONB         NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (facility_id, week_start_date)
);


-- =============================================================
-- 12. Trigger functions
-- =============================================================

CREATE OR REPLACE FUNCTION trg_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION trg_validate_notification_eligibility()
RETURNS TRIGGER AS $$
DECLARE
    v_refined_facility_id BIGINT;
    v_refined_resident_id BIGINT;
    v_refined_status VARCHAR(20);
    v_guardian_allowed BOOLEAN;
BEGIN
    SELECT rr.facility_id, rr.resident_id, rr.approval_status
      INTO v_refined_facility_id, v_refined_resident_id, v_refined_status
      FROM refined_record rr
     WHERE rr.id = NEW.refined_record_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'refined_record_id % does not exist', NEW.refined_record_id;
    END IF;

    IF v_refined_status <> 'APPROVED' THEN
        RAISE EXCEPTION 'refined_record_id % is not APPROVED', NEW.refined_record_id;
    END IF;

    IF NEW.facility_id <> v_refined_facility_id THEN
        RAISE EXCEPTION 'facility_id % does not match refined_record.facility_id %',
            NEW.facility_id, v_refined_facility_id;
    END IF;

    SELECT EXISTS (
        SELECT 1
          FROM resident_guardian rg
          JOIN facility_guardian fg
            ON fg.guardian_id = rg.guardian_id
           AND fg.facility_id = NEW.facility_id
         WHERE rg.resident_id = v_refined_resident_id
           AND rg.guardian_id = NEW.guardian_id
           AND rg.consent_status = 'CONSENTED'
    ) INTO v_guardian_allowed;

    IF NOT v_guardian_allowed THEN
        RAISE EXCEPTION 'guardian_id % is not CONSENTED for resident % in facility %',
            NEW.guardian_id, v_refined_resident_id, NEW.facility_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER tg_users_updated             BEFORE UPDATE ON users              FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_facility_updated          BEFORE UPDATE ON facility           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_resident_updated          BEFORE UPDATE ON resident           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_guardian_updated          BEFORE UPDATE ON guardian           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_facility_guardian_updated BEFORE UPDATE ON facility_guardian  FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_resident_guardian_updated BEFORE UPDATE ON resident_guardian  FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_refined_updated           BEFORE UPDATE ON refined_record     FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_monthly_program_updated   BEFORE UPDATE ON monthly_program    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_nurse_schedule_updated    BEFORE UPDATE ON nurse_schedule     FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

CREATE TRIGGER tg_notification_validate
    BEFORE INSERT OR UPDATE OF facility_id, guardian_id, refined_record_id
    ON notification
    FOR EACH ROW EXECUTE FUNCTION trg_validate_notification_eligibility();


COMMIT;

-- END OF SCHEMA v2.12
