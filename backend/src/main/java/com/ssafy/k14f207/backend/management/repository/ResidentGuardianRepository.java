package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ResidentGuardianRepository extends JpaRepository<ResidentGuardian, Long> {

    List<ResidentGuardian> findByResidentId(Long residentId);

    List<ResidentGuardian> findByResidentIdAndConsentStatus(Long residentId, ConsentStatus consentStatus);

    List<ResidentGuardian> findByGuardianId(Long guardianId);

    List<ResidentGuardian> findByGuardianIdAndConsentStatus(Long guardianId, ConsentStatus consentStatus);

    List<ResidentGuardian> findByGuardianIdInAndConsentStatus(Collection<Long> guardianIds, ConsentStatus consentStatus);

    List<ResidentGuardian> findByResidentIdIn(Collection<Long> residentIds);

    List<ResidentGuardian> findByResidentIdInAndConsentStatus(Collection<Long> residentIds, ConsentStatus consentStatus);

    List<ResidentGuardian> findByGuardianIdIn(Collection<Long> guardianIds);

    Optional<ResidentGuardian> findByResidentIdAndGuardianId(Long residentId, Long guardianId);

    boolean existsByResidentIdAndGuardianId(Long residentId, Long guardianId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ResidentGuardian rg
             where rg.residentId in :residentIds
            """)
    int deleteByResidentIdIn(@Param("residentIds") Collection<Long> residentIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ResidentGuardian rg
             where rg.residentId in :residentIds
               and rg.guardianId in :guardianIds
            """)
    int deleteByResidentIdInAndGuardianIdIn(
            @Param("residentIds") Collection<Long> residentIds,
            @Param("guardianIds") Collection<Long> guardianIds
    );

    void deleteByResidentIdAndGuardianId(Long residentId, Long guardianId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ResidentGuardian rg
             where rg.guardianId = :guardianId
            """)
    int deleteByGuardianId(@Param("guardianId") Long guardianId);

    @Query(value = """
            SELECT EXISTS (
                SELECT 1
                  FROM resident_guardian rg
                  JOIN facility_guardian fg ON fg.guardian_id = rg.guardian_id
                 WHERE rg.resident_id = :residentId
                   AND fg.facility_id = :facilityId
            )
            """, nativeQuery = true)
    boolean existsByResidentIdAndGuardianFacilityId(
            @Param("residentId") Long residentId,
            @Param("facilityId") Long facilityId
    );

    @Query(value = """
            SELECT rg.resident_id AS residentId,
                   r.name AS residentName,
                   r.room AS room,
                   rg.guardian_id AS guardianId,
                   g.name AS guardianName,
                   rg.relationship AS relationship,
                   rg.consent_status AS consentStatus
              FROM resident_guardian rg
              JOIN resident r ON r.id = rg.resident_id
              JOIN guardian g ON g.id = rg.guardian_id
              JOIN facility_guardian fg ON fg.guardian_id = rg.guardian_id
             WHERE r.facility_id = :facilityId
               AND fg.facility_id = :facilityId
             ORDER BY rg.resident_id ASC, rg.guardian_id ASC
            """, nativeQuery = true)
    List<ResidentGuardianLinkProjection> findResidentGuardianLinksByFacilityId(
            @Param("facilityId") Long facilityId
    );
}
