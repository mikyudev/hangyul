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
    private String targetPeriod;
    private boolean duplicateDetected;
    private boolean approvedDuplicate;
    private boolean processed;
    private int totalSheets;
    private int matchedResidentCount;
    private int unmatchedResidentCount;
    private int createdRawRecordCount;
    private int createdRefinedRecordCount;
    private int publishedItemCount;
}

