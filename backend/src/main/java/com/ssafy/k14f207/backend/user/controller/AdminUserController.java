package com.ssafy.k14f207.backend.user.controller;

import com.ssafy.k14f207.backend.user.dto.AdminCreateFacilityUserRequest;
import com.ssafy.k14f207.backend.user.dto.AdminCreateFacilityUserResponse;
import com.ssafy.k14f207.backend.user.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    // 개발자가 시설에 전달할 시설 직원 계정(아이디/비밀번호)을 발급한다.
    // X-Admin-Api-Key 헤더로 보호한다 (JWT 인증 대상이 아님).
    @PostMapping("/facility")
    public ResponseEntity<AdminCreateFacilityUserResponse> createFacility(
            @RequestHeader("X-Admin-Api-Key") String apiKey,
            @Valid @RequestBody AdminCreateFacilityUserRequest request) {
        adminUserService.verifyAdminApiKey(apiKey);
        AdminCreateFacilityUserResponse response = adminUserService.createFacilityUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
