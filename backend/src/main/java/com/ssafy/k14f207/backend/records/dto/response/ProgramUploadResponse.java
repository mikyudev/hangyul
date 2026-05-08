package com.ssafy.k14f207.backend.records.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramUploadResponse {

    private Long uploadId;
    private Long pendingUploadId;
    private String targetPeriod;
    private int totalDates;
    private List<String> targetDates;
    private List<String> overlappingDates;
    private boolean duplicateDetected;
    private boolean processed;
    private boolean requiresDecision;
    private String decisionStatus;
    private Long pendingTtlSeconds;
    private int totalSheets;
    private int createdProgramCount;
    private int totalParticipantCount;
    private int matchedParticipantCount;
    private int unmatchedParticipantCount;
}
