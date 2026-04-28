package com.ssafy.k14f207.backend.nursing.user.controller;


import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.nursing.user.dto.UserInfoRequest;
import com.ssafy.k14f207.backend.nursing.user.dto.UserInfoResponse;
import com.ssafy.k14f207.backend.nursing.user.service.UserInfoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/user")
public class UserController {

    private final UserInfoService userInfoService;

    // 내 정보 조회
    @GetMapping("/me")
    public ResponseEntity<UserInfoResponse> getCurrentUser(@CurrentUser UserPrincipal userPrincipal) {

        return ResponseEntity.ok(userInfoService.getCurrentUser(userPrincipal));
    }

    // 닉네임 수정
    @PatchMapping("/me")
    public ResponseEntity<UserInfoResponse> updateUserProfile(@CurrentUser UserPrincipal userPrincipal,
                                                              @RequestBody UserInfoRequest.updateUserProfile req) {

        return ResponseEntity.ok(userInfoService.updateUserProfile(userPrincipal, req));
    }

    // 탈퇴
    @DeleteMapping("/me")
    public ResponseEntity<String> withdraw(@CurrentUser UserPrincipal userPrincipal) {

        userInfoService.withdraw(userPrincipal);
        return ResponseEntity.ok("회원 탈퇴가 완료되었습니다.");
    }
}
