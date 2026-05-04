package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.ResidentBaseUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ResidentBaseUploadService {

    private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

    private final FacilityRepository facilityRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final ResidentRepository residentRepository;
    private final ResidentBaseWorkbookParser residentBaseWorkbookParser;

    @Transactional
    public ResidentBaseUploadResponse uploadResidentBase(
            UserPrincipal userPrincipal,
            MultipartFile file,
            boolean approveDuplicate
    ) {
        Facility facility = extractFacility(userPrincipal);
        validateFile(file);

        ResidentBaseWorkbookParser.ResidentBaseParseResult parseResult = residentBaseWorkbookParser.parse(file);
        String targetPeriod = LocalDate.now(SEOUL_ZONE).toString();
        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facility.getId(),
                UploadKind.RESIDENT_BASE,
                targetPeriod
        );

        if (duplicateDetected && !approveDuplicate) {
            return ResidentBaseUploadResponse.builder()
                    .uploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .approvedDuplicate(false)
                    .processed(false)
                    .totalRows(parseResult.rows().size())
                    .createdResidentCount(0)
                    .existingResidentCount(0)
                    .skippedRowCount(parseResult.skippedRowCount())
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(UploadHistory.startUpload(
                facility.getId(),
                UploadKind.RESIDENT_BASE,
                file.getOriginalFilename(),
                targetPeriod
        ));

        int createdCount = 0;
        int existingCount = 0;
        try {
            for (ResidentBaseWorkbookParser.ResidentBaseParsedRow row : parseResult.rows()) {
                boolean exists = residentRepository.existsByFacilityIdAndNameAndBirthDate(
                        facility.getId(),
                        row.residentName(),
                        row.birthDate()
                );
                if (exists) {
                    existingCount++;
                    continue;
                }

                residentRepository.save(Resident.createForBaseUpload(
                        facility.getId(),
                        row.residentName(),
                        row.birthDate(),
                        row.room(),
                        row.admittedAt(),
                        row.dischargedAt()
                ));
                createdCount++;
            }

            uploadHistory.markDone(parseResult.rows().size());
            uploadHistoryRepository.save(uploadHistory);
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("어르신 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "어르신 기본정보 업로드 처리에 실패했습니다.");
        }

        return ResidentBaseUploadResponse.builder()
                .uploadId(uploadHistory.getId())
                .targetPeriod(targetPeriod)
                .duplicateDetected(duplicateDetected)
                .approvedDuplicate(approveDuplicate)
                .processed(true)
                .totalRows(parseResult.rows().size())
                .createdResidentCount(createdCount)
                .existingResidentCount(existingCount)
                .skippedRowCount(parseResult.skippedRowCount())
                .build();
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."));
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 파일이 비어 있습니다.");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "파일명을 확인할 수 없습니다.");
        }

        String lowerCaseName = originalFilename.toLowerCase();
        if (!lowerCaseName.endsWith(".xls") && !lowerCaseName.endsWith(".xlsx")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "엑셀 파일만 업로드할 수 있습니다.");
        }
    }
}
