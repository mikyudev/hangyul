package com.ssafy.k14f207.backend.management.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResponse;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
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
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort
    ) {
        GuardianListResponse response = managementQueryService.listGuardians(userPrincipal, keyword, page, size, sort);
        return ApiResponse.success("Guardian list fetched successfully.", response);
    }

    @GetMapping("/guardians/{guardianId}")
    public ApiResponse<GuardianDetailResponse> getGuardianDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long guardianId
    ) {
        GuardianDetailResponse response = managementQueryService.getGuardianDetail(userPrincipal, guardianId);
        return ApiResponse.success("Guardian detail fetched successfully.", response);
    }

    @GetMapping("/residents")
    public ApiResponse<ResidentListResponse> listResidents(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort
    ) {
        ResidentListResponse response = managementQueryService.listResidents(userPrincipal, keyword, page, size, sort);
        return ApiResponse.success("Resident list fetched successfully.", response);
    }

    @GetMapping("/residents/summary")
    public ApiResponse<ResidentManagementSummaryResponse> listResidentManagementSummary(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "20") Integer size,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "admittedAt,desc") String sort
    ) {
        ResidentManagementSummaryResponse response = managementQueryService.listResidentManagementSummary(
                userPrincipal,
                page,
                size,
                keyword,
                sort
        );
        return ApiResponse.success("Resident management summary fetched successfully.", response);
    }

    @GetMapping("/care-details/summary")
    public ApiResponse<ManagementCareDetailsSummaryResponse> getCareDetailsSummary(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        ManagementCareDetailsSummaryResponse response = managementQueryService.getCareDetailsSummary(userPrincipal);
        return ApiResponse.success("Care details summary fetched successfully.", response);
    }

    @GetMapping("/resident-guardians")
    public ApiResponse<ResidentGuardianLinkListResponse> listResidentGuardianLinks(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        ResidentGuardianLinkListResponse response = managementQueryService.listResidentGuardianLinks(userPrincipal);
        return ApiResponse.success("Resident guardian links fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}")
    public ApiResponse<ResidentDetailResponse> getResidentDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId
    ) {
        ResidentDetailResponse response = managementQueryService.getResidentDetail(userPrincipal, residentId);
        return ApiResponse.success("Resident detail fetched successfully.", response);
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

    @GetMapping("/residents/{residentId}/details/{detailId}/photos/{photoId}/url")
    public ApiResponse<PhotoAccessUrlResponse> getResidentRecordDetailPhotoUrl(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId,
            @PathVariable Long photoId
    ) {
        PhotoAccessUrlResponse response = managementQueryService.getResidentRecordDetailPhotoUrl(
                userPrincipal,
                residentId,
                detailId,
                photoId
        );
        return ApiResponse.success("Facility resident detail photo URL fetched successfully.", response);
    }
}
