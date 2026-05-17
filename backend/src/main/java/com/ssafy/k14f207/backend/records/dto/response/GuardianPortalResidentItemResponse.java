package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuardianPortalResidentItemResponse {

    private Long residentId;
    private Long facilityId;
    private String facilityName;
    private String residentName;
    private String room;
}

