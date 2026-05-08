package com.ssafy.k14f207.backend.notif.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.notif.dto.request.NotifSendRequest;
import com.ssafy.k14f207.backend.notif.dto.response.NotifItemDetailResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadListResponse;
import com.ssafy.k14f207.backend.notif.service.NotifHistoryQueryService;
import com.ssafy.k14f207.backend.notif.service.NotifSendOrchestrator;
import java.time.LocalDate;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notif")
@RequiredArgsConstructor
public class NotifController {

    private final NotifSendOrchestrator notifSendOrchestrator;
    private final NotifHistoryQueryService notifHistoryQueryService;

    @PreAuthorize("hasRole('FACILITY')")
    @PostMapping("/send")
    public ApiResponse<NotifSendResponse> send(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody NotifSendRequest request
    ) {
        NotifSendResponse response = notifSendOrchestrator.send(userPrincipal, request.getRefinedRecordIds());
        return ApiResponse.success("알림톡 발송 처리 완료", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/uploads")
    public ApiResponse<NotifUploadListResponse> listUploads(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        NotifUploadListResponse response = notifHistoryQueryService.listUploads(userPrincipal, startDate, endDate);
        return ApiResponse.success("발송 업로드 리스트 조회 성공", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/uploads/{uploadId}/items")
    public ApiResponse<NotifUploadItemListResponse> listUploadItems(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long uploadId
    ) {
        NotifUploadItemListResponse response = notifHistoryQueryService.listUploadItems(userPrincipal, uploadId);
        return ApiResponse.success("업로드별 발송 건 리스트 조회 성공", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/items/{notificationId}")
    public ApiResponse<NotifItemDetailResponse> getItemDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long notificationId
    ) {
        NotifItemDetailResponse response = notifHistoryQueryService.getItemDetail(userPrincipal, notificationId);
        return ApiResponse.success("발송 건 상세 조회 성공", response);
    }
}
