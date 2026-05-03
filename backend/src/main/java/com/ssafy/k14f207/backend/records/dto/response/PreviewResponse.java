package com.ssafy.k14f207.backend.records.dto.response;

import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import java.time.format.DateTimeFormatter;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreviewResponse {

    private Long draftId;
    private Long residentId;
    private String residentName;
    private String sendText;
    private String approvalStatus;
    private String updatedAt;

    public static PreviewResponse from(RefinedRecord refinedRecord) {
        return from(refinedRecord, refinedRecord.getCurrentText());
    }

    public static PreviewResponse from(RefinedRecord refinedRecord, String sendText) {
        return PreviewResponse.builder()
                .draftId(refinedRecord.getId())
                .residentId(refinedRecord.getResident().getId())
                .residentName(refinedRecord.getResident().getName())
                .sendText(sendText)
                .approvalStatus(refinedRecord.getApprovalStatus().name())
                .updatedAt(refinedRecord.getUpdatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }
}
