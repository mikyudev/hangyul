package com.ssafy.k14f207.backend.records.dto.request;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ProgramParticipantUpdateRequest {

    private Long residentId;
    private Boolean attended;
    private JsonNode rawData;
}

