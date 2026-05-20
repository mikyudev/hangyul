package com.ssafy.k14f207.backend.notif.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.notif.dto.request.NotifSendRequest;
import com.ssafy.k14f207.backend.notif.dto.response.NotifItemDetailResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadListResponse;
import com.ssafy.k14f207.backend.notif.service.NotifHistoryQueryService;
import com.ssafy.k14f207.backend.notif.service.NotifSendOrchestrator;
import jakarta.validation.Valid;
import java.time.LocalDate;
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
        NotifSendResponse response = notifSendOrchestrator.send(userPrincipal, request);
        return ApiResponse.success("Notification send request accepted.", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/uploads")
    public ApiResponse<NotifUploadListResponse> listUploads(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(name = "startDate", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,
            @RequestParam(name = "endDate", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate
    ) {
        NotifUploadListResponse response = notifHistoryQueryService.listUploads(userPrincipal, startDate, endDate);
        return ApiResponse.success("Notification uploads fetched successfully.", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/residents/summary")
    public ApiResponse<NotifResidentSummaryListResponse> listResidentSummaries(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(name = "startDate", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,
            @RequestParam(name = "endDate", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate
    ) {
        NotifResidentSummaryListResponse response = notifHistoryQueryService.listResidentSummaries(
                userPrincipal,
                startDate,
                endDate
        );
        return ApiResponse.success("Resident send summaries fetched successfully.", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/uploads/{uploadId}/items")
    public ApiResponse<NotifUploadItemListResponse> listUploadItems(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable("uploadId") Long uploadId
    ) {
        NotifUploadItemListResponse response = notifHistoryQueryService.listUploadItems(userPrincipal, uploadId);
        return ApiResponse.success("Notification upload items fetched successfully.", response);
    }

    @PreAuthorize("hasRole('FACILITY')")
    @GetMapping("/items/{notificationId}")
    public ApiResponse<NotifItemDetailResponse> getItemDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable("notificationId") Long notificationId
    ) {
        NotifItemDetailResponse response = notifHistoryQueryService.getItemDetail(userPrincipal, notificationId);
        return ApiResponse.success("Notification item detail fetched successfully.", response);
    }
}
