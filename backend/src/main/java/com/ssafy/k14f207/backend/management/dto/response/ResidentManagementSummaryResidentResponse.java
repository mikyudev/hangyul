package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.records.domain.Resident;
import java.time.LocalDate;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ResidentManagementSummaryResidentResponse {

    private Long residentId;
    private String name;
    private LocalDate birthDate;
    private String room;
    private LocalDate admittedAt;
    private LocalDate dischargedAt;
    private int guardianCount;
    private List<ResidentManagementSummaryResidentGuardianResponse> guardians;

    public static ResidentManagementSummaryResidentResponse from(
            Resident resident,
            List<ResidentManagementSummaryResidentGuardianResponse> guardians
    ) {
        return ResidentManagementSummaryResidentResponse.builder()
                .residentId(resident.getId())
                .name(resident.getName())
                .birthDate(resident.getBirthDate())
                .room(resident.getRoom())
                .admittedAt(resident.getAdmittedAt())
                .dischargedAt(resident.getDischargedAt())
                .guardianCount(guardians.size())
                .guardians(guardians)
                .build();
    }
}
