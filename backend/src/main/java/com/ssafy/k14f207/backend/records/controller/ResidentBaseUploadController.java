package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.UploadDuplicateDecisionRequest;
import com.ssafy.k14f207.backend.records.dto.response.ResidentBaseUploadResponse;
import com.ssafy.k14f207.backend.records.service.ResidentBaseUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/records/uploads/residents")
@RequiredArgsConstructor
public class ResidentBaseUploadController {

    private final ResidentBaseUploadService residentBaseUploadService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ResidentBaseUploadResponse> uploadResidentBase(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestPart("file") MultipartFile file
    ) {
        ResidentBaseUploadResponse response = residentBaseUploadService.uploadResidentBase(userPrincipal, file);
        String message;
        if (response.isProcessed()) {
            message = "어르신 기본정보 업로드 처리가 완료되었습니다.";
        } else if (response.isRequiresDecision()) {
            message = "중복 업로드가 감지되었습니다. 수락 또는 거절을 선택해 주세요.";
        } else {
            message = "업로드 처리가 중단되었습니다.";
        }
        return ApiResponse.success(message, response);
    }

    @PostMapping("/{pendingUploadId}/decision")
    public ApiResponse<ResidentBaseUploadResponse> decideResidentBaseDuplicate(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long pendingUploadId,
            @RequestBody UploadDuplicateDecisionRequest request
    ) {
        ResidentBaseUploadResponse response = residentBaseUploadService.decideResidentBaseDuplicate(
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
