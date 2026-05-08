package com.ssafy.k14f207.backend.management.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ResidentUpsertRequest {

    @NotBlank
    private String name;

    private LocalDate birthDate;

    private String room;

    @NotNull
    private LocalDate admittedAt;

    private LocalDate dischargedAt;
}

