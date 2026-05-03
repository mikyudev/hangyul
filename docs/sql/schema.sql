-- =============================================================
-- 요양원 보호자-어르신 정보 연결 SaaS — Database DDL v2.8
-- 작성일: 2026.05.03
-- 대상: PostgreSQL 18
--
-- 16 테이블. jsonb 중심 설계.
-- 변경 요약 (v2.7 → v2.8):
--   * 신규 users 테이블 (인증 계정 통합, FACILITY/GUARDIAN 구분)
--   * facility.user_id (UNIQUE FK→users) 추가, facility_user 테이블 제거
--   * guardian: 인증/관계 컬럼 분리 → user_id(UNIQUE FK→users, nullable), birth_date 추가
--   * 신규 resident_guardian 연결 테이블 (M:N: 보호자–어르신)
--   * audit_log.actor_type CHECK: 'USER' → 'FACILITY'
-- =============================================================

BEGIN;

-- =============================================================
-- 1. 사용자 (인증 계정 통합)
-- =============================================================

CREATE TABLE users (
    user_id           BIGSERIAL PRIMARY KEY,
    email             VARCHAR(100)  NOT NULL UNIQUE,
    name              VARCHAR(50)   NOT NULL,
    nickname          VARCHAR(50)   UNIQUE,
    password          VARCHAR(255),
    profile_image_url TEXT,
    provider          VARCHAR(20)   NOT NULL CHECK (provider IN ('local','kakao')),
    provider_id       VARCHAR(100),
    user_type         VARCHAR(20)   NOT NULL CHECK (user_type IN ('FACILITY','GUARDIAN')),
    email_verified    BOOLEAN       NOT NULL DEFAULT FALSE,
    deleted_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_id)
);

COMMENT ON TABLE  users IS '인증 계정 통합. 시설 직원(FACILITY)/보호자(GUARDIAN) 모두 수용';
COMMENT ON COLUMN users.password IS 'local 로그인 bcrypt 해시. kakao면 NULL';
COMMENT ON COLUMN users.provider_id IS 'kakao uid 등 외부 식별자';
COMMENT ON COLUMN users.deleted_at IS 'soft delete';

CREATE INDEX idx_user_type ON users(user_type);


-- =============================================================
-- 2. 시설·계정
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

COMMENT ON COLUMN facility.user_id IS '시설당 1계정 (UNIQUE 강제). users.user_type=FACILITY';
COMMENT ON COLUMN facility.contract_ended_at IS '종료 시 30일 후 시설 데이터 일괄 파기';
COMMENT ON COLUMN facility.send_time IS '일일 알림톡 예약 발송 시각';

CREATE INDEX idx_facility_user ON facility(user_id);


-- =============================================================
-- 3. 어르신·보호자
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

COMMENT ON COLUMN resident.name IS 'LLM 전송 시 토큰화';
COMMENT ON COLUMN resident.discharged_at IS 'NULL=재원 중. 퇴소 1년 후 파기';

CREATE INDEX idx_resident_facility_name ON resident(facility_id, name);
CREATE INDEX idx_resident_facility_active ON resident(facility_id, discharged_at);


CREATE TABLE guardian (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    user_id             BIGINT        UNIQUE
                        REFERENCES users(user_id) ON DELETE CASCADE,
    name                VARCHAR(50)   NOT NULL,
    birth_date          DATE          NOT NULL,
    phone               VARCHAR(20)   NOT NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  guardian IS '보호자 프로필. 카카오 가입 전엔 user_id NULL(예비 슬롯). name+birth_date가 매칭 키';
COMMENT ON COLUMN guardian.user_id IS '카카오 OAuth2 매칭 성공 시 users.user_id 채움';
COMMENT ON COLUMN guardian.name IS '시설이 등록한 보호자 실명 (매칭 키)';
COMMENT ON COLUMN guardian.birth_date IS '매칭 키';
COMMENT ON COLUMN guardian.phone IS '알림톡 발송 키';

CREATE INDEX idx_guardian_user  ON guardian(user_id);
CREATE INDEX idx_guardian_match ON guardian(facility_id, name, birth_date);
CREATE INDEX idx_guardian_phone ON guardian(facility_id, phone);


CREATE TABLE resident_guardian (
    id                  BIGSERIAL PRIMARY KEY,
    resident_id         BIGINT        NOT NULL REFERENCES resident(id)  ON DELETE CASCADE,
    guardian_id         BIGINT        NOT NULL REFERENCES guardian(id)  ON DELETE CASCADE,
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

COMMENT ON TABLE resident_guardian IS '보호자–어르신 M:N 연결. 쌍 단위로 관계/동의/관심도 보유';

CREATE INDEX idx_rg_resident ON resident_guardian(resident_id);
CREATE INDEX idx_rg_guardian ON resident_guardian(guardian_id);
CREATE INDEX idx_rg_consent  ON resident_guardian(consent_status);


-- =============================================================
-- 4. 업로드 이력 (5종 통합)
-- =============================================================

CREATE TABLE upload_history (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    kind            VARCHAR(30)   NOT NULL
                    CHECK (kind IN ('RESIDENT_BASE','GUARDIAN_BASE','CARE_RECORD','PROGRAM_LOG','MONTHLY_PROGRAM')),
    file_name       VARCHAR(255),
    status          VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING','PARSING','DONE','FAILED')),
    target_period   VARCHAR(10),
    resident_count  INT,
    error_message   TEXT,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

COMMENT ON COLUMN upload_history.kind IS '백엔드 파서 라우팅';
COMMENT ON COLUMN upload_history.target_period IS '중복 경고 기준 기간 (CARE_RECORD/PROGRAM_LOG=YYYY-MM-DD, MONTHLY_PROGRAM=YYYY-MM)';

CREATE INDEX idx_upload_facility_kind ON upload_history(facility_id, kind, uploaded_at DESC);
CREATE INDEX idx_upload_facility_kind_period ON upload_history(facility_id, kind, target_period);


-- =============================================================
-- 5. 케어 기록 (raw → refined)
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

COMMENT ON COLUMN raw_record.resident_id IS 'NULL=매칭 실패';
COMMENT ON COLUMN raw_record.raw_data IS '카테고리:내용 jsonb. 양식 변경 안전망';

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

COMMENT ON COLUMN refined_record.raw_record_id IS '정제 원본 1:1 추적. raw 삭제 시 함께 삭제';
COMMENT ON COLUMN refined_record.llm_text IS 'LLM 원본 (편집 전 보존)';
COMMENT ON COLUMN refined_record.current_text IS '편집된 발송 본문';
COMMENT ON COLUMN refined_record.updated_at IS '승인 시점은 updated_at으로 추적';

CREATE INDEX idx_refined_approval ON refined_record(approval_status);


-- =============================================================
-- 6. 월간 프로그램 일정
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

COMMENT ON COLUMN monthly_program.month_start_date IS '매월 1일';


-- =============================================================
-- 7. 운영기록지 + 참여자
-- =============================================================

CREATE TABLE program_log (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    upload_id           BIGINT        REFERENCES upload_history(id) ON DELETE CASCADE,
    target_date         DATE          NOT NULL,
    raw_data            JSONB,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN program_log.upload_id IS 'NULL=즉석 활동 등록';
COMMENT ON COLUMN program_log.raw_data IS '운영기록지 메타 또는 즉석 입력';

CREATE INDEX idx_program_log_facility_date ON program_log(facility_id, target_date DESC);


CREATE TABLE program_participant (
    id                  BIGSERIAL PRIMARY KEY,
    program_log_id      BIGINT        NOT NULL REFERENCES program_log(id) ON DELETE CASCADE,
    resident_id         BIGINT        REFERENCES resident(id),
    raw_resident_name   VARCHAR(50)   NOT NULL,
    attended            BOOLEAN       NOT NULL DEFAULT FALSE,
    match_status        VARCHAR(20)   NOT NULL DEFAULT 'AUTO_MATCHED'
                        CHECK (match_status IN ('AUTO_MATCHED','MANUAL_RESOLVED','FAILED')),
    raw_data            JSONB,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN program_participant.attended IS 'true이고 resident_id 있으면 사진 수신';
COMMENT ON COLUMN program_participant.raw_data IS '평가·반응·특이사항 통합';

CREATE INDEX idx_participant_program ON program_participant(program_log_id);
CREATE INDEX idx_participant_attended ON program_participant(resident_id, attended) WHERE attended = TRUE;


-- =============================================================
-- 8. 사진 (단체 + 개인)
-- =============================================================

CREATE TABLE program_photo (
    id              BIGSERIAL PRIMARY KEY,
    program_log_id  BIGINT        NOT NULL REFERENCES program_log(id) ON DELETE CASCADE,
    photo_url       VARCHAR(500)  NOT NULL,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE program_photo IS '프로그램 단체 사진. 참여자는 program_participant에서 자동';
COMMENT ON COLUMN program_photo.photo_url IS 'S3, 40일 자동 삭제';

CREATE INDEX idx_program_photo_log ON program_photo(program_log_id);


CREATE TABLE personal_photo (
    id              BIGSERIAL PRIMARY KEY,
    facility_id     BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    resident_id     BIGINT        NOT NULL REFERENCES resident(id) ON DELETE CASCADE,
    target_date     DATE          NOT NULL,
    photo_url       VARCHAR(500)  NOT NULL,
    uploaded_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE personal_photo IS '어르신 1명 1대1 개인 사진';
COMMENT ON COLUMN personal_photo.photo_url IS 'S3, 40일 자동 삭제';

CREATE INDEX idx_personal_photo_resident_date ON personal_photo(resident_id, target_date);


-- =============================================================
-- 9. 알림톡 이력
-- =============================================================

CREATE TABLE notification (
    id                  BIGSERIAL PRIMARY KEY,
    facility_id         BIGINT        NOT NULL REFERENCES facility(id) ON DELETE CASCADE,
    guardian_id         BIGINT        NOT NULL REFERENCES guardian(id) ON DELETE CASCADE,
    template_code       VARCHAR(10)   NOT NULL
                        CHECK (template_code IN ('TPL-A','TPL-B')),
    target_date         DATE,
    refined_record_id   BIGINT        REFERENCES refined_record(id),
    status              VARCHAR(20)   NOT NULL DEFAULT 'QUEUED'
                        CHECK (status IN ('QUEUED','SENT','FAILED')),
    fail_reason         VARCHAR(50),
    sent_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN notification.fail_reason IS '카카오 응답 에러 코드';

CREATE INDEX idx_notification_guardian ON notification(guardian_id, sent_at DESC);
CREATE INDEX idx_notification_status ON notification(status);


-- =============================================================
-- 10. 감사 로그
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

COMMENT ON TABLE audit_log IS 'IP·user_agent 미수집';

CREATE INDEX idx_audit_facility_date ON audit_log(facility_id, created_at DESC);
CREATE INDEX idx_audit_actor ON audit_log(actor_type, actor_id);


-- =============================================================
-- 11. 간호사 일정 (2차 MVP)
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
-- 12. updated_at 자동 갱신 트리거
-- =============================================================

CREATE OR REPLACE FUNCTION trg_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_users_updated             BEFORE UPDATE ON users              FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_facility_updated          BEFORE UPDATE ON facility           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_resident_updated          BEFORE UPDATE ON resident           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_guardian_updated          BEFORE UPDATE ON guardian           FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_resident_guardian_updated BEFORE UPDATE ON resident_guardian  FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_refined_updated           BEFORE UPDATE ON refined_record     FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_monthly_program_updated   BEFORE UPDATE ON monthly_program    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
CREATE TRIGGER tg_nurse_schedule_updated    BEFORE UPDATE ON nurse_schedule     FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();

COMMIT;

-- END OF SCHEMA v2.8
