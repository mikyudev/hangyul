package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ResidentManagementSummaryGuardianResponse {

    private Long guardianId;
    private String name;
    private LocalDate birthDate;
    private String phone;
    private Long residentId;
    private String residentName;
    private String residentRoom;
    private String relationship;
    private String consentStatus;

    public static ResidentManagementSummaryGuardianResponse unmatchedFrom(Guardian guardian) {
        return ResidentManagementSummaryGuardianResponse.builder()
                .guardianId(guardian.getId())
                .name(guardian.getName())
                .birthDate(guardian.getBirthDate())
                .phone(guardian.getPhone())
                .residentId(null)
                .residentName(null)
                .residentRoom(null)
                .relationship(null)
                .consentStatus("MATCHING_FAILED")
                .build();
    }
}
