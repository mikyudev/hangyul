package com.ssafy.k14f207.backend.records.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApproveDuplicateTargetResponse {

    private Long draftId;
    private Long residentId;
    private String residentName;
    private LocalDate targetDate;
    private Long guardianId;
    private String guardianName;
    private String guardianPhoneMasked;
    private OffsetDateTime lastSentAt;
    private long sentCount;
}
