package com.ssafy.k14f207.backend.management.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "facility_guardian",
        indexes = {
                @Index(name = "idx_facility_guardian_facility_guardian", columnList = "facility_id, guardian_id"),
                @Index(name = "idx_facility_guardian_guardian_facility", columnList = "guardian_id, facility_id")
        },
        uniqueConstraints = @UniqueConstraint(columnNames = {"facility_id", "guardian_id"})
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FacilityGuardian {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "facility_id", nullable = false)
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guardian_id", nullable = false)
    private Guardian guardian;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public static FacilityGuardian link(Facility facility, Guardian guardian) {
        FacilityGuardian facilityGuardian = new FacilityGuardian();
        facilityGuardian.facility = facility;
        facilityGuardian.guardian = guardian;
        OffsetDateTime now = OffsetDateTime.now();
        facilityGuardian.createdAt = now;
        facilityGuardian.updatedAt = now;
        return facilityGuardian;
    }
}
