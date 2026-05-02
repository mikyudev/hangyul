package com.ssafy.k14f207.backend.records.service;

import java.time.LocalDate;
import java.util.Map;

public record CareRecordParsedSheet(
        int sheetIndex,
        String sheetName,
        String residentName,
        LocalDate recordDate,
        Map<String, Object> rawData
) {
}

