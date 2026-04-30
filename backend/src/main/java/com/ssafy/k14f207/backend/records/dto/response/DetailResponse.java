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
public class DetailResponse {

    private Long draftId;
    private Long residentId;
    private String residentName;
    private String originalText;
    private String refinedText;
    private String approvalStatus;
    private String recordDate;
    private String updatedAt;

    public static DetailResponse from(RefinedRecord refinedRecord) {
        return DetailResponse.builder()
                .draftId(refinedRecord.getId())
                .residentId(refinedRecord.getResident().getId())
                .residentName(refinedRecord.getResident().getName())
                .originalText(refinedRecord.getLlmText())
                .refinedText(refinedRecord.getCurrentText())
                .approvalStatus(refinedRecord.getApprovalStatus().name())
                .recordDate(refinedRecord.getRecordDate().toString())
                .updatedAt(refinedRecord.getUpdatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }
}
