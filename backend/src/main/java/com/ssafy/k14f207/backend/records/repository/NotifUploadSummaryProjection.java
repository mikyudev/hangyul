package com.ssafy.k14f207.backend.records.repository;

import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class NotifUploadSummaryProjection {

    private Long uploadId;
    private String fileName;
    private String targetPeriod;
    private OffsetDateTime uploadedAt;
    private Long totalCount;
    private Long sentCount;
    private Long failedCount;
    private Long queuedCount;
    private OffsetDateTime lastSentAt;
}

