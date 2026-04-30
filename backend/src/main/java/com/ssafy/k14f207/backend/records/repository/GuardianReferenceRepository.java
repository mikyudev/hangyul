package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.GuardianReference;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GuardianReferenceRepository extends JpaRepository<GuardianReference, Long> {

    boolean existsByFacilityIdAndResidentId(Long facilityId, Long residentId);
}

