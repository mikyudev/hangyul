package com.ssafy.k14f207.backend.management.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentListResponse;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/management")
@RequiredArgsConstructor
public class ManagementQueryController {

    private final ManagementQueryService managementQueryService;

    @GetMapping("/facility")
    public ApiResponse<FacilityDetailResponse> getFacilityDetail(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        FacilityDetailResponse response = managementQueryService.getFacilityDetail(userPrincipal);
        return ApiResponse.success("Facility profile fetched successfully.", response);
    }

    @GetMapping("/guardians")
    public ApiResponse<GuardianListResponse> listGuardians(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String keyword
    ) {
        GuardianListResponse response = managementQueryService.listGuardians(userPrincipal, keyword);
        return ApiResponse.success("보호자 목록 조회 성공", response);
    }

    @GetMapping("/guardians/{guardianId}")
    public ApiResponse<GuardianDetailResponse> getGuardianDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long guardianId
    ) {
        GuardianDetailResponse response = managementQueryService.getGuardianDetail(userPrincipal, guardianId);
        return ApiResponse.success("보호자 상세 조회 성공", response);
    }

    @GetMapping("/residents")
    public ApiResponse<ResidentListResponse> listResidents(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String keyword
    ) {
        ResidentListResponse response = managementQueryService.listResidents(userPrincipal, keyword);
        return ApiResponse.success("어르신 목록 조회 성공", response);
    }

    @GetMapping("/resident-guardians")
    public ApiResponse<ResidentGuardianLinkListResponse> listResidentGuardianLinks(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        ResidentGuardianLinkListResponse response = managementQueryService.listResidentGuardianLinks(userPrincipal);
        return ApiResponse.success("입소자-보호자 연결 조회 성공", response);
    }

    @GetMapping("/residents/{residentId}")
    public ApiResponse<ResidentDetailResponse> getResidentDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId
    ) {
        ResidentDetailResponse response = managementQueryService.getResidentDetail(userPrincipal, residentId);
        return ApiResponse.success("어르신 상세 조회 성공", response);
    }

    @GetMapping("/residents/{residentId}/details")
    public ApiResponse<GuardianPortalDetailListResponse> listResidentRecordDetails(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        GuardianPortalDetailListResponse response = managementQueryService.listResidentRecordDetails(
                userPrincipal,
                residentId,
                from,
                to
        );
        return ApiResponse.success("Facility resident detail list fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details/{detailId}")
    public ApiResponse<GuardianPortalDetailResponse> getResidentRecordDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId
    ) {
        GuardianPortalDetailResponse response = managementQueryService.getResidentRecordDetail(
                userPrincipal,
                residentId,
                detailId
        );
        return ApiResponse.success("Facility resident detail fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details/{detailId}/photos")
    public ApiResponse<GuardianPortalPhotoPageResponse> getResidentRecordDetailPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "20") Integer size
    ) {
        GuardianPortalPhotoPageResponse response = managementQueryService.getResidentRecordDetailPhotos(
                userPrincipal,
                residentId,
                detailId,
                page,
                size
        );
        return ApiResponse.success("Facility resident detail photos fetched successfully.", response);
    }
}
