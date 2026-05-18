package com.ssafy.k14f207.backend.notif.dto.response;

import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.records.repository.NotifResidentSummaryProjection;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class NotifResidentSummaryItemResponse {

    private Long notificationId;
    private Long uploadId;
    private Long refinedRecordId;
    private Long residentId;
    private String residentName;
    private String residentRoom;
    private Long guardianId;
    private String guardianName;
    private String templateCode;
    private String targetDate;
    private String status;
    private String sentAt;
    private String createdAt;
    private String failReason;

    public static NotifResidentSummaryItemResponse from(NotifResidentSummaryProjection projection) {
        return NotifResidentSummaryItemResponse.builder()
                .notificationId(projection.getNotificationId())
                .uploadId(projection.getUploadId())
                .refinedRecordId(projection.getRefinedRecordId())
                .residentId(projection.getResidentId())
                .residentName(projection.getResidentName())
                .residentRoom(projection.getResidentRoom())
                .guardianId(projection.getGuardianId())
                .guardianName(projection.getGuardianName())
                .templateCode(projection.getTemplateCode())
                .targetDate(projection.getTargetDate() == null ? null : projection.getTargetDate().toString())
                .status(projection.getStatus().name())
                .sentAt(projection.getSentAt() == null ? null : KoreaTime.format(projection.getSentAt()))
                .createdAt(KoreaTime.format(projection.getCreatedAt()))
                .failReason(projection.getFailReason())
                .build();
    }
}
