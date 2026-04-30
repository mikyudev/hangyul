package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class KafkaRefineResultConsumer {

    private final ObjectMapper objectMapper;
    private final RawRecordRepository rawRecordRepository;
    private final RefineResultPersistenceService refineResultPersistenceService;
    private final CareRecordUploadSseService careRecordUploadSseService;

    @KafkaListener(
            id = "refine-result-consumer",
            topics = "${app.kafka.result-topic:refine-result}",
            groupId = "${app.kafka.consumer-group:backend-refine-result}"
    )
    @Transactional
    public void consume(String payload) {
        Optional<RefineResultEnvelope> parsed = parseEnvelope(payload);
        if (parsed.isEmpty()) {
            return;
        }
        RefineResultEnvelope envelope = parsed.get();
        if (envelope.upload_id() == null) {
            log.warn("Skip refine-result. upload_id is required. request_id={}", envelope.request_id());
            return;
        }
        if (envelope.items() == null || envelope.items().isEmpty()) {
            log.warn("Skip refine-result. items is empty. request_id={}, upload_id={}", envelope.request_id(), envelope.upload_id());
            return;
        }

        for (RefineResultItem item : envelope.items()) {
            if (item == null || item.raw_record_id() == null) {
                log.warn("Skip refine-result item. raw_record_id is required. request_id={}, upload_id={}",
                        envelope.request_id(),
                        envelope.upload_id()
                );
                continue;
            }

            Optional<ResolvedTarget> resolvedTarget = resolveTarget(item.raw_record_id(), envelope.upload_id());
            if (resolvedTarget.isEmpty()) {
                continue;
            }

            ResolvedTarget target = resolvedTarget.get();
            log.info(
                    "Refine-result target identified. request_id={}, upload_id={}, raw_record_id={}, facility_id={}, status={}",
                    envelope.request_id(),
                    target.uploadId(),
                    target.rawRecordId(),
                    target.facilityId(),
                    item.status()
            );

            RefineResultPersistenceOutcome outcome = refineResultPersistenceService.persist(
                    target.rawRecordId(),
                    target.rawDataJson(),
                    item
            );
            careRecordUploadSseService.emitRefineItemProcessed(
                    target.uploadId(),
                    target.rawRecordId(),
                    item.status(),
                    outcome
            );
            log.info(
                    "Refine-result persistence handled. request_id={}, upload_id={}, raw_record_id={}, outcome={}",
                    envelope.request_id(),
                    target.uploadId(),
                    target.rawRecordId(),
                    outcome
            );
        }
    }

    private Optional<ResolvedTarget> resolveTarget(Long rawRecordId, Long uploadId) {
        RawRecord rawRecord = rawRecordRepository.findWithUploadHistoryById(rawRecordId).orElse(null);
        if (rawRecord == null) {
            log.warn("Skip refine-result item. raw_record not found. raw_record_id={}, upload_id={}", rawRecordId, uploadId);
            return Optional.empty();
        }

        Long expectedUploadId = rawRecord.getUploadHistory().getId();
        if (!uploadId.equals(expectedUploadId)) {
            log.warn(
                    "Skip refine-result item. upload_id mismatch. raw_record_id={}, expected_upload_id={}, actual_upload_id={}",
                    rawRecordId,
                    expectedUploadId,
                    uploadId
            );
            return Optional.empty();
        }

        return Optional.of(new ResolvedTarget(
                rawRecord.getId(),
                rawRecord.getFacilityId(),
                expectedUploadId,
                rawRecord.getRawData()
        ));
    }

    private Optional<RefineResultEnvelope> parseEnvelope(String payload) {
        try {
            return Optional.of(objectMapper.readValue(payload, RefineResultEnvelope.class));
        } catch (Exception e) {
            log.warn("Skip refine-result. invalid payload={}", payload);
            return Optional.empty();
        }
    }

    private record ResolvedTarget(
            Long rawRecordId,
            Long facilityId,
            Long uploadId,
            String rawDataJson
    ) {
    }
}
