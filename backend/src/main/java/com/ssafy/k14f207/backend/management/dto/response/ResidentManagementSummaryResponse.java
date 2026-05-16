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
public class ResidentManagementSummaryResponse {

    private List<ResidentManagementSummaryResidentResponse> residents;
    private List<ResidentManagementSummaryGuardianResponse> guardians;
    private int totalCount;
    private long totalElements;
    private int page;
    private int size;
    private int totalPages;
    private boolean hasNext;

    public static ResidentManagementSummaryResponse of(
            List<ResidentManagementSummaryResidentResponse> residents,
            List<ResidentManagementSummaryGuardianResponse> guardians,
            long totalElements,
            int page,
            int size,
            int totalPages,
            boolean hasNext
    ) {
        return ResidentManagementSummaryResponse.builder()
                .residents(residents)
                .guardians(guardians)
                .totalCount(residents.size())
                .totalElements(totalElements)
                .page(page)
                .size(size)
                .totalPages(totalPages)
                .hasNext(hasNext)
                .build();
    }
}
