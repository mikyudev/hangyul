package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoBulkDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoListResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ProgramPhotoService {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024L * 1024L;
    private static final int MAX_FILES_PER_REQUEST = 20;
    private static final List<String> ALLOWED_EXTENSIONS = List.of(".jpg", ".jpeg", ".png", ".webp");

    private final FacilityRepository facilityRepository;
    private final ProgramRepository programRepository;
    private final ProgramPhotoRepository programPhotoRepository;
    private final ObjectStorageService objectStorageService;

    @Transactional
    public ProgramPhotoUploadResponse uploadProgramPhotos(
            UserPrincipal userPrincipal,
            Long programId,
            List<MultipartFile> files,
            MultipartFile file
    ) {
        Facility facility = extractFacility(userPrincipal);
        Program program = resolveProgram(facility.getId(), programId);

        List<MultipartFile> uploadFiles = normalizeFiles(files, file);
        validateUploadFiles(uploadFiles);

        List<ProgramPhoto> saved = new ArrayList<>();
        for (MultipartFile uploadFile : uploadFiles) {
            String photoObjectKey = objectStorageService.uploadProgramPhoto(program.getId(), uploadFile);
            ProgramPhoto photo = programPhotoRepository.save(ProgramPhoto.create(program, photoObjectKey));
            saved.add(photo);
        }

        List<ProgramPhotoItemResponse> items = saved.stream()
                .map(this::toItem)
                .toList();

        return ProgramPhotoUploadResponse.builder()
                .programId(program.getId())
                .uploadedCount(items.size())
                .photos(items)
                .build();
    }

    @Transactional(readOnly = true)
    public ProgramPhotoListResponse listProgramPhotos(
            UserPrincipal userPrincipal,
            Long programId
    ) {
        Facility facility = extractFacility(userPrincipal);
        Program program = resolveProgram(facility.getId(), programId);

        List<ProgramPhotoItemResponse> photos = programPhotoRepository
                .findByProgram_IdOrderByUploadedAtDescIdDesc(program.getId())
                .stream()
                .map(this::toItem)
                .toList();

        return ProgramPhotoListResponse.builder()
                .programId(program.getId())
                .totalCount(photos.size())
                .photos(photos)
                .build();
    }

    @Transactional
    public ProgramPhotoDeleteResponse deleteProgramPhoto(
            UserPrincipal userPrincipal,
            Long programId,
            Long photoId
    ) {
        Facility facility = extractFacility(userPrincipal);
        Program program = resolveProgram(facility.getId(), programId);
        ProgramPhoto photo = programPhotoRepository.findByIdAndProgram_Id(photoId, program.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "사진 정보를 찾을 수 없습니다."));

        objectStorageService.deleteProgramPhoto(photo.getPhotoUrl());
        programPhotoRepository.delete(photo);

        return ProgramPhotoDeleteResponse.builder()
                .programId(program.getId())
                .photoId(photo.getId())
                .build();
    }

    @Transactional
    public ProgramPhotoBulkDeleteResponse deleteAllProgramPhotos(
            UserPrincipal userPrincipal,
            Long programId
    ) {
        Facility facility = extractFacility(userPrincipal);
        Program program = resolveProgram(facility.getId(), programId);

        List<ProgramPhoto> photos = programPhotoRepository.findByProgram_IdOrderByUploadedAtDescIdDesc(program.getId());
        for (ProgramPhoto photo : photos) {
            objectStorageService.deleteProgramPhoto(photo.getPhotoUrl());
        }
        if (!photos.isEmpty()) {
            programPhotoRepository.deleteAllInBatch(photos);
        }

        return ProgramPhotoBulkDeleteResponse.builder()
                .programId(program.getId())
                .deletedCount(photos.size())
                .build();
    }

    private List<MultipartFile> normalizeFiles(List<MultipartFile> files, MultipartFile file) {
        List<MultipartFile> normalized = new ArrayList<>();
        if (files != null) {
            normalized.addAll(files.stream()
                    .filter(value -> value != null && !value.isEmpty())
                    .toList());
        }
        if (file != null && !file.isEmpty()) {
            normalized.add(file);
        }
        return normalized;
    }

    private void validateUploadFiles(List<MultipartFile> files) {
        if (files.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 파일이 비어 있습니다.");
        }
        if (files.size() > MAX_FILES_PER_REQUEST) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "한 번에 최대 " + MAX_FILES_PER_REQUEST + "개까지만 업로드할 수 있습니다."
            );
        }
        for (MultipartFile file : files) {
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null || originalFilename.isBlank()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "파일명을 확인할 수 없습니다.");
            }
            String lowerCaseName = originalFilename.toLowerCase(Locale.ROOT);
            boolean allowed = ALLOWED_EXTENSIONS.stream().anyMatch(lowerCaseName::endsWith);
            if (!allowed) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "사진 파일 확장자는 jpg, jpeg, png, webp만 허용됩니다.");
            }
            if (file.getSize() > MAX_FILE_SIZE_BYTES) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "사진 1개당 최대 10MB까지 업로드할 수 있습니다.");
            }
        }
    }

    private ProgramPhotoItemResponse toItem(ProgramPhoto photo) {
        return ProgramPhotoItemResponse.builder()
                .photoId(photo.getId())
                .photoUrl(objectStorageService.createProgramPhotoAccessUrl(photo.getPhotoUrl()))
                .thumbnailUrl(objectStorageService.createProgramPhotoThumbnailAccessUrl(photo.getPhotoUrl()))
                .uploadedAt(KoreaTime.format(photo.getUploadedAt()))
                .build();
    }

    private Program resolveProgram(Long facilityId, Long programId) {
        return programRepository.findByIdAndFacility_Id(programId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "프로그램을 찾을 수 없습니다."));
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."));
    }
}
