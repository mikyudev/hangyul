package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuardianBaseUploadResponse {

    private Long uploadId;
    private Long pendingUploadId;
    private String targetPeriod;
    private boolean duplicateDetected;
    private boolean processed;
    private boolean requiresDecision;
    private String decisionStatus;
    private Long pendingTtlSeconds;
    private int totalRows;
    private int totalGuardianSlots;
    private int createdGuardianCount;
    private int existingGuardianCount;
    private int linkedFacilityGuardianCount;
    private int linkedResidentGuardianCount;
    private int unmatchedResidentCount;
    private int skippedGuardianSlotCount;
}
