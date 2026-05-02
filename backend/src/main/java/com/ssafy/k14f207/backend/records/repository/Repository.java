package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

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
            where rr.approvalStatus = :approvalStatus
            order by rr.updatedAt desc
            """)
    List<SummaryProjection> findDraftSummaries(ApprovalStatus approvalStatus);

    Optional<RefinedRecord> findByResidentIdAndRecordDate(Long residentId, LocalDate recordDate);

    Optional<RefinedRecord> findByRawRecordId(Long rawRecordId);
}


