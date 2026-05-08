package com.ssafy.k14f207.backend.records.service;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordUploadSseServiceTest {

    @Test
    @DisplayName("late subscriber replays initial upload lifecycle events")
    void lateSubscriber_replaysInitialEvents() {
        CapturingSseService service = new CapturingSseService();
        Long uploadId = 101L;

        service.emitUploadAccepted(uploadId, "health-test.xls");
        service.initializeRefineProgress(uploadId, 4);

        service.subscribe(uploadId);

        assertThat(service.eventNames()).containsExactly(
                "CONNECTED",
                "UPLOAD_ACCEPTED",
                "REFINE_REQUEST_PUBLISHED"
        );
    }

    @Test
    @DisplayName("late subscriber replays completed progress state")
    void lateSubscriber_replaysCompletedProgress() {
        CapturingSseService service = new CapturingSseService();
        Long uploadId = 102L;

        service.emitUploadAccepted(uploadId, "health-test.xls");
        service.initializeRefineProgress(uploadId, 2);
        service.emitRefineItemProcessed(uploadId, 1001L, RefineResultStatus.SUCCEEDED, RefineResultPersistenceOutcome.APPLIED);
        service.emitRefineItemProcessed(uploadId, 1002L, RefineResultStatus.SUCCEEDED, RefineResultPersistenceOutcome.APPLIED);

        service.subscribe(uploadId);

        assertThat(service.eventNames()).containsExactly(
                "CONNECTED",
                "UPLOAD_ACCEPTED",
                "REFINE_REQUEST_PUBLISHED",
                "REFINE_ITEM_PROCESSED",
                "REFINE_COMPLETED"
        );
    }

    @Test
    @DisplayName("active subscriber is completed after refine completion event")
    void activeSubscriber_completesAfterRefineCompleted() {
        CompletingSseService service = new CompletingSseService();
        Long uploadId = 103L;

        service.subscribe(uploadId);
        service.initializeRefineProgress(uploadId, 2);
        service.emitRefineItemProcessed(uploadId, 1001L, RefineResultStatus.SUCCEEDED, RefineResultPersistenceOutcome.APPLIED);
        service.emitRefineItemProcessed(uploadId, 1002L, RefineResultStatus.SUCCEEDED, RefineResultPersistenceOutcome.APPLIED);

        assertThat(service.emitter().isCompleted()).isTrue();
    }

    private static final class CapturingSseService extends CareRecordUploadSseService {

        private final List<String> eventNames = new ArrayList<>();

        @Override
        protected SseEmitter createEmitter() {
            return new SseEmitter(60_000L);
        }

        @Override
        protected void send(Long uploadId, SseEmitter emitter, String eventName, Object payload) {
            eventNames.add(eventName);
        }

        private List<String> eventNames() {
            return eventNames;
        }
    }

    private static final class CompletingSseService extends CareRecordUploadSseService {

        private RecordingSseEmitter emitter;

        @Override
        protected SseEmitter createEmitter() {
            emitter = new RecordingSseEmitter();
            return emitter;
        }

        @Override
        protected void send(Long uploadId, SseEmitter emitter, String eventName, Object payload) {
            // Unit test only needs lifecycle state; no servlet async handler is attached here.
        }

        private RecordingSseEmitter emitter() {
            return emitter;
        }
    }

    private static final class RecordingSseEmitter extends SseEmitter {

        private boolean completed;

        private RecordingSseEmitter() {
            super(60_000L);
        }

        @Override
        public void complete() {
            completed = true;
        }

        private boolean isCompleted() {
            return completed;
        }
    }
}
