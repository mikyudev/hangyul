package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from AppNotification n
             where n.refinedRecord.id in :refinedRecordIds
            """)
    int deleteByRefinedRecord_IdIn(@Param("refinedRecordIds") Collection<Long> refinedRecordIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from AppNotification n
             where n.guardian.id = :guardianId
            """)
    int deleteByGuardian_Id(@Param("guardianId") Long guardianId);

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
              and n.status in :statuses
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
            @Param("statuses") Collection<NotificationStatus> statuses,
            @Param("draftIds") Collection<Long> draftIds
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection(
                uh.id,
                uh.fileName,
                uh.targetPeriod,
                uh.uploadedAt,
                count(n.id),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.SENT then 1 else 0 end),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.FAILED then 1 else 0 end),
                sum(case when n.status in (com.ssafy.k14f207.backend.records.domain.NotificationStatus.QUEUED, com.ssafy.k14f207.backend.records.domain.NotificationStatus.SCHEDULED) then 1 else 0 end),
                max(n.sentAt)
            )
            from AppNotification n
            join n.uploadHistory uh
            where n.facility.id = :facilityId
            group by uh.id, uh.fileName, uh.targetPeriod, uh.uploadedAt
            order by uh.uploadedAt desc, uh.id desc
            """)
    List<NotifUploadSummaryProjection> findUploadSummariesByFacilityId(@Param("facilityId") Long facilityId);

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection(
                uh.id,
                uh.fileName,
                uh.targetPeriod,
                uh.uploadedAt,
                count(n.id),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.SENT then 1 else 0 end),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.FAILED then 1 else 0 end),
                sum(case when n.status in (com.ssafy.k14f207.backend.records.domain.NotificationStatus.QUEUED, com.ssafy.k14f207.backend.records.domain.NotificationStatus.SCHEDULED) then 1 else 0 end),
                max(n.sentAt)
            )
            from AppNotification n
            join n.uploadHistory uh
            where n.facility.id = :facilityId
              and uh.uploadedAt >= :startAt
            group by uh.id, uh.fileName, uh.targetPeriod, uh.uploadedAt
            order by uh.uploadedAt desc, uh.id desc
            """)
    List<NotifUploadSummaryProjection> findUploadSummariesByFacilityIdAndUploadedAtGreaterThanEqual(
            @Param("facilityId") Long facilityId,
            @Param("startAt") OffsetDateTime startAt
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection(
                uh.id,
                uh.fileName,
                uh.targetPeriod,
                uh.uploadedAt,
                count(n.id),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.SENT then 1 else 0 end),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.FAILED then 1 else 0 end),
                sum(case when n.status in (com.ssafy.k14f207.backend.records.domain.NotificationStatus.QUEUED, com.ssafy.k14f207.backend.records.domain.NotificationStatus.SCHEDULED) then 1 else 0 end),
                max(n.sentAt)
            )
            from AppNotification n
            join n.uploadHistory uh
            where n.facility.id = :facilityId
              and uh.uploadedAt < :endExclusive
            group by uh.id, uh.fileName, uh.targetPeriod, uh.uploadedAt
            order by uh.uploadedAt desc, uh.id desc
            """)
    List<NotifUploadSummaryProjection> findUploadSummariesByFacilityIdAndUploadedAtLessThan(
            @Param("facilityId") Long facilityId,
            @Param("endExclusive") OffsetDateTime endExclusive
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection(
                uh.id,
                uh.fileName,
                uh.targetPeriod,
                uh.uploadedAt,
                count(n.id),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.SENT then 1 else 0 end),
                sum(case when n.status = com.ssafy.k14f207.backend.records.domain.NotificationStatus.FAILED then 1 else 0 end),
                sum(case when n.status in (com.ssafy.k14f207.backend.records.domain.NotificationStatus.QUEUED, com.ssafy.k14f207.backend.records.domain.NotificationStatus.SCHEDULED) then 1 else 0 end),
                max(n.sentAt)
            )
            from AppNotification n
            join n.uploadHistory uh
            where n.facility.id = :facilityId
              and uh.uploadedAt >= :startAt
              and uh.uploadedAt < :endExclusive
            group by uh.id, uh.fileName, uh.targetPeriod, uh.uploadedAt
            order by uh.uploadedAt desc, uh.id desc
            """)
    List<NotifUploadSummaryProjection> findUploadSummariesByFacilityIdAndUploadedAtRange(
            @Param("facilityId") Long facilityId,
            @Param("startAt") OffsetDateTime startAt,
            @Param("endExclusive") OffsetDateTime endExclusive
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifUploadItemProjection(
                n.id,
                n.refinedRecord.id,
                n.refinedRecord.resident.id,
                n.refinedRecord.resident.name,
                n.guardian.id,
                n.guardian.name,
                n.templateCode,
                n.targetDate,
                n.status,
                n.sentAt,
                n.createdAt,
                n.failReason
            )
            from AppNotification n
            where n.facility.id = :facilityId
              and n.uploadHistory.id = :uploadId
            order by n.createdAt desc, n.id desc
            """)
    List<NotifUploadItemProjection> findUploadItemsByFacilityIdAndUploadId(
            @Param("facilityId") Long facilityId,
            @Param("uploadId") Long uploadId
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.NotifResidentSummaryProjection(
                n.id,
                n.uploadHistory.id,
                n.refinedRecord.id,
                n.refinedRecord.resident.id,
                n.refinedRecord.resident.name,
                n.refinedRecord.resident.room,
                n.guardian.id,
                n.guardian.name,
                n.templateCode,
                n.targetDate,
                n.status,
                n.sentAt,
                n.createdAt,
                n.failReason
            )
            from AppNotification n
            where n.facility.id = :facilityId
              and (
                    :startDate is null
                    or n.targetDate is null
                    or n.targetDate >= :startDate
              )
              and (
                    :endDate is null
                    or n.targetDate is null
                    or n.targetDate <= :endDate
              )
            order by n.createdAt desc, n.id desc
            """)
    List<NotifResidentSummaryProjection> findResidentSummariesByFacilityIdAndTargetDateRange(
            @Param("facilityId") Long facilityId,
            @Param("startDate") java.time.LocalDate startDate,
            @Param("endDate") java.time.LocalDate endDate
    );

    boolean existsByFacility_IdAndUploadHistory_Id(Long facilityId, Long uploadId);

    @Query("""
            select n
            from AppNotification n
            join fetch n.guardian
            join fetch n.refinedRecord rr
            join fetch rr.resident
            left join fetch n.uploadHistory
            where n.id = :notificationId
              and n.facility.id = :facilityId
            """)
    Optional<AppNotification> findDetailByFacilityIdAndNotificationId(
            @Param("facilityId") Long facilityId,
            @Param("notificationId") Long notificationId
    );
}
