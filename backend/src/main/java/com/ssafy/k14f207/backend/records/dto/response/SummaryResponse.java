package com.ssafy.k14f207.backend.records.dto.response;

import com.ssafy.k14f207.backend.records.repository.SummaryProjection;
import java.time.format.DateTimeFormatter;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SummaryResponse {
    private Long draftId;
    private Long residentId;
    private String residentName;
    private String previewText;
    private String approvalStatus;
    private String updatedAt;

    public static SummaryResponse from(SummaryProjection projection) {
        return SummaryResponse.builder()
                .draftId(projection.getDraftId())
                .residentId(projection.getResidentId())
                .residentName(projection.getResidentName())
                .previewText(projection.getPreviewText())
                .approvalStatus(projection.getApprovalStatus().name())
                .updatedAt(projection.getUpdatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }
}



