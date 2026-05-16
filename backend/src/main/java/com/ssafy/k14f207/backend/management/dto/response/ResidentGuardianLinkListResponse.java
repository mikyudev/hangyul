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
public class ResidentGuardianLinkListResponse {

    private List<ResidentGuardianLinkItemResponse> links;
    private int totalCount;

    public static ResidentGuardianLinkListResponse from(List<ResidentGuardianLinkItemResponse> links) {
        return ResidentGuardianLinkListResponse.builder()
                .links(links)
                .totalCount(links.size())
                .build();
    }
}
