package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CareRecordUploadResponse {

    private Long uploadId;
    private Long pendingUploadId;
    private String targetPeriod;
    private boolean duplicateDetected;
    private boolean processed;
    private boolean requiresDecision;
    private String decisionStatus;
    private Long pendingTtlSeconds;
    private int totalSheets;
    private int matchedResidentCount;
    private int unmatchedResidentCount;
    private int createdRawRecordCount;
    private int createdRefinedRecordCount;
    private int publishedItemCount;
}

