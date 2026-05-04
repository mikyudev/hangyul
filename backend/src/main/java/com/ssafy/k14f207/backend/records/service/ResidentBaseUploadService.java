package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.domain.UploadStatus;
import com.ssafy.k14f207.backend.records.dto.response.ResidentBaseUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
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
    private final UploadPendingDecisionStore uploadPendingDecisionStore;

    @Transactional
    public ResidentBaseUploadResponse uploadResidentBase(
            UserPrincipal userPrincipal,
            MultipartFile file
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

        if (duplicateDetected) {
            UploadHistory pendingUpload = uploadHistoryRepository.save(UploadHistory.startPendingDuplicateUpload(
                    facility.getId(),
                    UploadKind.RESIDENT_BASE,
                    file.getOriginalFilename(),
                    targetPeriod
            ));

            uploadPendingDecisionStore.save(pendingUpload.getId(), PendingResidentUploadPayload.from(parseResult));

            return ResidentBaseUploadResponse.builder()
                    .uploadId(null)
                    .pendingUploadId(pendingUpload.getId())
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(true)
                    .decisionStatus("PENDING")
                    .pendingTtlSeconds(uploadPendingDecisionStore.pendingTtlSeconds())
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

        try {
            ResidentProcessResult processResult = processRows(facility.getId(), parseResult.rows());
            uploadHistory.markDone(parseResult.rows().size());
            uploadHistoryRepository.save(uploadHistory);

            return ResidentBaseUploadResponse.builder()
                    .uploadId(uploadHistory.getId())
                    .pendingUploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(false)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("NONE")
                    .pendingTtlSeconds(null)
                    .totalRows(parseResult.rows().size())
                    .createdResidentCount(processResult.createdCount())
                    .existingResidentCount(processResult.existingCount())
                    .skippedRowCount(parseResult.skippedRowCount())
                    .build();
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("어르신 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "어르신 기본정보 업로드 처리에 실패했습니다.");
        }
    }

    @Transactional
    public ResidentBaseUploadResponse decideResidentBaseDuplicate(
            UserPrincipal userPrincipal,
            Long pendingUploadId,
            String decisionValue
    ) {
        Facility facility = extractFacility(userPrincipal);
        UploadHistory pendingUpload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        pendingUploadId,
                        facility.getId(),
                        UploadKind.RESIDENT_BASE
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 업로드를 찾을 수 없습니다."));

        if (pendingUpload.getStatus() != UploadStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 처리된 업로드입니다.");
        }

        UploadDuplicateDecision decision = parseDecision(decisionValue);
        PendingResidentUploadPayload payload = uploadPendingDecisionStore
                .get(pendingUploadId, PendingResidentUploadPayload.class)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 시간이 만료되었습니다. 파일을 다시 업로드해 주세요."));

        if (decision == UploadDuplicateDecision.REJECT) {
            pendingUpload.markFailed("사용자가 중복 업로드를 거절했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return ResidentBaseUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(false)
                    .decisionStatus("REJECTED")
                    .pendingTtlSeconds(null)
                    .totalRows(payload.totalRows())
                    .createdResidentCount(0)
                    .existingResidentCount(0)
                    .skippedRowCount(payload.skippedRowCount())
                    .build();
        }

        try {
            pendingUpload.markParsing();
            uploadHistoryRepository.save(pendingUpload);

            List<ResidentBaseWorkbookParser.ResidentBaseParsedRow> rows = payload.toParsedRows();
            ResidentProcessResult processResult = processRows(facility.getId(), rows);

            pendingUpload.markDone(payload.totalRows());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return ResidentBaseUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("ACCEPTED")
                    .pendingTtlSeconds(null)
                    .totalRows(payload.totalRows())
                    .createdResidentCount(processResult.createdCount())
                    .existingResidentCount(processResult.existingCount())
                    .skippedRowCount(payload.skippedRowCount())
                    .build();
        } catch (BusinessException e) {
            pendingUpload.markFailed(e.getMessage());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw e;
        } catch (Exception e) {
            pendingUpload.markFailed("어르신 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "어르신 기본정보 업로드 처리에 실패했습니다.");
        }
    }

    private ResidentProcessResult processRows(
            Long facilityId,
            List<ResidentBaseWorkbookParser.ResidentBaseParsedRow> rows
    ) {
        int createdCount = 0;
        int existingCount = 0;

        for (ResidentBaseWorkbookParser.ResidentBaseParsedRow row : rows) {
            boolean exists = residentRepository.existsByFacilityIdAndNameAndBirthDate(
                    facilityId,
                    row.residentName(),
                    row.birthDate()
            );
            if (exists) {
                existingCount++;
                continue;
            }

            residentRepository.save(Resident.createForBaseUpload(
                    facilityId,
                    row.residentName(),
                    row.birthDate(),
                    row.room(),
                    row.admittedAt(),
                    row.dischargedAt()
            ));
            createdCount++;
        }

        return new ResidentProcessResult(createdCount, existingCount);
    }

    private UploadDuplicateDecision parseDecision(String decisionValue) {
        if (decisionValue == null || decisionValue.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "decision 값이 필요합니다. (ACCEPT 또는 REJECT)");
        }
        try {
            return UploadDuplicateDecision.valueOf(decisionValue.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "decision 값은 ACCEPT 또는 REJECT만 허용됩니다.");
        }
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."));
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

    private record ResidentProcessResult(
            int createdCount,
            int existingCount
    ) {
    }

    private record PendingResidentUploadPayload(
            int totalRows,
            int skippedRowCount,
            List<PendingResidentRow> rows
    ) {
        static PendingResidentUploadPayload from(ResidentBaseWorkbookParser.ResidentBaseParseResult parseResult) {
            List<PendingResidentRow> converted = parseResult.rows().stream()
                    .map(PendingResidentRow::from)
                    .toList();
            return new PendingResidentUploadPayload(
                    parseResult.rows().size(),
                    parseResult.skippedRowCount(),
                    converted
            );
        }

        List<ResidentBaseWorkbookParser.ResidentBaseParsedRow> toParsedRows() {
            return rows.stream().map(PendingResidentRow::toParsedRow).toList();
        }
    }

    private record PendingResidentRow(
            int excelRowNumber,
            String residentName,
            String birthDate,
            String room,
            String admittedAt,
            String dischargedAt
    ) {
        static PendingResidentRow from(ResidentBaseWorkbookParser.ResidentBaseParsedRow row) {
            return new PendingResidentRow(
                    row.excelRowNumber(),
                    row.residentName(),
                    toDateText(row.birthDate()),
                    row.room(),
                    toDateText(row.admittedAt()),
                    toDateText(row.dischargedAt())
            );
        }

        ResidentBaseWorkbookParser.ResidentBaseParsedRow toParsedRow() {
            return new ResidentBaseWorkbookParser.ResidentBaseParsedRow(
                    excelRowNumber,
                    residentName,
                    parseDate(birthDate),
                    room,
                    parseDate(admittedAt),
                    parseDate(dischargedAt)
            );
        }

        private static String toDateText(LocalDate date) {
            return date == null ? null : date.toString();
        }

        private static LocalDate parseDate(String date) {
            return date == null || date.isBlank() ? null : LocalDate.parse(date);
        }
    }
}
