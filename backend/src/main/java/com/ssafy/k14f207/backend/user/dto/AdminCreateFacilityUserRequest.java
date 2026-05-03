package com.ssafy.k14f207.backend.user.dto;

import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AdminCreateFacilityUserRequest {

    @NotBlank
    @Email
    private String email;

    @NotBlank
    private String name;

    @NotBlank
    @Size(min = 8, max = 64)
    private String password;

    private String nickname;

    public User toEntity(String encodedPassword) {
        return User.builder()
                .email(this.email)
                .name(this.name)
                .nickname(this.nickname)
                .password(encodedPassword)
                .provider(AuthProvider.local)
                .userType(UserType.FACILITY)
                .build();
    }
}
