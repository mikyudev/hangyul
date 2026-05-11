package com.ssafy.k14f207.backend.notif.dto.response;

import com.ssafy.k14f207.backend.records.domain.AppNotification;
import java.time.format.DateTimeFormatter;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifItemDetailResponse {

    private Long notificationId;
    private Long uploadId;
    private String uploadFileName;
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
    private String sentTextSnapshot;

    public static NotifItemDetailResponse from(AppNotification notification) {
        return NotifItemDetailResponse.builder()
                .notificationId(notification.getId())
                .uploadId(notification.getUploadHistory() == null ? null : notification.getUploadHistory().getId())
                .uploadFileName(notification.getUploadHistory() == null ? null : notification.getUploadHistory().getFileName())
                .refinedRecordId(notification.getRefinedRecord().getId())
                .residentId(notification.getRefinedRecord().getResident().getId())
                .residentName(notification.getRefinedRecord().getResident().getName())
                .guardianId(notification.getGuardian().getId())
                .guardianName(notification.getGuardian().getName())
                .templateCode(notification.getTemplateCode())
                .targetDate(notification.getTargetDate() == null ? null : notification.getTargetDate().toString())
                .status(notification.getStatus().name())
                .sentAt(notification.getSentAt() == null
                        ? null
                        : notification.getSentAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .createdAt(notification.getCreatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .failReason(notification.getFailReason())
                .sentTextSnapshot(notification.getSentTextSnapshot())
                .build();
    }
}

