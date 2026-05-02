package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ResidentGuardianRepository extends JpaRepository<ResidentGuardian, Long> {

    List<ResidentGuardian> findByResidentId(Long residentId);

    List<ResidentGuardian> findByGuardianId(Long guardianId);

    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                  FROM resident_guardian rg
                  JOIN guardian g ON g.id = rg.guardian_id
                 WHERE rg.resident_id = :residentId
                   AND g.facility_id  = :facilityId
            )
            """, nativeQuery = true)
    boolean existsByResidentIdAndGuardianFacilityId(
            @Param("residentId") Long residentId,
            @Param("facilityId") Long facilityId
    );
}
