package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuardianPortalDetailListItemResponse {

    private Long detailId;
    private Long residentId;
    private String residentName;
    private String recordDate;
    private String updatedAt;
}

