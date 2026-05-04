package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UploadHistoryRepository extends JpaRepository<UploadHistory, Long> {

    boolean existsByFacilityIdAndKindAndTargetPeriod(Long facilityId, UploadKind kind, String targetPeriod);

    List<UploadHistory> findByFacilityIdAndKindOrderByUploadedAtDesc(Long facilityId, UploadKind kind);

    Optional<UploadHistory> findByIdAndFacilityIdAndKind(Long id, Long facilityId, UploadKind kind);

    List<UploadHistory> findByFacilityIdAndKindInOrderByUploadedAtDesc(Long facilityId, Collection<UploadKind> kinds);

    Optional<UploadHistory> findByIdAndFacilityIdAndKindIn(Long id, Long facilityId, Collection<UploadKind> kinds);
}
