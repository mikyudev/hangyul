package com.ssafy.k14f207.backend.user.dto;


import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@NoArgsConstructor
@AllArgsConstructor
@Builder @Getter
public class UserInfoResponse {
    private Long userId;
    private String email;
    private String name;
    private String nickname;
    private String profileImageUrl;
    private AuthProvider provider;
    private UserType userType;

    public static UserInfoResponse from(User user) {
        return UserInfoResponse.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .name(user.getName())
                .nickname(user.getNickname())
                .profileImageUrl(user.getProfileImageUrl())
                .provider(user.getProvider())
                .userType(user.getUserType())
                .build();
    }
}
