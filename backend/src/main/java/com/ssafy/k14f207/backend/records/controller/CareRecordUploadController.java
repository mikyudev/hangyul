package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.UploadDuplicateDecisionRequest;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryListResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
    public ResponseEntity<SseEmitter> subscribeCareRecordUploadEvents(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long uploadId
    ) {
        try {
            SseEmitter emitter = careRecordUploadService.subscribeCareRecordUploadEvents(userPrincipal, uploadId);
            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_EVENT_STREAM)
                    .body(emitter);
        } catch (BusinessException e) {
            if (e.getErrorCode() == ErrorCode.DRAFT_NOT_FOUND) {
                // For SSE requests, return bare 404 to avoid content negotiation errors.
                return ResponseEntity.notFound().build();
            }
            throw e;
        }
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CareRecordUploadResponse> uploadCareRecords(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestPart("file") MultipartFile file
    ) {
        CareRecordUploadResponse response = careRecordUploadService.uploadCareRecords(userPrincipal, file);
        String message;
        if (response.isProcessed()) {
            message = "건강기록 업로드 처리가 완료되었습니다.";
        } else if (response.isRequiresDecision()) {
            message = "중복 업로드가 감지되었습니다. 수락 또는 거절을 선택해 주세요.";
        } else {
            message = "업로드 처리가 중단되었습니다.";
        }
        return ApiResponse.success(message, response);
    }

    @PostMapping("/{pendingUploadId}/decision")
    public ApiResponse<CareRecordUploadResponse> decideCareRecordDuplicate(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long pendingUploadId,
            @RequestBody UploadDuplicateDecisionRequest request
    ) {
        CareRecordUploadResponse response = careRecordUploadService.decideCareRecordDuplicate(
                userPrincipal,
                pendingUploadId,
                request.getDecision()
        );
        String message = response.isProcessed()
                ? "중복 업로드 수락으로 처리가 완료되었습니다."
                : "중복 업로드를 거절하여 처리를 종료했습니다.";
        return ApiResponse.success(message, response);
    }
}
