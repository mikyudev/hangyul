package com.ssafy.k14f207.backend.notif.dto.response;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifUploadListResponse {

    private List<NotifUploadSummaryResponse> uploads;
    private int totalCount;

    public static NotifUploadListResponse from(List<NotifUploadSummaryResponse> uploads) {
        return NotifUploadListResponse.builder()
                .uploads(uploads)
                .totalCount(uploads.size())
                .build();
    }
}

