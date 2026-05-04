package com.ssafy.k14f207.backend.management.dto.response;

import com.ssafy.k14f207.backend.management.entity.Guardian;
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
public class GuardianDetailResponse {

    private Long guardianId;
    private String name;
    private LocalDate birthDate;
    private String phone;
    private List<GuardianResidentSummaryResponse> residents;
    private int residentCount;

    public static GuardianDetailResponse from(
            Guardian guardian,
            List<GuardianResidentSummaryResponse> residents
    ) {
        return GuardianDetailResponse.builder()
                .guardianId(guardian.getId())
                .name(guardian.getName())
                .birthDate(guardian.getBirthDate())
                .phone(guardian.getPhone())
                .residents(residents)
                .residentCount(residents.size())
                .build();
    }
}
