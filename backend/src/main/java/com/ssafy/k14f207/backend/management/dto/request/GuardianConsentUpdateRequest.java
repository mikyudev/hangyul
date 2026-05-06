package com.ssafy.k14f207.backend.management.dto.request;

import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class GuardianConsentUpdateRequest {

    @NotNull
    private ConsentStatus consentStatus;
}
