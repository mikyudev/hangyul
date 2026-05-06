package com.ssafy.k14f207.backend.notif.dto.response;

import com.ssafy.k14f207.backend.records.repository.NotifUploadItemProjection;
import java.time.format.DateTimeFormatter;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifUploadItemResponse {

    private Long notificationId;
    private Long refinedRecordId;
    private Long residentId;
    private String residentName;
    private Long guardianId;
    private String guardianName;
    private String templateCode;
    private String targetDate;
    private String status;
    private String sentAt;
    private String createdAt;
    private String failReason;

    public static NotifUploadItemResponse from(NotifUploadItemProjection projection) {
        return NotifUploadItemResponse.builder()
                .notificationId(projection.getNotificationId())
                .refinedRecordId(projection.getRefinedRecordId())
                .residentId(projection.getResidentId())
                .residentName(projection.getResidentName())
                .guardianId(projection.getGuardianId())
                .guardianName(projection.getGuardianName())
                .templateCode(projection.getTemplateCode())
                .targetDate(projection.getTargetDate() == null ? null : projection.getTargetDate().toString())
                .status(projection.getStatus().name())
                .sentAt(projection.getSentAt() == null
                        ? null
                        : projection.getSentAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .createdAt(projection.getCreatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .failReason(projection.getFailReason())
                .build();
    }
}

