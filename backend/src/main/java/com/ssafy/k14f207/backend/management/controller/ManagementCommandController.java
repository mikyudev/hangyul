package com.ssafy.k14f207.backend.management.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.management.dto.request.FacilityUpsertRequest;
import com.ssafy.k14f207.backend.management.dto.request.GuardianCreateRequest;
import com.ssafy.k14f207.backend.management.dto.request.GuardianConsentUpdateRequest;
import com.ssafy.k14f207.backend.management.dto.request.GuardianUpdateRequest;
import com.ssafy.k14f207.backend.management.dto.request.ResidentUpsertRequest;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.service.ManagementCommandService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/management")
@RequiredArgsConstructor
public class ManagementCommandController {

    private final ManagementCommandService managementCommandService;

    @PostMapping("/facility")
    public ApiResponse<FacilityDetailResponse> createFacility(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody FacilityUpsertRequest request
    ) {
        FacilityDetailResponse response = managementCommandService.createFacility(userPrincipal, request);
        return ApiResponse.success("Facility profile created.", response);
    }

    @PatchMapping("/facility")
    public ApiResponse<FacilityDetailResponse> updateFacility(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody FacilityUpsertRequest request
    ) {
        FacilityDetailResponse response = managementCommandService.updateFacility(userPrincipal, request);
        return ApiResponse.success("Facility profile updated.", response);
    }

    @PostMapping("/residents")
    public ApiResponse<ResidentDetailResponse> createResident(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody ResidentUpsertRequest request
    ) {
        ResidentDetailResponse response = managementCommandService.createResident(userPrincipal, request);
        return ApiResponse.success("어르신 등록이 완료되었습니다.", response);
    }

    @PatchMapping("/residents/{residentId}")
    public ApiResponse<ResidentDetailResponse> updateResident(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @Valid @RequestBody ResidentUpsertRequest request
    ) {
        ResidentDetailResponse response = managementCommandService.updateResident(userPrincipal, residentId, request);
        return ApiResponse.success("어르신 정보가 수정되었습니다.", response);
    }

    @DeleteMapping("/residents/{residentId}")
    public ApiResponse<Void> deleteResident(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId
    ) {
        managementCommandService.deleteResident(userPrincipal, residentId);
        return ApiResponse.success("어르신 정보가 삭제되었습니다.", null);
    }

    @PostMapping("/guardians")
    public ApiResponse<GuardianDetailResponse> createGuardian(
            @CurrentUser UserPrincipal userPrincipal,
            @Valid @RequestBody GuardianCreateRequest request
    ) {
        GuardianDetailResponse response = managementCommandService.createGuardian(userPrincipal, request);
        return ApiResponse.success("보호자 등록이 완료되었습니다.", response);
    }

    @PatchMapping("/guardians/{guardianId}")
    public ApiResponse<GuardianDetailResponse> updateGuardian(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long guardianId,
            @Valid @RequestBody GuardianUpdateRequest request
    ) {
        GuardianDetailResponse response = managementCommandService.updateGuardian(userPrincipal, guardianId, request);
        return ApiResponse.success("보호자 정보가 수정되었습니다.", response);
    }

    @PatchMapping("/residents/{residentId}/guardians/{guardianId}/consent")
    public ApiResponse<ResidentDetailResponse> updateGuardianConsent(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long guardianId,
            @Valid @RequestBody GuardianConsentUpdateRequest request
    ) {
        ResidentDetailResponse response = managementCommandService.updateGuardianConsent(
                userPrincipal,
                residentId,
                guardianId,
                request.getConsentStatus()
        );
        return ApiResponse.success("보호자 수신 상태가 수정되었습니다.", response);
    }

    @DeleteMapping("/guardians/{guardianId}")
    public ApiResponse<Void> deleteGuardian(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long guardianId
    ) {
        managementCommandService.deleteGuardian(userPrincipal, guardianId);
        return ApiResponse.success("보호자 정보가 삭제되었습니다.", null);
    }
}

