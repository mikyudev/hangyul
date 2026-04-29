package com.ssafy.k14f207.backend.records.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApproveResponse {

    private List<Long> approvedDraftIds;
    private int approvedCount;
    private String approvalStatus;

    public static ApproveResponse from(List<Long> approvedDraftIds) {
        return ApproveResponse.builder()
                .approvedDraftIds(approvedDraftIds)
                .approvedCount(approvedDraftIds.size())
                .approvalStatus("APPROVED")
                .build();
    }
}
