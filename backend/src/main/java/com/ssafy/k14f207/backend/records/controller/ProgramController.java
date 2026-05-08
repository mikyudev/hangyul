package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.ProgramParticipantUpdateRequest;
import com.ssafy.k14f207.backend.records.dto.request.ProgramUpsertRequest;
import com.ssafy.k14f207.backend.records.dto.response.ProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramParticipantResponse;
import com.ssafy.k14f207.backend.records.service.ProgramService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/programs")
@RequiredArgsConstructor
public class ProgramController {

    private final ProgramService programService;

    @GetMapping
    public ApiResponse<ProgramListResponse> listPrograms(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String keyword
    ) {
        ProgramListResponse response = programService.listPrograms(userPrincipal, from, to, keyword);
        return ApiResponse.success("프로그램 목록 조회가 완료되었습니다.", response);
    }

    @GetMapping("/{programId}")
    public ApiResponse<ProgramDetailResponse> getProgramDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId
    ) {
        ProgramDetailResponse response = programService.getProgramDetail(userPrincipal, programId);
        return ApiResponse.success("프로그램 상세 조회가 완료되었습니다.", response);
    }

    @PostMapping
    public ApiResponse<ProgramDetailResponse> createProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestBody ProgramUpsertRequest request
    ) {
        ProgramDetailResponse response = programService.createProgram(
                userPrincipal,
                request.getTargetDate(),
                request.getRawData()
        );
        return ApiResponse.success("프로그램이 등록되었습니다.", response);
    }

    @PatchMapping("/{programId}")
    public ApiResponse<ProgramDetailResponse> updateProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId,
            @RequestBody ProgramUpsertRequest request
    ) {
        ProgramDetailResponse response = programService.updateProgram(userPrincipal, programId, request.getRawData());
        return ApiResponse.success("프로그램 정보가 수정되었습니다.", response);
    }

    @DeleteMapping("/{programId}")
    public ApiResponse<Void> deleteProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId
    ) {
        programService.deleteProgram(userPrincipal, programId);
        return ApiResponse.success("프로그램이 삭제되었습니다.", null);
    }

    @PatchMapping("/{programId}/participants/{participantId}")
    public ApiResponse<ProgramParticipantResponse> updateParticipant(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId,
            @PathVariable Long participantId,
            @RequestBody ProgramParticipantUpdateRequest request
    ) {
        ProgramParticipantResponse response = programService.updateParticipant(
                userPrincipal,
                programId,
                participantId,
                request.getResidentId(),
                request.getAttended(),
                request.getRawData()
        );
        return ApiResponse.success("프로그램 참여자 정보가 수정되었습니다.", response);
    }
}

