package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.Resident;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface FacilityReferenceRepository extends Repository<Resident, Long> {

    @Query(value = """
            SELECT f.name
            FROM facility f
            WHERE f.id = :facilityId
            """, nativeQuery = true)
    Optional<String> findFacilityNameById(@Param("facilityId") Long facilityId);
}
