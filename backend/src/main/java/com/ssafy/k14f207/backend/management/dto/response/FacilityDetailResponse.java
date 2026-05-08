package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.Facility;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FacilityDetailResponse {

    private Long facilityId;
    private String name;
    private String contactPhone;
    private String contactEmail;
    private OffsetDateTime contractStartedAt;
    private OffsetDateTime contractEndedAt;
    private LocalTime sendTime;

    public static FacilityDetailResponse from(Facility facility) {
        return FacilityDetailResponse.builder()
                .facilityId(facility.getId())
                .name(facility.getName())
                .contactPhone(facility.getContactPhone())
                .contactEmail(facility.getContactEmail())
                .contractStartedAt(facility.getContractStartedAt())
                .contractEndedAt(facility.getContractEndedAt())
                .sendTime(facility.getSendTime())
                .build();
    }
}

