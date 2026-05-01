package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryListResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/records/uploads/care-records")
@RequiredArgsConstructor
public class CareRecordUploadController {

    private final CareRecordUploadService careRecordUploadService;

    @GetMapping
    public ApiResponse<CareRecordUploadHistoryListResponse> listCareRecordUploadHistories(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        CareRecordUploadHistoryListResponse response = careRecordUploadService.listCareRecordUploadHistories(userPrincipal);
        return ApiResponse.success("Care record upload histories retrieved.", response);
    }

    @GetMapping("/{uploadId}")
    public ApiResponse<CareRecordUploadDetailResponse> getCareRecordUploadHistoryDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long uploadId
    ) {
        CareRecordUploadDetailResponse response = careRecordUploadService.getCareRecordUploadHistoryDetail(userPrincipal, uploadId);
        return ApiResponse.success("Care record upload history detail retrieved.", response);
    }

    @GetMapping(value = "/{uploadId}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribeCareRecordUploadEvents(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long uploadId
    ) {
        return careRecordUploadService.subscribeCareRecordUploadEvents(userPrincipal, uploadId);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CareRecordUploadResponse> uploadCareRecords(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestPart("file") MultipartFile file,
            @RequestParam(name = "approveDuplicate", defaultValue = "false") boolean approveDuplicate
    ) {
        CareRecordUploadResponse response = careRecordUploadService.uploadCareRecords(userPrincipal, file, approveDuplicate);
        String message = response.isProcessed()
                ? "건강기록 업로드 처리가 완료되었습니다."
                : "중복 업로드가 감지되었습니다. 승인 후 다시 요청해 주세요.";
        return ApiResponse.success(message, response);
    }
}
