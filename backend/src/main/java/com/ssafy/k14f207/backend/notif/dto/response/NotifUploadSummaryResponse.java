package com.ssafy.k14f207.backend.notif.dto.response;

import com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection;
import java.time.format.DateTimeFormatter;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifUploadSummaryResponse {

    private Long uploadId;
    private String fileName;
    private String targetPeriod;
    private String uploadedAt;
    private long totalCount;
    private long sentCount;
    private long failedCount;
    private long queuedCount;
    private String lastSentAt;

    public static NotifUploadSummaryResponse from(NotifUploadSummaryProjection projection) {
        return NotifUploadSummaryResponse.builder()
                .uploadId(projection.getUploadId())
                .fileName(projection.getFileName())
                .targetPeriod(projection.getTargetPeriod())
                .uploadedAt(projection.getUploadedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .totalCount(nullSafeLong(projection.getTotalCount()))
                .sentCount(nullSafeLong(projection.getSentCount()))
                .failedCount(nullSafeLong(projection.getFailedCount()))
                .queuedCount(nullSafeLong(projection.getQueuedCount()))
                .lastSentAt(projection.getLastSentAt() == null
                        ? null
                        : projection.getLastSentAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .build();
    }

    private static long nullSafeLong(Long value) {
        return value == null ? 0L : value;
    }
}

