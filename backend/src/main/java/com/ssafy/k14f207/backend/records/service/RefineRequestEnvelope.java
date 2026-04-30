package com.ssafy.k14f207.backend.records.service;

import java.util.List;

public record RefineRequestEnvelope(
        String request_id,
        List<RefineRequestItem> items
) {
}

