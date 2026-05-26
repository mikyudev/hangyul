package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalResidentListResponse;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.service.GuardianPortalService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/guardian/portal")
@RequiredArgsConstructor
public class GuardianPortalController {

    private final GuardianPortalService guardianPortalService;

    @GetMapping("/residents")
    public ApiResponse<GuardianPortalResidentListResponse> listMyResidents(
            @CurrentUser UserPrincipal userPrincipal
    ) {
        GuardianPortalResidentListResponse response = guardianPortalService.listMyResidents(userPrincipal);
        return ApiResponse.success("Guardian resident list fetched successfully.", response);
    }

    @GetMapping("/monthly-programs")
    public ApiResponse<MonthlyProgramDetailResponse> getMonthlyProgram(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam Long facilityId,
            @RequestParam String month
    ) {
        MonthlyProgramDetailResponse response = guardianPortalService.getMonthlyProgram(
                userPrincipal,
                facilityId,
                month
        );
        return ApiResponse.success("Guardian monthly program fetched successfully.", response);
    }

    @GetMapping("/programs")
    public ApiResponse<ProgramListResponse> listPrograms(
            @CurrentUser UserPrincipal userPrincipal,
            @RequestParam Long facilityId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        ProgramListResponse response = guardianPortalService.listPrograms(
                userPrincipal,
                facilityId,
                from,
                to
        );
        return ApiResponse.success("Guardian programs fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details")
    public ApiResponse<GuardianPortalDetailListResponse> listResidentDetails(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        GuardianPortalDetailListResponse response = guardianPortalService.listResidentDetails(
                userPrincipal,
                residentId,
                from,
                to
        );
        return ApiResponse.success("Guardian detail list fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details/{detailId}")
    public ApiResponse<GuardianPortalDetailResponse> getResidentDetail(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId,
            @RequestParam Long facilityId
    ) {
        GuardianPortalDetailResponse response = guardianPortalService.getResidentDetail(
                userPrincipal,
                residentId,
                detailId,
                facilityId
        );
        return ApiResponse.success("Guardian detail fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details/{detailId}/photos")
    public ApiResponse<GuardianPortalPhotoPageResponse> getResidentDetailPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId,
            @RequestParam Long facilityId,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "20") Integer size
    ) {
        GuardianPortalPhotoPageResponse response = guardianPortalService.getResidentDetailPhotos(
                userPrincipal,
                residentId,
                detailId,
                facilityId,
                page,
                size
        );
        return ApiResponse.success("Guardian detail photos fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/photos")
    public ApiResponse<GuardianPortalPhotoPageResponse> getResidentPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @RequestParam Long facilityId,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "20") Integer size
    ) {
        GuardianPortalPhotoPageResponse response = guardianPortalService.getResidentPhotos(
                userPrincipal,
                residentId,
                facilityId,
                page,
                size
        );
        return ApiResponse.success("Guardian resident photos fetched successfully.", response);
    }

    @GetMapping("/residents/{residentId}/details/{detailId}/photos/{photoId}/url")
    public ApiResponse<PhotoAccessUrlResponse> getResidentDetailPhotoUrl(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long residentId,
            @PathVariable Long detailId,
            @PathVariable Long photoId,
            @RequestParam Long facilityId
    ) {
        PhotoAccessUrlResponse response = guardianPortalService.getResidentDetailPhotoUrl(
                userPrincipal,
                residentId,
                detailId,
                facilityId,
                photoId
        );
        return ApiResponse.success("Guardian detail photo URL fetched successfully.", response);
    }

}
