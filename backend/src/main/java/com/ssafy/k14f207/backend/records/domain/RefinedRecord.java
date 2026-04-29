package com.ssafy.k14f207.backend.records.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "refined_record")
@Getter
@NoArgsConstructor
public class RefinedRecord {

    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resident_id", nullable = false)
    private Resident resident;

    @Column(name = "current_text", nullable = false)
    private String currentText;

    @Column(name = "llm_text", nullable = false)
    private String llmText;

    @Column(name = "record_date", nullable = false)
    private LocalDate recordDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false)
    private ApprovalStatus approvalStatus;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public void editCurrentText(String refinedText) {
        this.currentText = refinedText;
    }

    public void approve() {
        this.approvalStatus = ApprovalStatus.APPROVED;
    }
}


