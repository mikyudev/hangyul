package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.ApproveRequest;
import com.ssafy.k14f207.backend.records.dto.request.EditTextRequest;
import com.ssafy.k14f207.backend.records.dto.request.UploadDuplicateDecisionRequest;
import com.ssafy.k14f207.backend.records.dto.response.ApproveResponse;
import com.ssafy.k14f207.backend.records.dto.response.DetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.EditResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.PreviewResponse;
import com.ssafy.k14f207.backend.records.service.Service;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/records/drafts")
@RequiredArgsConstructor
public class Controller {

    private final Service service;

    @GetMapping
    public ApiResponse<ListResponse> listDrafts(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) Long uploadId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate targetDate
    ) {
        ListResponse response = service.listDrafts(userPrincipal, uploadId, targetDate);
        return ApiResponse.success("초안 리스트 조회 성공", response);
    }

    @GetMapping("/{draftId}")
    public ApiResponse<DetailResponse> getDraftDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long draftId
    ) {
        DetailResponse response = service.getDraftDetail(userPrincipal, draftId);
        return ApiResponse.success("초안 상세 조회 성공", response);
    }

    @GetMapping("/{draftId}/preview")
    public ApiResponse<PreviewResponse> getDraftPreview(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long draftId
    ) {
        PreviewResponse response = service.getDraftPreview(userPrincipal, draftId);
        return ApiResponse.success("초안 발송 미리보기 조회 성공", response);
    }

    @PatchMapping("/{draftId}/text")
    public ApiResponse<EditResponse> editDraftText(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long draftId,
            @RequestBody EditTextRequest request
    ) {
        EditResponse response = service.editDraftText(userPrincipal, draftId, request.getRefinedText());
        return ApiResponse.success("초안 문구 수정 성공", response);
    }

    @PatchMapping("/approve")
    public ApiResponse<ApproveResponse> approveDrafts(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestBody ApproveRequest request
    ) {
        ApproveResponse response = service.approveDrafts(userPrincipal, request.getDraftIds());
        String message = response.isRequiresDecision()
                ? "이미 발송된 대상이 포함되어 있어 확인이 필요합니다."
                : "초안 승인 성공";
        return ApiResponse.success(message, response);
    }

    @PostMapping("/approve/{pendingApprovalId}/decision")
    public ApiResponse<ApproveResponse> decideApproveDraftsDuplicate(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long pendingApprovalId,
            @RequestBody UploadDuplicateDecisionRequest request
    ) {
        ApproveResponse response = service.decideApproveDraftsDuplicate(
                userPrincipal,
                pendingApprovalId,
                request.getDecision()
        );
        String message = response.isProcessed()
                ? "중복 발송 경고를 수락해 승인 처리했습니다."
                : "중복 발송 경고를 거절해 승인을 취소했습니다.";
        return ApiResponse.success(message, response);
    }
}
