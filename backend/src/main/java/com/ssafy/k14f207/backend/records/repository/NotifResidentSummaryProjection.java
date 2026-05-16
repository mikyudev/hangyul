package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class NotifResidentSummaryProjection {

    private Long notificationId;
    private Long uploadId;
    private Long refinedRecordId;
    private Long residentId;
    private String residentName;
    private String residentRoom;
    private Long guardianId;
    private String guardianName;
    private String templateCode;
    private LocalDate targetDate;
    private NotificationStatus status;
    private OffsetDateTime sentAt;
    private OffsetDateTime createdAt;
    private String failReason;
}
