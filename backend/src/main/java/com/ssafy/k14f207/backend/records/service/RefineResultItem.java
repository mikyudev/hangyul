package com.ssafy.k14f207.backend.records.service;

public record RefineResultItem(
        Long raw_record_id,
        RefineResultStatus status,
        RefineResultSpecialNotes special_notes,
        String failure_reason,
        String processed_at
) {
}

