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
    /** "건강·간호" 영역의 요약 (CareRecordPreviewTemplateService.buildTemplateVariables 결과) */
    private String healthSummary;
    /** "건강·간호" 영역의 특이사항 */
    private String healthSpecial;
    /** "식사·신체활동" 영역의 요약 */
    private String mealSummary;
    /** "식사·신체활동" 영역의 특이사항 */
    private String mealSpecial;
    private String approvalStatus;
    private String updatedAt;

    public static PreviewResponse from(RefinedRecord refinedRecord) {
        return from(refinedRecord, refinedRecord.getCurrentText(), null, null, null, null);
    }

    public static PreviewResponse from(
            RefinedRecord refinedRecord,
            String sendText,
            String healthSummary,
            String healthSpecial,
            String mealSummary,
            String mealSpecial
    ) {
        return PreviewResponse.builder()
                .draftId(refinedRecord.getId())
                .residentId(refinedRecord.getResident().getId())
                .residentName(refinedRecord.getResident().getName())
                .sendText(sendText)
                .healthSummary(healthSummary)
                .healthSpecial(healthSpecial)
                .mealSummary(mealSummary)
                .mealSpecial(mealSpecial)
                .approvalStatus(refinedRecord.getApprovalStatus().name())
                .updatedAt(refinedRecord.getUpdatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }
}
