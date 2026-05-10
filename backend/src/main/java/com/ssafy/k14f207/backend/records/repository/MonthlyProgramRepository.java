package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MonthlyProgramRepository extends JpaRepository<MonthlyProgram, Long> {

    Optional<MonthlyProgram> findByFacility_IdAndMonthStartDate(Long facilityId, LocalDate monthStartDate);

    Optional<MonthlyProgram> findByIdAndFacility_Id(Long id, Long facilityId);
}

