package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GuardianRepository extends JpaRepository<Guardian, Long> {

    Optional<Guardian> findByUserId(Long userId);
    List<Guardian> findAllByNameAndBirthDateAndUserIdIsNull(String name, LocalDate birthDate);
    List<Guardian> findAllByNameAndBirthDate(String name, LocalDate birthDate);
    List<Guardian> findAllByNameAndPhone(String name, String phone);
    List<Guardian> findAllByNameAndPhoneAndUserIdIsNull(String name, String phone);

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND g.name = :name
               AND g.birth_date = :birthDate
             LIMIT 1
            """, nativeQuery = true)
    Optional<Guardian> findByFacilityIdAndNameAndBirthDate(
            @Param("facilityId") Long facilityId,
            @Param("name") String name,
            @Param("birthDate") LocalDate birthDate
    );

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND g.phone = :phone
             LIMIT 1
            """, nativeQuery = true)
    Optional<Guardian> findByFacilityIdAndPhone(
            @Param("facilityId") Long facilityId,
            @Param("phone") String phone
    );

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND regexp_replace(g.phone, '[^0-9]', '', 'g') = :normalizedPhone
             LIMIT 1
            """, nativeQuery = true)
    Optional<Guardian> findByFacilityIdAndNormalizedPhone(
            @Param("facilityId") Long facilityId,
            @Param("normalizedPhone") String normalizedPhone
    );

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
             ORDER BY g.created_at DESC, g.id DESC
            """, nativeQuery = true)
    List<Guardian> findAllByFacilityId(@Param("facilityId") Long facilityId);

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR g.name ILIKE CONCAT('%', :keyword, '%')
               )
             ORDER BY g.created_at DESC, g.id DESC
            """, nativeQuery = true)
    List<Guardian> searchByFacilityId(
            @Param("facilityId") Long facilityId,
            @Param("keyword") String keyword
    );

    @Query(value = """
            SELECT g
              FROM Guardian g
              JOIN FacilityGuardian fg ON fg.guardian = g
             WHERE fg.facility.id = :facilityId
               AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR LOWER(g.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               )
            """)
    Page<Guardian> searchPageByFacilityId(
            @Param("facilityId") Long facilityId,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query(value = """
            SELECT g.*
              FROM guardian g
              JOIN facility_guardian fg ON fg.guardian_id = g.id
             WHERE fg.facility_id = :facilityId
               AND g.id = :guardianId
             LIMIT 1
            """, nativeQuery = true)
    Optional<Guardian> findByIdAndFacilityId(
            @Param("guardianId") Long guardianId,
            @Param("facilityId") Long facilityId
    );
}
