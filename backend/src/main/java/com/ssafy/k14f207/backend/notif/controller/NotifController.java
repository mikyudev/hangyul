package com.ssafy.k14f207.backend.notif.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.notif.dto.request.NotifSendRequest;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.service.NotifSendOrchestrator;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notif")
@RequiredArgsConstructor
public class NotifController {

    private final NotifSendOrchestrator notifSendOrchestrator;

    @PreAuthorize("hasRole('FACILITY')")
    @PostMapping("/send")
    public ApiResponse<NotifSendResponse> send(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody NotifSendRequest request
    ) {
        NotifSendResponse response = notifSendOrchestrator.send(userPrincipal, request.getRefinedRecordIds());
        return ApiResponse.success("알림톡 발송 처리 완료", response);
    }
}
