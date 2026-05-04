package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FacilityGuardianRepository extends JpaRepository<FacilityGuardian, Long> {

    boolean existsByFacility_IdAndGuardian_Id(Long facilityId, Long guardianId);
}
