package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UploadHistoryRepository extends JpaRepository<UploadHistory, Long> {

    boolean existsByFacilityIdAndKindAndTargetPeriod(Long facilityId, UploadKind kind, String targetPeriod);

    List<UploadHistory> findByFacilityIdAndKindOrderByUploadedAtDesc(Long facilityId, UploadKind kind);
}
