package com.ssafy.k14f207.backend.user.dto;

import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AdminCreateFacilityUserResponse {

    private Long userId;
    private String email;
    private String name;
    private String nickname;
    private UserType userType;
    private Long facilityId;

    public static AdminCreateFacilityUserResponse from(User user, Facility facility) {
        return AdminCreateFacilityUserResponse.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .name(user.getName())
                .nickname(user.getNickname())
                .userType(user.getUserType())
                .facilityId(facility.getId())
                .build();
    }
}
