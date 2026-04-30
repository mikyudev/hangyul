package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.RawRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RawRecordRepository extends JpaRepository<RawRecord, Long> {
}

