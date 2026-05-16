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
public class ResidentListResponse {

    private List<ResidentSummaryResponse> residents;
    private int totalCount;
    private Long totalElements;
    private Integer page;
    private Integer size;
    private Integer totalPages;
    private Boolean hasNext;

    public static ResidentListResponse from(List<ResidentSummaryResponse> residents) {
        return ResidentListResponse.builder()
                .residents(residents)
                .totalCount(residents.size())
                .totalElements((long) residents.size())
                .build();
    }

    public static ResidentListResponse fromPage(
            List<ResidentSummaryResponse> residents,
            long totalElements,
            int page,
            int size,
            int totalPages,
            boolean hasNext
    ) {
        return ResidentListResponse.builder()
                .residents(residents)
                .totalCount(residents.size())
                .totalElements(totalElements)
                .page(page)
                .size(size)
                .totalPages(totalPages)
                .hasNext(hasNext)
                .build();
    }
}
