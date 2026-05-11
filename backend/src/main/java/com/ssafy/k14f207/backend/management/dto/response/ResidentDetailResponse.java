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
public class ResidentDetailResponse {

    private Long residentId;
    private String name;
    private LocalDate birthDate;
    private String room;
    private LocalDate admittedAt;
    private LocalDate dischargedAt;
    private List<ResidentGuardianSummaryResponse> guardians;
    private int guardianCount;

    public static ResidentDetailResponse from(
            Resident resident,
            List<ResidentGuardianSummaryResponse> guardians
    ) {
        return ResidentDetailResponse.builder()
                .residentId(resident.getId())
                .name(resident.getName())
                .birthDate(resident.getBirthDate())
                .room(resident.getRoom())
                .admittedAt(resident.getAdmittedAt())
                .dischargedAt(resident.getDischargedAt())
                .guardians(guardians)
                .guardianCount(guardians.size())
                .build();
    }
}
