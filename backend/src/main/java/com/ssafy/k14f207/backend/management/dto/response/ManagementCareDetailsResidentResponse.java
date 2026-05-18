package com.ssafy.k14f207.backend.management.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ManagementCareDetailsResidentResponse {

    private Long residentId;
    private String name;
    private String room;
    private List<ManagementCareDetailsRecordResponse> details;
}
