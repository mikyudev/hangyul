package com.ssafy.k14f207.backend.records.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramParticipantResponse {

    private Long participantId;
    private Long residentId;
    private String residentName;
    private String rawResidentName;
    private boolean attended;
    private String matchStatus;
    private JsonNode rawData;
}

