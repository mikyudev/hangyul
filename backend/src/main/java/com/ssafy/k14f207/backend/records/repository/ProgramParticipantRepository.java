package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProgramParticipantRepository extends JpaRepository<ProgramParticipant, Long> {

    List<ProgramParticipant> findByProgram_IdOrderByIdAsc(Long programId);

    Optional<ProgramParticipant> findByIdAndProgram_Id(Long id, Long programId);

    @Query("""
            select pp
              from ProgramParticipant pp
              join fetch pp.program p
             where pp.resident.id = :residentId
               and pp.attended = true
               and p.targetDate = :targetDate
             order by p.id desc, pp.id asc
            """)
    List<ProgramParticipant> findAttendedWithProgramByResidentIdAndTargetDate(
            @Param("residentId") Long residentId,
            @Param("targetDate") LocalDate targetDate
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ProgramParticipant pp
             where pp.program.id in :programIds
            """)
    int deleteByProgramIds(@Param("programIds") List<Long> programIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ProgramParticipant pp
             where pp.resident.id in :residentIds
            """)
    int deleteByResidentIds(@Param("residentIds") List<Long> residentIds);

    @Query("""
            select distinct pp.resident.id
              from ProgramParticipant pp
             where pp.program.facility.id = :facilityId
               and pp.rawResidentName = :rawResidentName
               and pp.resident is not null
            """)
    List<Long> findDistinctResidentIdsByFacilityIdAndRawResidentName(
            @Param("facilityId") Long facilityId,
            @Param("rawResidentName") String rawResidentName
    );
}
