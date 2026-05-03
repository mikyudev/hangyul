package com.ssafy.k14f207.backend.management.repository;

import com.ssafy.k14f207.backend.management.entity.Facility;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FacilityRepository extends JpaRepository<Facility, Long> {

    Optional<Facility> findByUserId(Long userId);
}
