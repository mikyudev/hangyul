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
public class GuardianListResponse {

    private List<GuardianSummaryResponse> guardians;
    private int totalCount;
    private Long totalElements;
    private Integer page;
    private Integer size;
    private Integer totalPages;
    private Boolean hasNext;

    public static GuardianListResponse from(List<GuardianSummaryResponse> guardians) {
        return GuardianListResponse.builder()
                .guardians(guardians)
                .totalCount(guardians.size())
                .totalElements((long) guardians.size())
                .build();
    }

    public static GuardianListResponse fromPage(
            List<GuardianSummaryResponse> guardians,
            long totalElements,
            int page,
            int size,
            int totalPages,
            boolean hasNext
    ) {
        return GuardianListResponse.builder()
                .guardians(guardians)
                .totalCount(guardians.size())
                .totalElements(totalElements)
                .page(page)
                .size(size)
                .totalPages(totalPages)
                .hasNext(hasNext)
                .build();
    }
}
