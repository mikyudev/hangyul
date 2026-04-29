package com.ssafy.k14f207.backend.auth.dto;

import lombok.Getter;

@Getter
public class AuthResponse {
    private final String accessToken;
    private final String tokenType = "Bearer";

    public AuthResponse(String accessToken) {
        this.accessToken = accessToken;
    }
}
