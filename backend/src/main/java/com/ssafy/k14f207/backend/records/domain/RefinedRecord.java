package com.ssafy.k14f207.backend.records.domain;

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
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "refined_record",
        indexes = {
                @Index(
                        name = "idx_refined_record_resident_status_date_id",
                        columnList = "resident_id, approval_status, record_date, id"
                ),
                @Index(
                        name = "idx_refined_record_facility_status_date_raw",
                        columnList = "facility_id, approval_status, record_date, raw_record_id"
                )
        },
        uniqueConstraints = @UniqueConstraint(columnNames = {"resident_id", "record_date"})
)
@Getter
@NoArgsConstructor
public class RefinedRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "facility_id", nullable = false)
    private Long facilityId;

    @Column(name = "raw_record_id", nullable = false, unique = true)
    private Long rawRecordId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resident_id", nullable = false)
    private Resident resident;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "current_text", nullable = false, columnDefinition = "jsonb")
    private String currentText;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "llm_text", nullable = false, columnDefinition = "jsonb")
    private String llmText;

    @Column(name = "record_date", nullable = false)
    private LocalDate recordDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false)
    private ApprovalStatus approvalStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    private RefinedRecord(
            Long facilityId,
            Long rawRecordId,
            Resident resident,
            LocalDate recordDate,
            String llmText,
            String currentText,
            ApprovalStatus approvalStatus,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt
    ) {
        this.facilityId = facilityId;
        this.rawRecordId = rawRecordId;
        this.resident = resident;
        this.recordDate = recordDate;
        this.llmText = llmText;
        this.currentText = currentText;
        this.approvalStatus = approvalStatus;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static RefinedRecord createDraft(
            Long facilityId,
            Long rawRecordId,
            Resident resident,
            LocalDate recordDate,
            String llmText,
            String currentText
    ) {
        OffsetDateTime now = OffsetDateTime.now();
        return new RefinedRecord(
                facilityId,
                rawRecordId,
                resident,
                recordDate,
                llmText,
                currentText,
                ApprovalStatus.DRAFT,
                now,
                now
        );
    }

    public void editCurrentText(String refinedText) {
        this.currentText = refinedText;
        this.updatedAt = OffsetDateTime.now();
    }

    public void approve() {
        this.approvalStatus = ApprovalStatus.APPROVED;
        this.updatedAt = OffsetDateTime.now();
    }

    public void replaceFromReupload(Long rawRecordId, String llmText, String currentText) {
        this.rawRecordId = rawRecordId;
        this.llmText = llmText;
        this.currentText = currentText;
        this.approvalStatus = ApprovalStatus.DRAFT;
        this.updatedAt = OffsetDateTime.now();
    }

    public boolean applyRefineResult(String mergedLlmText) {
        if (mergedLlmText == null || mergedLlmText.equals(this.llmText)) {
            return false;
        }

        boolean isCurrentTextSyncedWithLlm = this.currentText.equals(this.llmText);
        this.llmText = mergedLlmText;
        if (this.approvalStatus == ApprovalStatus.DRAFT && isCurrentTextSyncedWithLlm) {
            this.currentText = mergedLlmText;
        }

        this.updatedAt = OffsetDateTime.now();
        return true;
    }
}


