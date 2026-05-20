package com.ssafy.k14f207.backend.records.domain;

import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "notification",
        indexes = {
                @Index(name = "idx_notification_facility_upload_created_id", columnList = "facility_id, upload_id, created_at, id"),
                @Index(name = "idx_notification_upload_status", columnList = "upload_id, status"),
                @Index(name = "idx_notification_guardian_sent_at", columnList = "guardian_id, sent_at")
        }
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "facility_id", nullable = false)
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guardian_id", nullable = false)
    private Guardian guardian;

    @Column(name = "template_code", nullable = false, length = 10)
    private String templateCode;

    @Column(name = "target_date")
    private LocalDate targetDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "refined_record_id", nullable = false)
    private RefinedRecord refinedRecord;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "upload_id")
    private UploadHistory uploadHistory;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationStatus status;

    @Column(name = "fail_reason", length = 50)
    private String failReason;

    @Column(name = "sent_text_snapshot", columnDefinition = "TEXT")
    private String sentTextSnapshot;

    @Column(name = "sent_at")
    private OffsetDateTime sentAt;

    @Column(name = "scheduled_at")
    private OffsetDateTime scheduledAt;

    @Column(name = "solapi_group_id", length = 64)
    private String solapiGroupId;

    @Column(name = "solapi_message_id", length = 64)
    private String solapiMessageId;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Builder
    private AppNotification(
            Facility facility,
            Guardian guardian,
            String templateCode,
            LocalDate targetDate,
            RefinedRecord refinedRecord,
            UploadHistory uploadHistory,
            NotificationStatus status,
            String sentTextSnapshot,
            OffsetDateTime createdAt
    ) {
        this.facility = facility;
        this.guardian = guardian;
        this.templateCode = templateCode;
        this.targetDate = targetDate;
        this.refinedRecord = refinedRecord;
        this.uploadHistory = uploadHistory;
        this.status = status;
        this.sentTextSnapshot = sentTextSnapshot;
        this.createdAt = createdAt;
    }

    public static AppNotification createQueued(
            Facility facility,
            Guardian guardian,
            RefinedRecord refinedRecord,
            UploadHistory uploadHistory,
            String templateCode,
            LocalDate targetDate,
            String sentTextSnapshot
    ) {
        return AppNotification.builder()
                .facility(facility)
                .guardian(guardian)
                .refinedRecord(refinedRecord)
                .uploadHistory(uploadHistory)
                .templateCode(templateCode)
                .targetDate(targetDate)
                .status(NotificationStatus.QUEUED)
                .sentTextSnapshot(truncateSnapshot(sentTextSnapshot))
                .createdAt(KoreaTime.now())
                .build();
    }

    public void markSent(OffsetDateTime sentAt) {
        markSent(sentAt, null, null);
    }

    public void markSent(OffsetDateTime sentAt, String solapiGroupId, String solapiMessageId) {
        this.status = NotificationStatus.SENT;
        this.sentAt = sentAt;
        this.scheduledAt = null;
        this.solapiGroupId = truncateProviderId(solapiGroupId);
        this.solapiMessageId = truncateProviderId(solapiMessageId);
        this.failReason = null;
    }

    public void markScheduled(OffsetDateTime scheduledAt, String solapiGroupId, String solapiMessageId) {
        this.status = NotificationStatus.SCHEDULED;
        this.scheduledAt = scheduledAt;
        this.solapiGroupId = truncateProviderId(solapiGroupId);
        this.solapiMessageId = truncateProviderId(solapiMessageId);
        this.failReason = null;
    }

    public void markFailed(String failReason) {
        this.status = NotificationStatus.FAILED;
        this.failReason = truncateReason(failReason);
    }

    private static String truncateProviderId(String value) {
        if (value == null) {
            return null;
        }
        return value.length() > 64 ? value.substring(0, 64) : value;
    }

    private static String truncateReason(String reason) {
        if (reason == null) {
            return null;
        }
        return reason.length() > 50 ? reason.substring(0, 50) : reason;
    }

    private static String truncateSnapshot(String snapshot) {
        if (snapshot == null) {
            return null;
        }
        return snapshot.length() > 1000 ? snapshot.substring(0, 1000) : snapshot;
    }
}
