package com.ssafy.k14f207.backend.records.dto.request;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ProgramUpsertRequest {

    private String targetDate;
    private JsonNode rawData;
}

