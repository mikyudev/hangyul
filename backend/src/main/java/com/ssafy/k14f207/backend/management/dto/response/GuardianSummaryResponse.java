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
public class GuardianSummaryResponse {

    private Long guardianId;
    private String name;
    private LocalDate birthDate;
    private String phone;
    private int residentCount;

    public static GuardianSummaryResponse from(Guardian guardian, int residentCount) {
        return GuardianSummaryResponse.builder()
                .guardianId(guardian.getId())
                .name(guardian.getName())
                .birthDate(guardian.getBirthDate())
                .phone(guardian.getPhone())
                .residentCount(residentCount)
                .build();
    }
}
