package com.ssafy.k14f207.backend.records.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramDetailResponse {

    private Long programId;
    private String targetDate;
    private JsonNode rawData;
    private String createdAt;
    private List<ProgramParticipantResponse> participants;
}

