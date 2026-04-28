package com.ssafy.k14f207.backend.global.common;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class ApiResponse {
    private boolean success;
    private String message;

    public ApiResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public boolean isSuccess() {
        return success;
    }
}
