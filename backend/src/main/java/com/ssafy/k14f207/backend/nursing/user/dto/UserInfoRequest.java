package com.ssafy.k14f207.backend.nursing.user.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;

public class UserInfoRequest {

    @Getter
    @NoArgsConstructor
    public static class updateUserProfile{
        private String nickname;
    }
}
