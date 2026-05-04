package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GuardianRepository extends JpaRepository<Guardian, Long> {

    Optional<Guardian> findByUserId(Long userId);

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
}
