package com.ssafy.k14f207.backend.notif.dto.response;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class NotifUploadItemListResponse {

    private Long uploadId;
    private List<NotifUploadItemResponse> items;
    private int totalCount;

    public static NotifUploadItemListResponse from(Long uploadId, List<NotifUploadItemResponse> items) {
        return NotifUploadItemListResponse.builder()
                .uploadId(uploadId)
                .items(items)
                .totalCount(items.size())
                .build();
    }
}

