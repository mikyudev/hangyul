package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ListResponse {
    private List<SummaryResponse> drafts;
    private int totalCount;

    public static ListResponse from(List<SummaryResponse> summaries) {
        return ListResponse.builder()
                .drafts(summaries)
                .totalCount(summaries.size())
                .build();
    }
}



