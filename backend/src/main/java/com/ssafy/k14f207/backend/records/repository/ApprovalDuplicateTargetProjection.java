package com.ssafy.k14f207.backend.records.repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class ApprovalDuplicateTargetProjection {

    private Long draftId;
    private Long residentId;
    private String residentName;
    private LocalDate targetDate;
    private Long guardianId;
    private String guardianName;
    private String guardianPhone;
    private OffsetDateTime lastSentAt;
    private long sentCount;
}
