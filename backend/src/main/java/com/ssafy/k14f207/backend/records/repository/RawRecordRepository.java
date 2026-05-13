package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.RawRecord;
import java.util.List;
import java.util.Collection;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RawRecordRepository extends JpaRepository<RawRecord, Long> {

    @Query("""
            select rr
            from RawRecord rr
            join fetch rr.uploadHistory
            where rr.id = :rawRecordId
            """)
    Optional<RawRecord> findWithUploadHistoryById(@Param("rawRecordId") Long rawRecordId);

    @Query("""
            select rr
            from RawRecord rr
            join fetch rr.uploadHistory
            where rr.id in :rawRecordIds
            """)
    List<RawRecord> findWithUploadHistoryByIdIn(@Param("rawRecordIds") Collection<Long> rawRecordIds);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from RawRecord rr
             where rr.resident.id in :residentIds
            """)
    int deleteByResident_IdIn(@Param("residentIds") Collection<Long> residentIds);
}
