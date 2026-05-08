package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonthlyProgramUploadResponse {

    private Long uploadId;
    private Long pendingUploadId;
    private String targetPeriod;
    private String monthStartDate;
    private boolean duplicateDetected;
    private boolean processed;
    private boolean requiresDecision;
    private String decisionStatus;
    private Long pendingTtlSeconds;
    private int totalDays;
    private int parsedProgramCount;
    private int emptyDayCount;
    private Long monthlyProgramId;
}

