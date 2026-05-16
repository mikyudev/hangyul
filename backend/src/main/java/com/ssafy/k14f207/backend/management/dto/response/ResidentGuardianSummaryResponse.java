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
public class ResidentGuardianSummaryResponse {

    private Long guardianId;
    private String name;
    private LocalDate birthDate;
    private String phone;
    private String relationship;
    private String consentStatus;
    private String interestTag;

    public static ResidentGuardianSummaryResponse from(Guardian guardian, ResidentGuardian residentGuardian) {
        return ResidentGuardianSummaryResponse.builder()
                .guardianId(guardian.getId())
                .name(guardian.getName())
                .birthDate(guardian.getBirthDate())
                .phone(guardian.getPhone())
                .relationship(residentGuardian.getRelationship())
                .consentStatus(
                        residentGuardian.getConsentStatus() == null
                                ? null
                                : residentGuardian.getConsentStatus().name()
                )
                .interestTag(
                        residentGuardian.getInterestTag() == null
                                ? null
                                : residentGuardian.getInterestTag().name()
                )
                .build();
    }
}
