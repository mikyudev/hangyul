package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.UploadDuplicateDecisionRequest;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramUploadResponse;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramUploadService;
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
@RequestMapping("/api/records/uploads/monthly-programs")
@RequiredArgsConstructor
public class MonthlyProgramUploadController {

    private final MonthlyProgramUploadService monthlyProgramUploadService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<MonthlyProgramUploadResponse> uploadMonthlyProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestPart("file") MultipartFile file
    ) {
        MonthlyProgramUploadResponse response = monthlyProgramUploadService.uploadMonthlyProgram(userPrincipal, file);
        String message;
        if (response.isProcessed()) {
            message = "월간 프로그램 일정 업로드 처리가 완료되었습니다.";
        } else if (response.isRequiresDecision()) {
            message = "중복 업로드가 감지되었습니다. 수락 또는 거절을 선택해 주세요.";
        } else {
            message = "업로드 처리가 중단되었습니다.";
        }
        return ApiResponse.success(message, response);
    }

    @PostMapping("/{pendingUploadId}/decision")
    public ApiResponse<MonthlyProgramUploadResponse> decideMonthlyProgramDuplicate(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long pendingUploadId,
            @RequestBody UploadDuplicateDecisionRequest request
    ) {
        MonthlyProgramUploadResponse response = monthlyProgramUploadService.decideMonthlyProgramDuplicate(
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

