package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.request.MonthlyProgramUpdateRequest;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/programs/monthly")
@RequiredArgsConstructor
public class MonthlyProgramController {

    private final MonthlyProgramService monthlyProgramService;

    @GetMapping
    public ApiResponse<MonthlyProgramDetailResponse> getMonthlyProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam String month
    ) {
        MonthlyProgramDetailResponse response = monthlyProgramService.getMonthlyProgram(userPrincipal, month);
        return ApiResponse.success("월간 프로그램 일정 조회가 완료되었습니다.", response);
    }

    @PatchMapping("/{monthlyProgramId}")
    public ApiResponse<MonthlyProgramDetailResponse> updateMonthlyProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long monthlyProgramId,
            @RequestBody MonthlyProgramUpdateRequest request
    ) {
        MonthlyProgramDetailResponse response = monthlyProgramService.updateMonthlyProgram(
                userPrincipal,
                monthlyProgramId,
                request.getRawData()
        );
        return ApiResponse.success("월간 프로그램 일정이 수정되었습니다.", response);
    }

    @DeleteMapping("/{monthlyProgramId}")
    public ApiResponse<Void> deleteMonthlyProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long monthlyProgramId
    ) {
        monthlyProgramService.deleteMonthlyProgram(userPrincipal, monthlyProgramId);
        return ApiResponse.success("월간 프로그램 일정이 삭제되었습니다.", null);
    }
}

