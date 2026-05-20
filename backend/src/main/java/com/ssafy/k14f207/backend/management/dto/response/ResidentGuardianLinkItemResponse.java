package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianLinkProjection;
import com.ssafy.k14f207.backend.records.domain.Resident;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ResidentGuardianLinkItemResponse {

    private Long residentId;
    private String residentName;
    private String room;
    private Long guardianId;
    private String guardianName;
    private String relationship;
    private String consentStatus;

    public static ResidentGuardianLinkItemResponse from(
            Resident resident,
            Guardian guardian,
            ResidentGuardian residentGuardian
    ) {
        return ResidentGuardianLinkItemResponse.builder()
                .residentId(resident.getId())
                .residentName(resident.getName())
                .room(resident.getRoom())
                .guardianId(guardian.getId())
                .guardianName(guardian.getName())
                .relationship(residentGuardian.getRelationship())
                .consentStatus(
                        residentGuardian.getConsentStatus() == null
                                ? null
                                : residentGuardian.getConsentStatus().name()
                )
                .build();
    }

    public static ResidentGuardianLinkItemResponse from(ResidentGuardianLinkProjection projection) {
        return ResidentGuardianLinkItemResponse.builder()
                .residentId(projection.getResidentId())
                .residentName(projection.getResidentName())
                .room(projection.getRoom())
                .guardianId(projection.getGuardianId())
                .guardianName(projection.getGuardianName())
                .relationship(projection.getRelationship())
                .consentStatus(projection.getConsentStatus())
                .build();
    }
}
