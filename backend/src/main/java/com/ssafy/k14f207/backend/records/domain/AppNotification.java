package com.ssafy.k14f207.backend.records.domain;

import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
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
@Table(name = "notification")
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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationStatus status;

    @Column(name = "fail_reason", length = 50)
    private String failReason;

    @Column(name = "sent_at")
    private OffsetDateTime sentAt;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Builder
    private AppNotification(
            Facility facility,
            Guardian guardian,
            String templateCode,
            LocalDate targetDate,
            RefinedRecord refinedRecord,
            NotificationStatus status,
            OffsetDateTime createdAt
    ) {
        this.facility = facility;
        this.guardian = guardian;
        this.templateCode = templateCode;
        this.targetDate = targetDate;
        this.refinedRecord = refinedRecord;
        this.status = status;
        this.createdAt = createdAt;
    }

    public static AppNotification createQueued(
            Facility facility,
            Guardian guardian,
            RefinedRecord refinedRecord,
            String templateCode,
            LocalDate targetDate
    ) {
        return AppNotification.builder()
                .facility(facility)
                .guardian(guardian)
                .refinedRecord(refinedRecord)
                .templateCode(templateCode)
                .targetDate(targetDate)
                .status(NotificationStatus.QUEUED)
                .createdAt(OffsetDateTime.now())
                .build();
    }

    public void markSent(OffsetDateTime sentAt) {
        this.status = NotificationStatus.SENT;
        this.sentAt = sentAt;
        this.failReason = null;
    }

    public void markFailed(String failReason) {
        this.status = NotificationStatus.FAILED;
        this.failReason = truncateReason(failReason);
    }

    private static String truncateReason(String reason) {
        if (reason == null) {
            return null;
        }
        return reason.length() > 50 ? reason.substring(0, 50) : reason;
    }
}
