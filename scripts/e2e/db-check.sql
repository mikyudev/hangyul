-- Post-run verification queries for records E2E.
-- Target DB: F207 (local)

\echo '=== [1] Latest upload_history ==='
SELECT
    id,
    facility_id,
    file_name,
    status,
    target_period,
    resident_count,
    uploaded_at,
    completed_at
FROM upload_history
ORDER BY id DESC
LIMIT 5;

\echo '=== [2] Raw/refined row counts by latest upload ==='
WITH latest_upload AS (
    SELECT id
    FROM upload_history
    ORDER BY id DESC
    LIMIT 1
)
SELECT
    lu.id AS upload_id,
    COUNT(rr.id) AS raw_record_count,
    COUNT(rf.id) AS refined_record_count
FROM latest_upload lu
LEFT JOIN raw_record rr ON rr.upload_id = lu.id
LEFT JOIN refined_record rf ON rf.raw_record_id = rr.id
GROUP BY lu.id;

\echo '=== [3] Draft/approval state snapshot ==='
SELECT
    id,
    raw_record_id,
    resident_id,
    approval_status,
    created_at,
    updated_at
FROM refined_record
ORDER BY id DESC
LIMIT 20;

\echo '=== [4] specialNote replacement view (latest upload) ==='
WITH latest_upload AS (
    SELECT id
    FROM upload_history
    ORDER BY id DESC
    LIMIT 1
)
SELECT
    rr.id AS raw_record_id,
    rr.raw_data #>> '{sections,physicalSupport,specialNote}' AS raw_physical_support,
    rf.llm_text #>> '{sections,physicalSupport,specialNote}' AS llm_physical_support,
    rr.raw_data #>> '{sections,cognitiveCommunication,specialNote}' AS raw_cognitive_communication,
    rf.llm_text #>> '{sections,cognitiveCommunication,specialNote}' AS llm_cognitive_communication,
    rr.raw_data #>> '{sections,healthNursing,specialNote}' AS raw_health_nursing,
    rf.llm_text #>> '{sections,healthNursing,specialNote}' AS llm_health_nursing,
    rr.raw_data #>> '{sections,functionalRecovery,specialNote}' AS raw_functional_recovery,
    rf.llm_text #>> '{sections,functionalRecovery,specialNote}' AS llm_functional_recovery
FROM raw_record rr
JOIN refined_record rf ON rf.raw_record_id = rr.id
WHERE rr.upload_id = (SELECT id FROM latest_upload)
ORDER BY rr.id;

\echo '=== [5] Non-specialNote fields unchanged check (latest upload) ==='
WITH latest_upload AS (
    SELECT id
    FROM upload_history
    ORDER BY id DESC
    LIMIT 1
)
SELECT
    rr.id AS raw_record_id,
    (
        (rr.raw_data
            #- '{sections,physicalSupport,specialNote}'
            #- '{sections,cognitiveCommunication,specialNote}'
            #- '{sections,healthNursing,specialNote}'
            #- '{sections,functionalRecovery,specialNote}'
        ) =
        (rf.llm_text
            #- '{sections,physicalSupport,specialNote}'
            #- '{sections,cognitiveCommunication,specialNote}'
            #- '{sections,healthNursing,specialNote}'
            #- '{sections,functionalRecovery,specialNote}'
        )
    ) AS non_special_notes_equal
FROM raw_record rr
JOIN refined_record rf ON rf.raw_record_id = rr.id
WHERE rr.upload_id = (SELECT id FROM latest_upload)
ORDER BY rr.id;
