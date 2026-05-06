package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FacilityGuardianRepository extends JpaRepository<FacilityGuardian, Long> {

    boolean existsByFacility_IdAndGuardian_Id(Long facilityId, Long guardianId);

    List<FacilityGuardian> findByFacility_Id(Long facilityId);

    void deleteByFacility_IdAndGuardian_IdIn(Long facilityId, Collection<Long> guardianIds);

    void deleteByFacility_IdAndGuardian_Id(Long facilityId, Long guardianId);

    long countByGuardian_Id(Long guardianId);
}
