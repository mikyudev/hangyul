package com.ssafy.k14f207.backend.records.service;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Slf4j
@Service
public class CareRecordUploadSseService {

    private static final long SSE_TIMEOUT_MS = 30L * 60L * 1000L;
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX");

    private final Map<Long, Set<SseEmitter>> emittersByUploadId = new ConcurrentHashMap<>();
    private final Map<Long, ProgressState> progressByUploadId = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long uploadId) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emittersByUploadId.computeIfAbsent(uploadId, key -> new CopyOnWriteArraySet<>()).add(emitter);

        emitter.onCompletion(() -> removeEmitter(uploadId, emitter));
        emitter.onTimeout(() -> {
            removeEmitter(uploadId, emitter);
            emitter.complete();
        });
        emitter.onError(error -> removeEmitter(uploadId, emitter));

        send(uploadId, emitter, "CONNECTED", UploadSseEvent.of("CONNECTED", uploadId, null, null, null, null, null));
        return emitter;
    }

    public void initializeRefineProgress(Long uploadId, int expectedItemCount) {
        progressByUploadId.put(uploadId, new ProgressState(expectedItemCount));
        broadcast(uploadId, "REFINE_REQUEST_PUBLISHED",
                UploadSseEvent.of("REFINE_REQUEST_PUBLISHED", uploadId, 0, expectedItemCount, null, null, null));

        if (expectedItemCount == 0) {
            emitRefineCompleted(uploadId, 0, 0);
        }
    }

    public void emitUploadAccepted(Long uploadId, String fileName) {
        broadcast(uploadId, "UPLOAD_ACCEPTED",
                UploadSseEvent.of("UPLOAD_ACCEPTED", uploadId, null, null, null, null, fileName));
    }

    public void emitUploadFailed(Long uploadId, String reason) {
        broadcast(uploadId, "UPLOAD_FAILED",
                UploadSseEvent.of("UPLOAD_FAILED", uploadId, null, null, null, null, reason));
    }

    public void emitRefineItemProcessed(
            Long uploadId,
            Long rawRecordId,
            RefineResultStatus status,
            RefineResultPersistenceOutcome outcome
    ) {
        ProgressState state = progressByUploadId.computeIfAbsent(uploadId, key -> new ProgressState(0));
        state.markRawRecordProcessed(rawRecordId);
        int processedCount = state.processedCount();
        int expectedCount = state.expectedCount();

        broadcast(uploadId, "REFINE_ITEM_PROCESSED",
                UploadSseEvent.of(
                        "REFINE_ITEM_PROCESSED",
                        uploadId,
                        processedCount,
                        expectedCount,
                        rawRecordId,
                        status != null ? status.name() : null,
                        outcome != null ? outcome.name() : null
                ));

        if (expectedCount > 0 && processedCount >= expectedCount && state.markCompletedIfNeeded()) {
            emitRefineCompleted(uploadId, processedCount, expectedCount);
        }
    }

    private void emitRefineCompleted(Long uploadId, int processedCount, int expectedCount) {
        broadcast(uploadId, "REFINE_COMPLETED",
                UploadSseEvent.of("REFINE_COMPLETED", uploadId, processedCount, expectedCount, null, null, null));
        progressByUploadId.remove(uploadId);
    }

    private void broadcast(Long uploadId, String eventName, UploadSseEvent payload) {
        Set<SseEmitter> emitters = emittersByUploadId.get(uploadId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : emitters) {
            send(uploadId, emitter, eventName, payload);
        }
    }

    private void send(Long uploadId, SseEmitter emitter, String eventName, UploadSseEvent payload) {
        try {
            emitter.send(SseEmitter.event().name(eventName).data(payload));
        } catch (Exception e) {
            removeEmitter(uploadId, emitter);
            try {
                emitter.completeWithError(e);
            } catch (Exception ignored) {
                // no-op
            }
            log.debug("SSE emitter removed after send failure. uploadId={}, event={}", uploadId, eventName);
        }
    }

    private void removeEmitter(Long uploadId, SseEmitter emitter) {
        Set<SseEmitter> emitters = emittersByUploadId.get(uploadId);
        if (emitters == null) {
            return;
        }
        emitters.remove(emitter);
        if (emitters.isEmpty()) {
            emittersByUploadId.remove(uploadId);
        }
    }

    private record UploadSseEvent(
            String type,
            Long uploadId,
            Integer processedCount,
            Integer expectedCount,
            Long rawRecordId,
            String status,
            String detail,
            String timestamp
    ) {
        private static UploadSseEvent of(
                String type,
                Long uploadId,
                Integer processedCount,
                Integer expectedCount,
                Long rawRecordId,
                String status,
                String detail
        ) {
            return new UploadSseEvent(
                    type,
                    uploadId,
                    processedCount,
                    expectedCount,
                    rawRecordId,
                    status,
                    detail,
                    OffsetDateTime.now().format(DATE_TIME_FORMATTER)
            );
        }
    }

    private static final class ProgressState {
        private final int expectedCount;
        private final Set<Long> processedRawRecordIds = ConcurrentHashMap.newKeySet();
        private volatile boolean completed;

        private ProgressState(int expectedCount) {
            this.expectedCount = expectedCount;
        }

        private void markRawRecordProcessed(Long rawRecordId) {
            if (rawRecordId != null) {
                processedRawRecordIds.add(rawRecordId);
            }
        }

        private int processedCount() {
            return processedRawRecordIds.size();
        }

        private int expectedCount() {
            return expectedCount;
        }

        private synchronized boolean markCompletedIfNeeded() {
            if (completed) {
                return false;
            }
            completed = true;
            return true;
        }
    }
}

