package com.ssafy.k14f207.backend.records.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "upload_history")
@Getter
@NoArgsConstructor
public class UploadHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "facility_id", nullable = false)
    private Long facilityId;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false)
    private UploadKind kind;

    @Column(name = "file_name")
    private String fileName;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private UploadStatus status;

    @Column(name = "target_period")
    private String targetPeriod;

    @Column(name = "resident_count")
    private Integer residentCount;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private OffsetDateTime uploadedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    private UploadHistory(
            Long facilityId,
            UploadKind kind,
            String fileName,
            UploadStatus status,
            String targetPeriod,
            OffsetDateTime uploadedAt
    ) {
        this.facilityId = facilityId;
        this.kind = kind;
        this.fileName = fileName;
        this.status = status;
        this.targetPeriod = targetPeriod;
        this.uploadedAt = uploadedAt;
    }

    public static UploadHistory startUpload(
            Long facilityId,
            UploadKind kind,
            String fileName,
            String targetPeriod
    ) {
        return new UploadHistory(
                facilityId,
                kind,
                fileName,
                UploadStatus.PARSING,
                targetPeriod,
                OffsetDateTime.now()
        );
    }

    public static UploadHistory startCareRecordUpload(Long facilityId, String fileName, String targetPeriod) {
        return startUpload(facilityId, UploadKind.CARE_RECORD, fileName, targetPeriod);
    }

    public static UploadHistory startPendingDuplicateUpload(
            Long facilityId,
            UploadKind kind,
            String fileName,
            String targetPeriod
    ) {
        return new UploadHistory(
                facilityId,
                kind,
                fileName,
                UploadStatus.PENDING,
                targetPeriod,
                OffsetDateTime.now()
        );
    }

    public void markParsing() {
        this.status = UploadStatus.PARSING;
        this.errorMessage = null;
        this.completedAt = null;
    }

    public void markDone(int residentCount) {
        this.status = UploadStatus.DONE;
        this.residentCount = residentCount;
        this.errorMessage = null;
        this.completedAt = OffsetDateTime.now();
    }

    public void markFailed(String errorMessage) {
        this.status = UploadStatus.FAILED;
        this.errorMessage = errorMessage;
        this.completedAt = OffsetDateTime.now();
    }
}

