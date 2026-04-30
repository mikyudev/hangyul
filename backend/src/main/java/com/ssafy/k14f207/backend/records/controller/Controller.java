package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.ApproveRequest;
import com.ssafy.k14f207.backend.records.dto.request.EditTextRequest;
import com.ssafy.k14f207.backend.records.dto.response.ApproveResponse;
import com.ssafy.k14f207.backend.records.dto.response.DetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.EditResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.PreviewResponse;
import com.ssafy.k14f207.backend.records.service.Service;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/records/drafts")
@RequiredArgsConstructor
public class Controller {

    private final Service service;

    @GetMapping
    public ApiResponse<ListResponse> listDrafts() {
        ListResponse response = service.listDrafts();
        return ApiResponse.success("초안 리스트 조회 성공", response);
    }

    @GetMapping("/{draftId}")
    public ApiResponse<DetailResponse> getDraftDetail(@PathVariable Long draftId) {
        DetailResponse response = service.getDraftDetail(draftId);
        return ApiResponse.success("초안 상세 조회 성공", response);
    }

    @GetMapping("/{draftId}/preview")
    public ApiResponse<PreviewResponse> getDraftPreview(@PathVariable Long draftId) {
        PreviewResponse response = service.getDraftPreview(draftId);
        return ApiResponse.success("초안 발송 미리보기 조회 성공", response);
    }

    @PatchMapping("/{draftId}/text")
    public ApiResponse<EditResponse> editDraftText(@PathVariable Long draftId, @RequestBody EditTextRequest request) {
        EditResponse response = service.editDraftText(draftId, request.getRefinedText());
        return ApiResponse.success("초안 문구 수정 성공", response);
    }

    @PatchMapping("/approve")
    public ApiResponse<ApproveResponse> approveDrafts(@RequestBody ApproveRequest request) {
        ApproveResponse response = service.approveDrafts(request.getDraftIds());
        return ApiResponse.success("초안 승인 성공", response);
    }
}
