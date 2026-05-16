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
public class ManagementCareDetailsSendHistoryResponse {

    private Long notificationId;
    private Long uploadId;
    private Long refinedRecordId;
    private Long residentId;
    private String residentName;
    private String guardianName;
    private String templateCode;
    private LocalDate targetDate;
    private String status;
    private OffsetDateTime sentAt;
    private OffsetDateTime createdAt;
    private String failReason;
}
