# SQL Reference

This directory contains SQL reference documents for local development and AI-assisted work.

- `schema.sql`: Current project schema reference (PostgreSQL 18)
- `admin-account-guide.md` / `admin-account-template.sql`: Manual facility staff account issuance guide and SQL template

## Current Schema Version

- **v2.12** (2026-05-06)

### Key changes in v2.12

- `notification.upload_id` added (`upload_history.id` link) for upload-grouped send history queries
- `notification.sent_text_snapshot` added for per-item history detail
- notification history indexes added:
  - `(facility_id, upload_id, sent_at DESC)`
  - `(upload_id, status)`

## Notes

- SQL files here are reference-first documents for development/test workflows.
- Production migration/rollout scripts should be managed separately.
- In CI/local test environments, `schema.sql` may still be used for bootstrapping.
