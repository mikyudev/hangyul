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
    private final Map<Long, ReplayState> replayStateByUploadId = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long uploadId) {
        SseEmitter emitter = createEmitter();
        emittersByUploadId.computeIfAbsent(uploadId, key -> new CopyOnWriteArraySet<>()).add(emitter);

        emitter.onCompletion(() -> removeEmitter(uploadId, emitter));
        emitter.onTimeout(() -> {
            removeEmitter(uploadId, emitter);
            emitter.complete();
        });
        emitter.onError(error -> removeEmitter(uploadId, emitter));

        send(uploadId, emitter, "CONNECTED", UploadSseEvent.of("CONNECTED", uploadId, null, null, null, null, null));
        replayPreviousEvents(uploadId, emitter);
        return emitter;
    }

    protected SseEmitter createEmitter() {
        return new SseEmitter(SSE_TIMEOUT_MS);
    }

    public void initializeRefineProgress(Long uploadId, int expectedItemCount) {
        progressByUploadId.put(uploadId, new ProgressState(expectedItemCount));
        replayStateByUploadId
                .computeIfAbsent(uploadId, key -> new ReplayState())
                .recordRefineRequestPublished(expectedItemCount);
        broadcast(uploadId, "REFINE_REQUEST_PUBLISHED",
                UploadSseEvent.of("REFINE_REQUEST_PUBLISHED", uploadId, 0, expectedItemCount, null, null, null));

        if (expectedItemCount == 0) {
            emitRefineCompleted(uploadId, 0, 0);
        }
    }

    public void emitUploadAccepted(Long uploadId, String fileName) {
        replayStateByUploadId
                .computeIfAbsent(uploadId, key -> new ReplayState())
                .recordUploadAccepted(fileName);
        broadcast(uploadId, "UPLOAD_ACCEPTED",
                UploadSseEvent.of("UPLOAD_ACCEPTED", uploadId, null, null, null, null, fileName));
    }

    public void emitUploadFailed(Long uploadId, String reason) {
        replayStateByUploadId
                .computeIfAbsent(uploadId, key -> new ReplayState())
                .recordUploadFailed(reason);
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
        replayStateByUploadId
                .computeIfAbsent(uploadId, key -> new ReplayState())
                .recordRefineItemProcessed(
                        processedCount,
                        expectedCount,
                        rawRecordId,
                        status != null ? status.name() : null,
                        outcome != null ? outcome.name() : null
                );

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
        replayStateByUploadId
                .computeIfAbsent(uploadId, key -> new ReplayState())
                .recordRefineCompleted(processedCount, expectedCount);
        broadcast(uploadId, "REFINE_COMPLETED",
                UploadSseEvent.of("REFINE_COMPLETED", uploadId, processedCount, expectedCount, null, null, null));
        progressByUploadId.remove(uploadId);
        completeEmitters(uploadId);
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

    protected void send(Long uploadId, SseEmitter emitter, String eventName, Object payload) {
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

    private void replayPreviousEvents(Long uploadId, SseEmitter emitter) {
        ReplayState replayState = replayStateByUploadId.get(uploadId);
        if (replayState == null) {
            return;
        }

        ReplaySnapshot snapshot = replayState.snapshot();

        if (snapshot.uploadAcceptedDetail() != null) {
            send(uploadId, emitter, "UPLOAD_ACCEPTED",
                    UploadSseEvent.of("UPLOAD_ACCEPTED", uploadId, null, null, null, null, snapshot.uploadAcceptedDetail()));
        }
        if (snapshot.uploadFailedDetail() != null) {
            send(uploadId, emitter, "UPLOAD_FAILED",
                    UploadSseEvent.of("UPLOAD_FAILED", uploadId, null, null, null, null, snapshot.uploadFailedDetail()));
        }
        if (snapshot.expectedCount() != null) {
            send(uploadId, emitter, "REFINE_REQUEST_PUBLISHED",
                    UploadSseEvent.of(
                            "REFINE_REQUEST_PUBLISHED",
                            uploadId,
                            snapshot.processedCount() != null ? snapshot.processedCount() : 0,
                            snapshot.expectedCount(),
                            null,
                            null,
                            null
                    ));
        }
        if (snapshot.processedCount() != null && snapshot.processedCount() > 0) {
            send(uploadId, emitter, "REFINE_ITEM_PROCESSED",
                    UploadSseEvent.of(
                            "REFINE_ITEM_PROCESSED",
                            uploadId,
                            snapshot.processedCount(),
                            snapshot.expectedCount(),
                            snapshot.lastRawRecordId(),
                            snapshot.lastStatus(),
                            snapshot.lastDetail()
                    ));
        }
        if (snapshot.completedProcessedCount() != null && snapshot.completedExpectedCount() != null) {
            send(uploadId, emitter, "REFINE_COMPLETED",
                    UploadSseEvent.of(
                            "REFINE_COMPLETED",
                            uploadId,
                            snapshot.completedProcessedCount(),
                            snapshot.completedExpectedCount(),
                            null,
                            null,
                            null
                    ));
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

    private void completeEmitters(Long uploadId) {
        Set<SseEmitter> emitters = emittersByUploadId.remove(uploadId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : emitters) {
            try {
                emitter.complete();
            } catch (Exception e) {
                log.debug("SSE emitter completion ignored. uploadId={}", uploadId, e);
            }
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

    private static final class ReplayState {
        private String uploadAcceptedDetail;
        private String uploadFailedDetail;
        private Integer expectedCount;
        private Integer processedCount;
        private Long lastRawRecordId;
        private String lastStatus;
        private String lastDetail;
        private Integer completedProcessedCount;
        private Integer completedExpectedCount;

        private synchronized void recordUploadAccepted(String detail) {
            this.uploadAcceptedDetail = detail;
        }

        private synchronized void recordUploadFailed(String detail) {
            this.uploadFailedDetail = detail;
        }

        private synchronized void recordRefineRequestPublished(int expectedCount) {
            this.expectedCount = expectedCount;
            if (this.processedCount == null) {
                this.processedCount = 0;
            }
        }

        private synchronized void recordRefineItemProcessed(
                int processedCount,
                int expectedCount,
                Long lastRawRecordId,
                String lastStatus,
                String lastDetail
        ) {
            this.processedCount = processedCount;
            this.expectedCount = expectedCount;
            this.lastRawRecordId = lastRawRecordId;
            this.lastStatus = lastStatus;
            this.lastDetail = lastDetail;
        }

        private synchronized void recordRefineCompleted(int processedCount, int expectedCount) {
            this.completedProcessedCount = processedCount;
            this.completedExpectedCount = expectedCount;
            this.processedCount = processedCount;
            this.expectedCount = expectedCount;
        }

        private synchronized ReplaySnapshot snapshot() {
            return new ReplaySnapshot(
                    uploadAcceptedDetail,
                    uploadFailedDetail,
                    expectedCount,
                    processedCount,
                    lastRawRecordId,
                    lastStatus,
                    lastDetail,
                    completedProcessedCount,
                    completedExpectedCount
            );
        }
    }

    private record ReplaySnapshot(
            String uploadAcceptedDetail,
            String uploadFailedDetail,
            Integer expectedCount,
            Integer processedCount,
            Long lastRawRecordId,
            String lastStatus,
            String lastDetail,
            Integer completedProcessedCount,
            Integer completedExpectedCount
    ) {
    }
}
