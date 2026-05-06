package com.ssafy.k14f207.backend.management.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentListResponse;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/management")
@RequiredArgsConstructor
public class ManagementQueryController {

    private final ManagementQueryService managementQueryService;

    @GetMapping("/guardians")
    public ApiResponse<GuardianListResponse> listGuardians(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String keyword
    ) {
        GuardianListResponse response = managementQueryService.listGuardians(userPrincipal, keyword);
        return ApiResponse.success("蹂댄샇??紐⑸줉 議고쉶 ?깃났", response);
    }

    @GetMapping("/guardians/{guardianId}")
    public ApiResponse<GuardianDetailResponse> getGuardianDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long guardianId
    ) {
        GuardianDetailResponse response = managementQueryService.getGuardianDetail(userPrincipal, guardianId);
        return ApiResponse.success("蹂댄샇???곸꽭 議고쉶 ?깃났", response);
    }

    @GetMapping("/residents")
    public ApiResponse<ResidentListResponse> listResidents(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String keyword
    ) {
        ResidentListResponse response = managementQueryService.listResidents(userPrincipal, keyword);
        return ApiResponse.success("?대Ⅴ??紐⑸줉 議고쉶 ?깃났", response);
    }

    @GetMapping("/residents/{residentId}")
    public ApiResponse<ResidentDetailResponse> getResidentDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId
    ) {
        ResidentDetailResponse response = managementQueryService.getResidentDetail(userPrincipal, residentId);
        return ApiResponse.success("?대Ⅴ???곸꽭 議고쉶 ?깃났", response);
    }
}
