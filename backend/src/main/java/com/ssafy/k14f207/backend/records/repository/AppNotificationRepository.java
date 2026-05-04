package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.AppNotification;
import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    void deleteByRefinedRecord_IdIn(Collection<Long> refinedRecordIds);
}

