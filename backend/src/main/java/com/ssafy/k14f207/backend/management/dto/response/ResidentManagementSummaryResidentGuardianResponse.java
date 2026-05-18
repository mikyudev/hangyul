package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ResidentManagementSummaryResidentGuardianResponse {

    private Long guardianId;
    private String name;
    private LocalDate birthDate;
    private String phone;
    private String relationship;
    private String consentStatus;

    public static ResidentManagementSummaryResidentGuardianResponse from(Guardian guardian, ResidentGuardian link) {
        return ResidentManagementSummaryResidentGuardianResponse.builder()
                .guardianId(guardian.getId())
                .name(guardian.getName())
                .birthDate(guardian.getBirthDate())
                .phone(guardian.getPhone())
                .relationship(link.getRelationship())
                .consentStatus(link.getConsentStatus() == null ? null : link.getConsentStatus().name())
                .build();
    }
}
