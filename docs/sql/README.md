# SQL Reference

This directory contains SQL reference documents for local development and AI-assisted work.

- `schema.sql`: Current project schema reference (PostgreSQL 18)
- `admin-account-guide.md` / `admin-account-template.sql`: Manual facility staff account issuance guide and SQL template

## Current Schema Version

- **v2.11** (2026-05-04)

### Key changes in v2.11

- `facility` and `guardian` relationship changed to N:M via `facility_guardian`
- `program_log` table renamed to `program`
- `upload_history.kind` value changed from `PROGRAM_LOG` to `PROGRAM`
- `program` and `personal_photo` relationship changed to 1:N (`personal_photo.program_id` required)
- `users.nickname` UNIQUE constraint removed (`name`, `nickname` are both non-unique)
- `guardian.birth_date` is nullable (phone is still required)
- `notification.refined_record_id` is now required and notification eligibility is validated by DB trigger:
  - `refined_record.approval_status = 'APPROVED'`
  - resident-guardian mapping exists with `resident_guardian.consent_status = 'CONSENTED'`
  - facility consistency check

## Notes

- SQL files here are reference-first documents for development/test workflows.
- Production migration/rollout scripts should be managed separately.
- In CI/local test environments, `schema.sql` may still be used for bootstrapping.
