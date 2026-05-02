package com.ssafy.k14f207.backend.records.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "guardian")
@Getter
@NoArgsConstructor
public class GuardianReference {

    @Id
    private Long id;

    @Column(name = "facility_id", nullable = false)
    private Long facilityId;

    @Column(name = "resident_id", nullable = false)
    private Long residentId;
}

