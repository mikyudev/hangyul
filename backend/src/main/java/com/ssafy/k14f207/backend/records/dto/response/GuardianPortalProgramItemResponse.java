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
public class GuardianPortalProgramItemResponse {

    private Long programId;
    private String targetDate;
    private Boolean attended;
    private JsonNode programRawData;
    private JsonNode participantRawData;
}

