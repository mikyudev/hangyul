package com.ssafy.k14f207.backend.records.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "resident",
        indexes = {
                @Index(name = "idx_resident_facility_admitted_id", columnList = "facility_id, admitted_at, id"),
                @Index(name = "idx_resident_facility_name", columnList = "facility_id, name")
        }
)
@Getter
@NoArgsConstructor
public class Resident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "facility_id", nullable = false)
    private Long facilityId;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(length = 20)
    private String room;

    @Column(name = "admitted_at", nullable = false)
    private LocalDate admittedAt;

    @Column(name = "discharged_at")
    private LocalDate dischargedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public static Resident createForBaseUpload(
            Long facilityId,
            String name,
            LocalDate birthDate,
            String room,
            LocalDate admittedAt,
            LocalDate dischargedAt
    ) {
        Resident resident = new Resident();
        resident.facilityId = facilityId;
        resident.name = name;
        resident.birthDate = birthDate;
        resident.room = room;
        resident.admittedAt = admittedAt;
        resident.dischargedAt = dischargedAt;
        OffsetDateTime now = OffsetDateTime.now();
        resident.createdAt = now;
        resident.updatedAt = now;
        return resident;
    }

    public void overwriteFromBaseUpload(
            String name,
            LocalDate birthDate,
            String room,
            LocalDate admittedAt,
            LocalDate dischargedAt
    ) {
        this.name = name;
        this.birthDate = birthDate;
        this.room = room;
        this.admittedAt = admittedAt;
        this.dischargedAt = dischargedAt;
        this.updatedAt = OffsetDateTime.now();
    }
}


