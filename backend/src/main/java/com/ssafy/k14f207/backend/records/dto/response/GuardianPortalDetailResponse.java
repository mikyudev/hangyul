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
public class GuardianPortalDetailResponse {

    private Long detailId;
    private Long residentId;
    private String residentName;
    private String recordDate;
    private String facilityName;
    private String facilityContactPhone;
    private JsonNode currentText;
    private JsonNode rawData;
    private List<GuardianPortalProgramItemResponse> programs;
}

