package com.ssafy.k14f207.backend.management.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ManagementCareDetailsRecordResponse {

    private Long detailId;
    private LocalDate recordDate;
    private OffsetDateTime updatedAt;
    private String status;
}
