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

    public static GuardianListResponse from(List<GuardianSummaryResponse> guardians) {
        return GuardianListResponse.builder()
                .guardians(guardians)
                .totalCount(guardians.size())
                .build();
    }
}
