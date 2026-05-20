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
public class ManagementCareDetailsSummaryResponse {

    private List<ManagementCareDetailsResidentResponse> residents;
    private List<ManagementCareDetailsSendHistoryResponse> sendHistories;
    private int totalResidentCount;

    public static ManagementCareDetailsSummaryResponse of(
            List<ManagementCareDetailsResidentResponse> residents,
            List<ManagementCareDetailsSendHistoryResponse> sendHistories
    ) {
        return ManagementCareDetailsSummaryResponse.builder()
                .residents(residents)
                .sendHistories(sendHistories)
                .totalResidentCount(residents.size())
                .build();
    }
}
