package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CareRecordUploadHistoryItemResponse {

    private Long uploadId;
    private String fileName;
    private String status;
    private String targetPeriod;
    private Integer residentCount;
    private String errorMessage;
    private String uploadedAt;
    private String completedAt;
}
