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
public class MonthlyProgramDetailResponse {

    private Long monthlyProgramId;
    private String monthStartDate;
    private JsonNode rawData;
    private String updatedAt;
}

