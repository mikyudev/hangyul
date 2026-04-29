package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class SummaryProjection {

    private Long draftId;
    private Long residentId;
    private String residentName;
    private String previewText;
    private ApprovalStatus approvalStatus;
    private OffsetDateTime updatedAt;
}


