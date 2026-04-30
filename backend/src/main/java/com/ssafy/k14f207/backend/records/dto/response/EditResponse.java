package com.ssafy.k14f207.backend.records.dto.response;

import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EditResponse {

    private Long draftId;
    private String refinedText;
    private String approvalStatus;

    public static EditResponse from(RefinedRecord refinedRecord) {
        return EditResponse.builder()
                .draftId(refinedRecord.getId())
                .refinedText(refinedRecord.getCurrentText())
                .approvalStatus(refinedRecord.getApprovalStatus().name())
                .build();
    }
}
