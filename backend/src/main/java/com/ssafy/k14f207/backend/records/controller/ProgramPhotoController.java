package com.ssafy.k14f207.backend.records.controller;

import com.ssafy.k14f207.backend.auth.security.CurrentUser;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.response.ApiResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoBulkDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoListResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoUploadResponse;
import com.ssafy.k14f207.backend.records.service.ProgramPhotoService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/programs/{programId}/photos")
@RequiredArgsConstructor
public class ProgramPhotoController {

    private final ProgramPhotoService programPhotoService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ProgramPhotoUploadResponse> uploadProgramPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            @RequestPart(value = "file", required = false) MultipartFile file
    ) {
        ProgramPhotoUploadResponse response = programPhotoService.uploadProgramPhotos(
                userPrincipal,
                programId,
                files,
                file
        );
        return ApiResponse.success("?꾨줈洹몃옩 ?ъ쭊 ?낅줈?쒓? ?꾨즺?섏뿀?듬땲??", response);
    }

    @GetMapping
    public ApiResponse<ProgramPhotoListResponse> listProgramPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId
    ) {
        ProgramPhotoListResponse response = programPhotoService.listProgramPhotos(userPrincipal, programId);
        return ApiResponse.success("?꾨줈洹몃옩 ?ъ쭊 紐⑸줉 議고쉶媛 ?꾨즺?섏뿀?듬땲??", response);
    }

    @DeleteMapping("/{photoId}")
    public ApiResponse<ProgramPhotoDeleteResponse> deleteProgramPhoto(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId,
            @PathVariable Long photoId
    ) {
        ProgramPhotoDeleteResponse response = programPhotoService.deleteProgramPhoto(userPrincipal, programId, photoId);
        return ApiResponse.success("?꾨줈洹몃옩 ?ъ쭊??삭제?섏뿀?듬땲??", response);
    }

    @DeleteMapping
    public ApiResponse<ProgramPhotoBulkDeleteResponse> deleteAllProgramPhotos(
            @CurrentUser UserPrincipal userPrincipal,
            @PathVariable Long programId
    ) {
        ProgramPhotoBulkDeleteResponse response = programPhotoService.deleteAllProgramPhotos(userPrincipal, programId);
        return ApiResponse.success("?꾨줈洹몃옩 ?ъ쭊??전체 삭제?섏뿀?듬땲??", response);
    }
}
