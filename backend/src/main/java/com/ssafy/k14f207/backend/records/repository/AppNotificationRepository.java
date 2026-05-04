package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    void deleteByRefinedRecord_IdIn(Collection<Long> refinedRecordIds);

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.ApprovalDuplicateTargetProjection(
                n.refinedRecord.id,
                n.refinedRecord.resident.id,
                n.refinedRecord.resident.name,
                n.targetDate,
                n.guardian.id,
                n.guardian.name,
                n.guardian.phone,
                max(n.sentAt),
                count(n.id)
            )
            from AppNotification n
            where n.facility.id = :facilityId
              and n.status = :status
              and n.refinedRecord.id in :draftIds
            group by
                n.refinedRecord.id,
                n.refinedRecord.resident.id,
                n.refinedRecord.resident.name,
                n.targetDate,
                n.guardian.id,
                n.guardian.name,
                n.guardian.phone
            order by n.refinedRecord.id asc, n.guardian.name asc
            """)
    List<ApprovalDuplicateTargetProjection> findDuplicateSendTargetsByFacilityAndDraftIds(
            @Param("facilityId") Long facilityId,
            @Param("status") NotificationStatus status,
            @Param("draftIds") Collection<Long> draftIds
    );
}
