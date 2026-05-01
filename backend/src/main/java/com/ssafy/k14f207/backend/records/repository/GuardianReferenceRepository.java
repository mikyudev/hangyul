package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.GuardianReference;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GuardianReferenceRepository extends JpaRepository<GuardianReference, Long> {

    boolean existsByFacilityIdAndResidentId(Long facilityId, Long residentId);

    @Query(value = """
            SELECT g.name
            FROM guardian g
            WHERE g.facility_id = :facilityId
              AND g.resident_id = :residentId
            ORDER BY CASE WHEN g.consent_status = 'CONSENTED' THEN 0 ELSE 1 END, g.id ASC
            LIMIT 1
            """, nativeQuery = true)
    Optional<String> findPreferredGuardianName(
            @Param("facilityId") Long facilityId,
            @Param("residentId") Long residentId
    );
}
