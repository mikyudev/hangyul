package com.ssafy.k14f207.backend.notif.dto.response;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifSendResponse {

    private final int dispatched;
    private final int scheduled;
    private final int skipped;
    private final int failed;
    private final String scheduledAt;
    private final List<RecordResult> perRecord;

    @Getter
    @Builder
    public static class RecordResult {
        private final Long refinedRecordId;
        private final Long residentId;
        private final int dispatched;
        private final int scheduled;
        private final int skipped;
        private final int failed;
    }
}
