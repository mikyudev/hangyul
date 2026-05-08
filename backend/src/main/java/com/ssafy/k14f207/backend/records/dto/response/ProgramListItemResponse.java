package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramListItemResponse {

    private Long programId;
    private String targetDate;
    private String programName;
    private String programGroup;
    private int participantCount;
    private int matchedParticipantCount;
    private int unmatchedParticipantCount;
    private String createdAt;
}

