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

    public static ResidentListResponse from(List<ResidentSummaryResponse> residents) {
        return ResidentListResponse.builder()
                .residents(residents)
                .totalCount(residents.size())
                .build();
    }
}
