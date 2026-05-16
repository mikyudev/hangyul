package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.Resident;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    Optional<Resident> findByFacilityIdAndName(Long facilityId, String name);

    List<Resident> findAllByFacilityIdAndName(Long facilityId, String name);

    List<Resident> findAllByFacilityIdAndNameOrderByIdAsc(Long facilityId, String name);

    List<Resident> findAllByFacilityIdAndNameInOrderByNameAscIdAsc(Long facilityId, List<String> names);

    Optional<Resident> findByFacilityIdAndNameAndBirthDate(Long facilityId, String name, LocalDate birthDate);

    boolean existsByFacilityIdAndNameAndBirthDate(Long facilityId, String name, LocalDate birthDate);

    List<Resident> findByFacilityIdOrderByAdmittedAtDescIdDesc(Long facilityId);

    Optional<Resident> findByIdAndFacilityId(Long id, Long facilityId);

    @Query("""
            SELECT r
              FROM Resident r
             WHERE r.facilityId = :facilityId
               AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR LOWER(r.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               )
             ORDER BY r.admittedAt DESC, r.id DESC
            """)
    List<Resident> searchByFacilityId(
            @Param("facilityId") Long facilityId,
            @Param("keyword") String keyword
    );

    @Query("""
            SELECT r
              FROM Resident r
             WHERE r.facilityId = :facilityId
               AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR LOWER(r.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               )
            """)
    Page<Resident> searchPageByFacilityId(
            @Param("facilityId") Long facilityId,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}

