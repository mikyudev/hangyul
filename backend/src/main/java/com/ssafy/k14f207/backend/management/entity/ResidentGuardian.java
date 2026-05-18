package com.ssafy.k14f207.backend.management.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "resident_guardian",
        indexes = {
                @Index(name = "idx_res_guardian_resident_consent", columnList = "resident_id, consent_status"),
                @Index(name = "idx_res_guardian_guardian_consent", columnList = "guardian_id, consent_status"),
                @Index(name = "idx_res_guardian_resident_guardian", columnList = "resident_id, guardian_id")
        },
        uniqueConstraints = @UniqueConstraint(columnNames = {"resident_id", "guardian_id"})
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ResidentGuardian {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "resident_id", nullable = false)
    private Long residentId;

    @Column(name = "guardian_id", nullable = false)
    private Long guardianId;

    @Column(length = 30)
    private String relationship;

    @Enumerated(EnumType.STRING)
    @Column(name = "consent_status", nullable = false, length = 20)
    private ConsentStatus consentStatus;

    @Column(name = "consent_given_at")
    private OffsetDateTime consentGivenAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "interest_tag", length = 20)
    private InterestTag interestTag;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Builder
    private ResidentGuardian(
            Long residentId,
            Long guardianId,
            String relationship,
            ConsentStatus consentStatus,
            OffsetDateTime consentGivenAt,
            InterestTag interestTag
    ) {
        this.residentId = residentId;
        this.guardianId = guardianId;
        this.relationship = relationship;
        this.consentStatus = consentStatus == null ? ConsentStatus.PENDING : consentStatus;
        this.consentGivenAt = consentGivenAt;
        this.interestTag = interestTag;
    }

    public void updateConsent(ConsentStatus status, OffsetDateTime givenAt) {
        this.consentStatus = status;
        this.consentGivenAt = givenAt;
        this.updatedAt = OffsetDateTime.now();
    }

    public void updateInterestTag(InterestTag interestTag) {
        this.interestTag = interestTag;
    }

    public void updateRelationship(String relationship) {
        this.relationship = relationship;
        this.updatedAt = OffsetDateTime.now();
    }

    public static ResidentGuardian createPending(Long residentId, Long guardianId, String relationship) {
        OffsetDateTime now = OffsetDateTime.now();
        ResidentGuardian residentGuardian = ResidentGuardian.builder()
                .residentId(residentId)
                .guardianId(guardianId)
                .relationship(relationship)
                .consentStatus(ConsentStatus.PENDING)
                .build();
        residentGuardian.createdAt = now;
        residentGuardian.updatedAt = now;
        return residentGuardian;
    }
}
