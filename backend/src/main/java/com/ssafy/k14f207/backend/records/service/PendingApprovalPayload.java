package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.records.dto.response.ApproveDuplicateTargetResponse;
import java.util.List;

public record PendingApprovalPayload(
        Long facilityId,
        List<Long> draftIds,
        List<ApproveDuplicateTargetResponse> duplicateTargets
) {
}
