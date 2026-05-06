package com.ssafy.k14f207.backend.management.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class FacilityUpsertRequest {

    @NotBlank
    private String name;

    private String contactPhone;

    private String contactEmail;

    @NotNull
    private OffsetDateTime contractStartedAt;

    private OffsetDateTime contractEndedAt;

    private LocalTime sendTime;
}

