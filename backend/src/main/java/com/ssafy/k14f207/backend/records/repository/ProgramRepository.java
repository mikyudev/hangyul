package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.Program;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProgramRepository extends JpaRepository<Program, Long> {

    Optional<Program> findByIdAndFacility_Id(Long id, Long facilityId);

    List<Program> findByFacility_IdAndTargetDateBetweenOrderByTargetDateDescIdDesc(
            Long facilityId,
            LocalDate from,
            LocalDate to
    );

    List<Program> findByFacility_IdAndTargetDateAndUploadHistoryIsNotNull(Long facilityId, LocalDate targetDate);

    List<Program> findByFacility_IdAndTargetDate(Long facilityId, LocalDate targetDate);

    @Query("""
            select distinct p.targetDate
              from Program p
             where p.facility.id = :facilityId
               and p.targetDate in :targetDates
             order by p.targetDate asc
            """)
    List<LocalDate> findDistinctTargetDatesIn(
            @Param("facilityId") Long facilityId,
            @Param("targetDates") List<LocalDate> targetDates
    );
}
