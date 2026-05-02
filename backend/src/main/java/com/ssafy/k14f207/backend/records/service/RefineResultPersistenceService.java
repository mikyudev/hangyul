package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.repository.Repository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RefineResultPersistenceService {

    private final Repository refinedRecordRepository;
    private final CareRecordSpecialNotesMergeService mergeService;

    @Transactional
    public RefineResultPersistenceOutcome persist(Long rawRecordId, String rawDataJson, RefineResultItem item) {
        RefinedRecord refinedRecord = refinedRecordRepository.findByRawRecordId(rawRecordId).orElse(null);
        if (refinedRecord == null) {
            return RefineResultPersistenceOutcome.SKIPPED_NOT_FOUND;
        }

        String mergedJson = resolveMergedJson(rawDataJson, item);
        boolean applied = refinedRecord.applyRefineResult(mergedJson);
        if (!applied) {
            return RefineResultPersistenceOutcome.SKIPPED_IDEMPOTENT;
        }

        refinedRecordRepository.save(refinedRecord);
        return RefineResultPersistenceOutcome.APPLIED;
    }

    private String resolveMergedJson(String rawDataJson, RefineResultItem item) {
        if (item != null && item.status() == RefineResultStatus.SUCCEEDED) {
            return mergeService.mergeSpecialNotes(rawDataJson, item.special_notes());
        }
        return rawDataJson;
    }
}

