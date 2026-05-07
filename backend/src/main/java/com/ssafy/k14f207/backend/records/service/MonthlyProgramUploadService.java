package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.domain.UploadStatus;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramUploadResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class MonthlyProgramUploadService {

    private final FacilityRepository facilityRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final MonthlyProgramRepository monthlyProgramRepository;
    private final MonthlyProgramWorkbookParser monthlyProgramWorkbookParser;
    private final UploadPendingDecisionStore uploadPendingDecisionStore;

    @Transactional
    public MonthlyProgramUploadResponse uploadMonthlyProgram(
            UserPrincipal userPrincipal,
            MultipartFile file
    ) {
        Facility facility = extractFacility(userPrincipal);
        validateFile(file);

        MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult = monthlyProgramWorkbookParser.parse(file);

        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facility.getId(),
                UploadKind.MONTHLY_PROGRAM,
                parseResult.targetPeriod()
        );

        if (duplicateDetected) {
            UploadHistory pendingUpload = uploadHistoryRepository.save(UploadHistory.startPendingDuplicateUpload(
                    facility.getId(),
                    UploadKind.MONTHLY_PROGRAM,
                    file.getOriginalFilename(),
                    parseResult.targetPeriod()
            ));
            uploadPendingDecisionStore.save(pendingUpload.getId(), PendingMonthlyProgramPayload.from(parseResult));

            return MonthlyProgramUploadResponse.builder()
                    .uploadId(null)
                    .pendingUploadId(pendingUpload.getId())
                    .targetPeriod(parseResult.targetPeriod())
                    .monthStartDate(parseResult.monthStartDate().toString())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(true)
                    .decisionStatus("PENDING")
                    .pendingTtlSeconds(uploadPendingDecisionStore.pendingTtlSeconds())
                    .totalDays(parseResult.totalDays())
                    .parsedProgramCount(parseResult.parsedProgramCount())
                    .emptyDayCount(parseResult.emptyDayCount())
                    .monthlyProgramId(null)
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(UploadHistory.startUpload(
                facility.getId(),
                UploadKind.MONTHLY_PROGRAM,
                file.getOriginalFilename(),
                parseResult.targetPeriod()
        ));

        try {
            MonthlyProgram monthlyProgram = upsertMonthlyProgram(facility, parseResult);
            uploadHistory.markDone(parseResult.totalDays());
            uploadHistoryRepository.save(uploadHistory);

            return MonthlyProgramUploadResponse.builder()
                    .uploadId(uploadHistory.getId())
                    .pendingUploadId(null)
                    .targetPeriod(parseResult.targetPeriod())
                    .monthStartDate(parseResult.monthStartDate().toString())
                    .duplicateDetected(false)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("NONE")
                    .pendingTtlSeconds(null)
                    .totalDays(parseResult.totalDays())
                    .parsedProgramCount(parseResult.parsedProgramCount())
                    .emptyDayCount(parseResult.emptyDayCount())
                    .monthlyProgramId(monthlyProgram.getId())
                    .build();
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("월간 프로그램 일정 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "월간 프로그램 일정 업로드 처리에 실패했습니다.");
        }
    }

    @Transactional
    public MonthlyProgramUploadResponse decideMonthlyProgramDuplicate(
            UserPrincipal userPrincipal,
            Long pendingUploadId,
            String decisionValue
    ) {
        Facility facility = extractFacility(userPrincipal);
        UploadHistory pendingUpload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        pendingUploadId,
                        facility.getId(),
                        UploadKind.MONTHLY_PROGRAM
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 업로드를 찾을 수 없습니다."));

        if (pendingUpload.getStatus() != UploadStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 처리된 업로드입니다.");
        }

        UploadDuplicateDecision decision = parseDecision(decisionValue);
        PendingMonthlyProgramPayload payload = uploadPendingDecisionStore
                .get(pendingUploadId, PendingMonthlyProgramPayload.class)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 시간이 만료되었습니다. 파일을 다시 업로드해 주세요."));

        if (decision == UploadDuplicateDecision.REJECT) {
            pendingUpload.markFailed("사용자가 중복 업로드를 거절했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return MonthlyProgramUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(payload.targetPeriod())
                    .monthStartDate(payload.monthStartDate())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(false)
                    .decisionStatus("REJECTED")
                    .pendingTtlSeconds(null)
                    .totalDays(payload.totalDays())
                    .parsedProgramCount(payload.parsedProgramCount())
                    .emptyDayCount(payload.emptyDayCount())
                    .monthlyProgramId(null)
                    .build();
        }

        try {
            pendingUpload.markParsing();
            uploadHistoryRepository.save(pendingUpload);

            MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult = payload.toParseResult();
            MonthlyProgram monthlyProgram = upsertMonthlyProgram(facility, parseResult);

            pendingUpload.markDone(parseResult.totalDays());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return MonthlyProgramUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(parseResult.targetPeriod())
                    .monthStartDate(parseResult.monthStartDate().toString())
                    .duplicateDetected(true)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("ACCEPTED")
                    .pendingTtlSeconds(null)
                    .totalDays(parseResult.totalDays())
                    .parsedProgramCount(parseResult.parsedProgramCount())
                    .emptyDayCount(parseResult.emptyDayCount())
                    .monthlyProgramId(monthlyProgram.getId())
                    .build();
        } catch (BusinessException e) {
            pendingUpload.markFailed(e.getMessage());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw e;
        } catch (Exception e) {
            pendingUpload.markFailed("월간 프로그램 일정 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "월간 프로그램 일정 업로드 처리에 실패했습니다.");
        }
    }

    private MonthlyProgram upsertMonthlyProgram(
            Facility facility,
            MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult
    ) {
        MonthlyProgram monthlyProgram = monthlyProgramRepository.findByFacility_IdAndMonthStartDate(
                        facility.getId(),
                        parseResult.monthStartDate()
                )
                .orElseGet(() -> MonthlyProgram.create(
                        facility,
                        parseResult.monthStartDate(),
                        parseResult.rawData()
                ));
        monthlyProgram.replaceRawData(parseResult.rawData());
        return monthlyProgramRepository.save(monthlyProgram);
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

    private record PendingMonthlyProgramPayload(
            String monthStartDate,
            String targetPeriod,
            String rawData,
            int totalDays,
            int parsedProgramCount,
            int emptyDayCount
    ) {
        static PendingMonthlyProgramPayload from(MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult) {
            return new PendingMonthlyProgramPayload(
                    parseResult.monthStartDate().toString(),
                    parseResult.targetPeriod(),
                    parseResult.rawData(),
                    parseResult.totalDays(),
                    parseResult.parsedProgramCount(),
                    parseResult.emptyDayCount()
            );
        }

        MonthlyProgramWorkbookParser.MonthlyProgramParseResult toParseResult() {
            return new MonthlyProgramWorkbookParser.MonthlyProgramParseResult(
                    java.time.LocalDate.parse(monthStartDate),
                    targetPeriod,
                    rawData,
                    totalDays,
                    parsedProgramCount,
                    emptyDayCount
            );
        }
    }
}
