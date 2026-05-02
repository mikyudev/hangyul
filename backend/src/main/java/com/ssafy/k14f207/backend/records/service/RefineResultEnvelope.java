package com.ssafy.k14f207.backend.records.service;

import java.util.List;

public record RefineResultEnvelope(
        String request_id,
        Long upload_id,
        List<RefineResultItem> items
) {
}

