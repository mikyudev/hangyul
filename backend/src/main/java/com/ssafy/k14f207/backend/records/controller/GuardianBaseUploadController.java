package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianBaseUploadResponse;
import com.ssafy.k14f207.backend.records.service.GuardianBaseUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/records/uploads/guardians")
@RequiredArgsConstructor
public class GuardianBaseUploadController {

    private final GuardianBaseUploadService guardianBaseUploadService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<GuardianBaseUploadResponse> uploadGuardianBase(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestPart("file") MultipartFile file,
            @RequestParam(name = "approveDuplicate", defaultValue = "false") boolean approveDuplicate
    ) {
        GuardianBaseUploadResponse response = guardianBaseUploadService.uploadGuardianBase(
                userPrincipal,
                file,
                approveDuplicate
        );
        String message = response.isProcessed()
                ? "보호자 기본정보 업로드 처리가 완료되었습니다."
                : "중복 업로드가 감지되었습니다. 확인 후 다시 요청해 주세요.";
        return ApiResponse.success(message, response);
    }
}

