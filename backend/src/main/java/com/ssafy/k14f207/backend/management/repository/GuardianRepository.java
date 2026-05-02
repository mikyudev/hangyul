package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GuardianRepository extends JpaRepository<Guardian, Long> {

    Optional<Guardian> findByUserId(Long userId);

    Optional<Guardian> findByFacilityIdAndNameAndBirthDate(Long facilityId, String name, LocalDate birthDate);
}
