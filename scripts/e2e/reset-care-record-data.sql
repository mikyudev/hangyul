-- Test-only reset script for records E2E.
-- Deletes care-record related history/results to start from a clean D-bundle test state.

BEGIN;

WITH target_upload AS (
    SELECT id
    FROM upload_history
    WHERE kind = 'CARE_RECORD'
),
target_raw AS (
    SELECT rr.id
    FROM raw_record rr
    JOIN target_upload tu ON tu.id = rr.upload_id
),
target_refined AS (
    SELECT rf.id
    FROM refined_record rf
    JOIN target_raw tr ON tr.id = rf.raw_record_id
)
DELETE FROM notification n
WHERE n.refined_record_id IN (SELECT id FROM target_refined);

DELETE FROM upload_history
WHERE kind = 'CARE_RECORD';

COMMIT;

\echo '=== reset result ==='
SELECT 'upload_history(kind=CARE_RECORD)' AS table_name, COUNT(*) AS remaining_count
FROM upload_history
WHERE kind = 'CARE_RECORD'
UNION ALL
SELECT 'raw_record', COUNT(*) FROM raw_record
UNION ALL
SELECT 'refined_record', COUNT(*) FROM refined_record;
