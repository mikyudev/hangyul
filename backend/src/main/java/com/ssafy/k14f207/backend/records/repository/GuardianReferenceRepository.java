package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.GuardianReference;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GuardianReferenceRepository extends JpaRepository<GuardianReference, Long> {

    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                  FROM resident_guardian rg
                  JOIN facility_guardian fg ON fg.guardian_id = rg.guardian_id
                 WHERE fg.facility_id = :facilityId
                   AND rg.resident_id = :residentId
            )
            """, nativeQuery = true)
    boolean existsByFacilityIdAndResidentId(
            @Param("facilityId") Long facilityId,
            @Param("residentId") Long residentId
    );

    @Query(value = """
            SELECT DISTINCT rg.resident_id
              FROM resident_guardian rg
              JOIN facility_guardian fg ON fg.guardian_id = rg.guardian_id
             WHERE fg.facility_id = :facilityId
               AND rg.resident_id IN (:residentIds)
            """, nativeQuery = true)
    List<Long> findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(
            @Param("facilityId") Long facilityId,
            @Param("residentIds") Collection<Long> residentIds
    );

    @Query(value = """
            SELECT g.name
              FROM resident_guardian rg
              JOIN guardian g ON g.id = rg.guardian_id
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND rg.resident_id = :residentId
             ORDER BY CASE WHEN rg.consent_status = 'CONSENTED' THEN 0 ELSE 1 END,
                      rg.id ASC
             LIMIT 1
            """, nativeQuery = true)
    Optional<String> findPreferredGuardianName(
            @Param("facilityId") Long facilityId,
            @Param("residentId") Long residentId
    );
}
