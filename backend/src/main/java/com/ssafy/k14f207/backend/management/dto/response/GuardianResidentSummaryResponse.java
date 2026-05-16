package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.records.domain.Resident;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GuardianResidentSummaryResponse {

    private Long residentId;
    private String residentName;
    private String room;
    private LocalDate birthDate;
    private LocalDate admittedAt;
    private String relationship;
    private String consentStatus;
    private String interestTag;

    public static GuardianResidentSummaryResponse from(Resident resident, ResidentGuardian residentGuardian) {
        return GuardianResidentSummaryResponse.builder()
                .residentId(resident.getId())
                .residentName(resident.getName())
                .room(resident.getRoom())
                .birthDate(resident.getBirthDate())
                .admittedAt(resident.getAdmittedAt())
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
