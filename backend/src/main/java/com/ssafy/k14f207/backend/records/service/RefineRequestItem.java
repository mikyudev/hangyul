package com.ssafy.k14f207.backend.records.service;

import java.util.Map;

public record RefineRequestItem(
        Long raw_record_id,
        Long facility_id,
        Long upload_id,
        Long resident_id,
        String record_date,
        Map<String, Object> raw_data
) {
}

