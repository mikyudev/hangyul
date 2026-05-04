package com.ssafy.k14f207.backend.management.dto.request;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class GuardianCreateRequest {

    @NotBlank
    private String name;

    private LocalDate birthDate;

    @NotBlank
    private String phone;

    private Long residentId;

    private String relationship;
}

