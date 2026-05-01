-- Latest upload id should be passed by editing CTE value if needed.
WITH target AS (
    SELECT rr.id, rr.raw_data
    FROM raw_record rr
    JOIN upload_history uh ON uh.id = rr.upload_id
    WHERE uh.id = 16
)
SELECT
    t.id AS raw_record_id,
    s.key AS section_key,
    f.key AS field_key,
    trim(both '"' FROM f.value::text) AS field_value
FROM target t
CROSS JOIN LATERAL jsonb_each(t.raw_data -> 'sections') s
CROSS JOIN LATERAL jsonb_each(s.value) f
WHERE (
    (jsonb_typeof(f.value) = 'boolean' AND f.value::text = 'true')
    OR
    (jsonb_typeof(f.value) = 'string' AND btrim(trim(both '"' FROM f.value::text)) <> '')
)
ORDER BY t.id, s.key, f.key;
