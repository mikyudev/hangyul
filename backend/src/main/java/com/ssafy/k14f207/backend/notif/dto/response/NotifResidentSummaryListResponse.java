package com.ssafy.k14f207.backend.notif.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class NotifResidentSummaryListResponse {

    private List<NotifResidentSummaryItemResponse> items;
    private int totalCount;

    public static NotifResidentSummaryListResponse from(List<NotifResidentSummaryItemResponse> items) {
        return NotifResidentSummaryListResponse.builder()
                .items(items)
                .totalCount(items.size())
                .build();
    }
}
