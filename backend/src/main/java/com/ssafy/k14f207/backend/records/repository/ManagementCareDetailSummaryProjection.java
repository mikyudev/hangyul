package com.ssafy.k14f207.backend.records.repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class ManagementCareDetailSummaryProjection {

    private Long detailId;
    private Long residentId;
    private String residentName;
    private String residentRoom;
    private LocalDate recordDate;
    private OffsetDateTime updatedAt;
}
