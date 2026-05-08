package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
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
import java.time.format.DateTimeFormatter;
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

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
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
            String photoUrl = objectStorageService.uploadProgramPhoto(program.getId(), uploadFile);
            ProgramPhoto photo = programPhotoRepository.save(ProgramPhoto.create(program, photoUrl));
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
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "?ъ쭊 ?뺣낫瑜?李얠쓣 ???놁뒿?덈떎."));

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
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "?낅줈???뚯씪??鍮꾩뼱 ?덉뒿?덈떎.");
        }
        if (files.size() > MAX_FILES_PER_REQUEST) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "?쒖꽌??珥쒕? " + MAX_FILES_PER_REQUEST + "媛쒓퉴吏?뚮쭔 ?낅줈?쒗븷 ???덉뒿?덈떎.");
        }
        for (MultipartFile file : files) {
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null || originalFilename.isBlank()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "?뚯씪紐낆쓣 ?뺤씤?????놁뒿?덈떎.");
            }
            String lowerCaseName = originalFilename.toLowerCase(Locale.ROOT);
            boolean allowed = ALLOWED_EXTENSIONS.stream().anyMatch(lowerCaseName::endsWith);
            if (!allowed) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "?ъ쭊 ?뚯씪???뺤옣?먮뒗 jpg, jpeg, png, webp留??덉슜?⑸땲??");
            }
            if (file.getSize() > MAX_FILE_SIZE_BYTES) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "?ъ쭊 1媛쒕떦 理쒕? 10MB源뚯? ?낅줈?쒗븷 ???덉뒿?덈떎.");
            }
        }
    }

    private ProgramPhotoItemResponse toItem(ProgramPhoto photo) {
        return ProgramPhotoItemResponse.builder()
                .photoId(photo.getId())
                .photoUrl(photo.getPhotoUrl())
                .uploadedAt(DATE_TIME_FORMATTER.format(photo.getUploadedAt()))
                .build();
    }

    private Program resolveProgram(Long facilityId, Long programId) {
        return programRepository.findByIdAndFacility_Id(programId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "?꾨줈洹몃옩??李얠쓣 ???놁뒿?덈떎."));
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "?쒖꽕 怨꾩젙 ?뺣낫瑜??뺤씤?????놁뒿?덈떎.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "?쒖꽕 怨꾩젙留??붿껌?????덉뒿?덈떎."));
    }
}
