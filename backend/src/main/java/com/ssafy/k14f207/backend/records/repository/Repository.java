package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface Repository extends JpaRepository<RefinedRecord, Long> {

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.SummaryProjection(
                rr.id,
                rr.resident.id,
                rr.resident.name,
                rr.currentText,
                rr.approvalStatus,
                rr.updatedAt
            )
            from RefinedRecord rr
            where rr.facilityId = :facilityId
              and rr.approvalStatus = :approvalStatus
            order by rr.updatedAt desc
            """)
    List<SummaryProjection> findDraftSummariesByFacilityId(Long facilityId, ApprovalStatus approvalStatus);

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.SummaryProjection(
                rr.id,
                rr.resident.id,
                rr.resident.name,
                rr.currentText,
                rr.approvalStatus,
                rr.updatedAt
            )
            from RefinedRecord rr
            where rr.facilityId = :facilityId
              and rr.approvalStatus = :approvalStatus
              and rr.recordDate = :recordDate
            order by rr.updatedAt desc
            """)
    List<SummaryProjection> findDraftSummariesByFacilityIdAndRecordDate(
            @Param("facilityId") Long facilityId,
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("recordDate") LocalDate recordDate
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.SummaryProjection(
                rr.id,
                rr.resident.id,
                rr.resident.name,
                rr.currentText,
                rr.approvalStatus,
                rr.updatedAt
            )
            from RefinedRecord rr, RawRecord rawRecord
            join rawRecord.uploadHistory uploadHistory
            where rr.facilityId = :facilityId
              and rr.approvalStatus = :approvalStatus
              and rr.rawRecordId = rawRecord.id
              and rawRecord.facilityId = :facilityId
              and uploadHistory.id = :uploadId
              and uploadHistory.facilityId = :facilityId
              and uploadHistory.kind = :uploadKind
            order by rr.updatedAt desc
            """)
    List<SummaryProjection> findDraftSummariesByFacilityIdAndUploadId(
            @Param("facilityId") Long facilityId,
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("uploadId") Long uploadId,
            @Param("uploadKind") UploadKind uploadKind
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.SummaryProjection(
                rr.id,
                rr.resident.id,
                rr.resident.name,
                rr.currentText,
                rr.approvalStatus,
                rr.updatedAt
            )
            from RefinedRecord rr, RawRecord rawRecord
            join rawRecord.uploadHistory uploadHistory
            where rr.facilityId = :facilityId
              and rr.approvalStatus = :approvalStatus
              and rr.recordDate = :recordDate
              and rr.rawRecordId = rawRecord.id
              and rawRecord.facilityId = :facilityId
              and uploadHistory.id = :uploadId
              and uploadHistory.facilityId = :facilityId
              and uploadHistory.kind = :uploadKind
            order by rr.updatedAt desc
            """)
    List<SummaryProjection> findDraftSummariesByFacilityIdAndUploadIdAndRecordDate(
            @Param("facilityId") Long facilityId,
            @Param("approvalStatus") ApprovalStatus approvalStatus,
            @Param("uploadId") Long uploadId,
            @Param("uploadKind") UploadKind uploadKind,
            @Param("recordDate") LocalDate recordDate
    );

    @Query("""
            select new com.ssafy.k14f207.backend.records.repository.ManagementCareDetailSummaryProjection(
                rr.id,
                rr.resident.id,
                rr.resident.name,
                rr.resident.room,
                rr.recordDate,
                rr.updatedAt
            )
            from RefinedRecord rr
            where rr.facilityId = :facilityId
              and rr.approvalStatus = com.ssafy.k14f207.backend.records.domain.ApprovalStatus.APPROVED
            order by rr.resident.name asc, rr.recordDate desc, rr.id desc
            """)
    List<ManagementCareDetailSummaryProjection> findApprovedDetailSummariesByFacilityId(
            @Param("facilityId") Long facilityId
    );

    Optional<RefinedRecord> findByIdAndFacilityId(Long id, Long facilityId);

    Optional<RefinedRecord> findByIdAndResident_IdAndApprovalStatus(Long id, Long residentId, ApprovalStatus approvalStatus);

    List<RefinedRecord> findByIdInAndFacilityId(Collection<Long> ids, Long facilityId);

    Optional<RefinedRecord> findByResidentIdAndRecordDate(Long residentId, LocalDate recordDate);

    List<RefinedRecord> findByResident_IdInAndRecordDate(Collection<Long> residentIds, LocalDate recordDate);

    Optional<RefinedRecord> findByRawRecordId(Long rawRecordId);

    List<RefinedRecord> findByResident_IdAndApprovalStatusOrderByRecordDateDescIdDesc(Long residentId, ApprovalStatus approvalStatus);

    List<RefinedRecord> findByResident_IdAndApprovalStatusAndRecordDateBetweenOrderByRecordDateDescIdDesc(
            Long residentId,
            ApprovalStatus approvalStatus,
            LocalDate from,
            LocalDate to
    );

    List<RefinedRecord> findByResidentIdIn(Collection<Long> residentIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from RefinedRecord rr
             where rr.resident.id in :residentIds
            """)
    int deleteByResidentIdIn(@Param("residentIds") Collection<Long> residentIds);
}
