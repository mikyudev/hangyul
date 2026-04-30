package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.Resident;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    Optional<Resident> findByFacilityIdAndName(Long facilityId, String name);
}

