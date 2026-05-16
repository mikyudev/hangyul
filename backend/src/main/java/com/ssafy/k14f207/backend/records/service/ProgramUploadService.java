package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MatchStatus;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.domain.UploadStatus;
import com.ssafy.k14f207.backend.records.dto.response.ProgramUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Normalizer;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ProgramUploadService {

    private final FacilityRepository facilityRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final ResidentRepository residentRepository;
    private final ProgramRepository programRepository;
    private final ProgramParticipantRepository programParticipantRepository;
    private final ProgramPhotoRepository programPhotoRepository;
    private final ProgramWorkbookParser programWorkbookParser;
    private final UploadPendingDecisionStore uploadPendingDecisionStore;

    @Transactional
    public ProgramUploadResponse uploadPrograms(
            UserPrincipal userPrincipal,
            MultipartFile file
    ) {
        Facility facility = extractFacility(userPrincipal);
        validateFile(file);

        ProgramWorkbookParser.ProgramParseResult parseResult = programWorkbookParser.parse(file);
        List<LocalDate> overlappingDates = findOverlappingDates(facility.getId(), parseResult.targetDates());
        boolean duplicateDetected = !overlappingDates.isEmpty();

        if (duplicateDetected) {
            UploadHistory pendingUpload = uploadHistoryRepository.save(UploadHistory.startPendingDuplicateUpload(
                    facility.getId(),
                    UploadKind.PROGRAM,
                    file.getOriginalFilename(),
                    parseResult.targetPeriod()
            ));
            uploadPendingDecisionStore.save(
                    pendingUpload.getId(),
                    PendingProgramUploadPayload.from(parseResult, overlappingDates)
            );

            return ProgramUploadResponse.builder()
                    .uploadId(null)
                    .pendingUploadId(pendingUpload.getId())
                    .targetPeriod(parseResult.targetPeriod())
                    .totalDates(parseResult.targetDates().size())
                    .targetDates(toDateStrings(parseResult.targetDates()))
                    .overlappingDates(toDateStrings(overlappingDates))
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(true)
                    .decisionStatus("PENDING")
                    .pendingTtlSeconds(uploadPendingDecisionStore.pendingTtlSeconds())
                    .totalSheets(parseResult.sheets().size())
                    .createdProgramCount(parseResult.sheets().size())
                    .totalParticipantCount(parseResult.sheets().stream().mapToInt(sheet -> sheet.participants().size()).sum())
                    .matchedParticipantCount(0)
                    .unmatchedParticipantCount(0)
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(UploadHistory.startUpload(
                facility.getId(),
                UploadKind.PROGRAM,
                file.getOriginalFilename(),
                parseResult.targetPeriod()
        ));

        try {
            UploadProcessingResult result = processParsedSheets(
                    facility,
                    uploadHistory,
                    parseResult,
                    overlappingDates
            );
            uploadHistory.markDone(parseResult.sheets().size());
            uploadHistoryRepository.save(uploadHistory);
            return toSuccessResponse(
                    uploadHistory.getId(),
                    parseResult.targetPeriod(),
                    parseResult.targetDates(),
                    overlappingDates,
                    false,
                    "NONE",
                    result
            );
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("프로그램 운영기록 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "프로그램 운영기록 업로드 처리에 실패했습니다.");
        }
    }

    @Transactional
    public ProgramUploadResponse decideProgramDuplicate(
            UserPrincipal userPrincipal,
            Long pendingUploadId,
            String decisionValue
    ) {
        Facility facility = extractFacility(userPrincipal);
        UploadHistory pendingUpload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        pendingUploadId,
                        facility.getId(),
                        UploadKind.PROGRAM
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 업로드를 찾을 수 없습니다."));

        if (pendingUpload.getStatus() != UploadStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 처리된 업로드입니다.");
        }

        UploadDuplicateDecision decision = parseDecision(decisionValue);
        PendingProgramUploadPayload payload = uploadPendingDecisionStore
                .get(pendingUploadId, PendingProgramUploadPayload.class)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 시간이 만료되었습니다. 파일을 다시 업로드해 주세요."));

        if (decision == UploadDuplicateDecision.REJECT) {
            pendingUpload.markFailed("사용자가 중복 업로드를 거절했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            return ProgramUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(payload.targetPeriod())
                    .totalDates(payload.targetDates().size())
                    .targetDates(payload.targetDates())
                    .overlappingDates(payload.overlappingDates())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(false)
                    .decisionStatus("REJECTED")
                    .pendingTtlSeconds(null)
                    .totalSheets(payload.sheets().size())
                    .createdProgramCount(payload.sheets().size())
                    .totalParticipantCount(payload.totalParticipantCount())
                    .matchedParticipantCount(0)
                    .unmatchedParticipantCount(0)
                    .build();
        }

        try {
            pendingUpload.markParsing();
            uploadHistoryRepository.save(pendingUpload);

            ProgramWorkbookParser.ProgramParseResult parseResult = payload.toParseResult();
            List<LocalDate> overlappingDates = findOverlappingDates(facility.getId(), parseResult.targetDates());
            UploadProcessingResult result = processParsedSheets(
                    facility,
                    pendingUpload,
                    parseResult,
                    overlappingDates
            );

            pendingUpload.markDone(parseResult.sheets().size());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            return toSuccessResponse(
                    pendingUpload.getId(),
                    parseResult.targetPeriod(),
                    parseResult.targetDates(),
                    overlappingDates,
                    true,
                    "ACCEPTED",
                    result
            );
        } catch (BusinessException e) {
            pendingUpload.markFailed(e.getMessage());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw e;
        } catch (Exception e) {
            pendingUpload.markFailed("프로그램 운영기록 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "프로그램 운영기록 업로드 처리에 실패했습니다.");
        }
    }

    private ProgramUploadResponse toSuccessResponse(
            Long uploadId,
            String targetPeriod,
            List<LocalDate> targetDates,
            List<LocalDate> overlappingDates,
            boolean duplicateDetected,
            String decisionStatus,
            UploadProcessingResult result
    ) {
        return ProgramUploadResponse.builder()
                .uploadId(uploadId)
                .pendingUploadId(null)
                .targetPeriod(targetPeriod)
                .totalDates(targetDates.size())
                .targetDates(toDateStrings(targetDates))
                .overlappingDates(toDateStrings(overlappingDates))
                .duplicateDetected(duplicateDetected)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus(decisionStatus)
                .pendingTtlSeconds(null)
                .totalSheets(result.totalSheets())
                .createdProgramCount(result.createdProgramCount())
                .totalParticipantCount(result.totalParticipantCount())
                .matchedParticipantCount(result.matchedParticipantCount())
                .unmatchedParticipantCount(result.unmatchedParticipantCount())
                .build();
    }

    private UploadProcessingResult processParsedSheets(
            Facility facility,
            UploadHistory uploadHistory,
            ProgramWorkbookParser.ProgramParseResult parseResult,
            List<LocalDate> overlappingDates
    ) {
        Set<LocalDate> overwriteDates = new LinkedHashSet<>(overlappingDates);
        for (LocalDate overwriteDate : overwriteDates) {
            List<Program> existingPrograms = programRepository.findByFacility_IdAndTargetDate(
                    facility.getId(),
                    overwriteDate
            );
            if (!existingPrograms.isEmpty()) {
                List<Long> programIds = existingPrograms.stream()
                        .map(Program::getId)
                        .toList();
                programParticipantRepository.deleteByProgramIds(programIds);
                programPhotoRepository.deleteByProgramIds(programIds);
                programRepository.deleteAllInBatch(existingPrograms);
            }
        }

        int totalParticipantCount = 0;
        int matchedParticipantCount = 0;
        int unmatchedParticipantCount = 0;
        int createdProgramCount = 0;
        Map<String, List<Resident>> residentsByNormalizedName = loadResidentsByNormalizedName(facility.getId());

        for (ProgramWorkbookParser.ProgramParsedSheet parsedSheet : parseResult.sheets()) {
            Program program = programRepository.save(Program.createUploaded(
                    facility,
                    uploadHistory,
                    parsedSheet.targetDate(),
                    parsedSheet.rawData()
            ));
            createdProgramCount++;

            Map<String, List<ProgramWorkbookParser.ProgramParticipantParsedRow>> participantsByName = new LinkedHashMap<>();
            for (ProgramWorkbookParser.ProgramParticipantParsedRow row : parsedSheet.participants()) {
                participantsByName
                        .computeIfAbsent(normalizeName(row.rawResidentName()), key -> new ArrayList<>())
                        .add(row);
            }

            for (List<ProgramWorkbookParser.ProgramParticipantParsedRow> sameNameRows : participantsByName.values()) {
                if (sameNameRows.isEmpty()) {
                    continue;
                }
                String rawResidentName = sameNameRows.getFirst().rawResidentName();
                String normalizedResidentName = normalizeName(rawResidentName);
                List<Resident> candidates = residentsByNormalizedName
                        .getOrDefault(normalizedResidentName, List.of())
                        .stream()
                        .filter(resident -> isActiveResident(resident, parsedSheet.targetDate()))
                        .toList();

                boolean isHomonymGroup = candidates.size() >= 2;
                boolean homonymCountMismatch = isHomonymGroup && candidates.size() != sameNameRows.size();

                for (int i = 0; i < sameNameRows.size(); i++) {
                    ProgramWorkbookParser.ProgramParticipantParsedRow row = sameNameRows.get(i);
                    Resident resident = null;
                    MatchStatus status = MatchStatus.FAILED;

                    if (homonymCountMismatch) {
                        resident = null;
                        status = MatchStatus.FAILED;
                    } else if (candidates.isEmpty()) {
                        resident = null;
                        status = MatchStatus.FAILED;
                    } else if (isHomonymGroup) {
                        resident = candidates.get(i);
                        status = MatchStatus.AUTO_MATCHED;
                    } else {
                        resident = candidates.getFirst();
                        status = MatchStatus.AUTO_MATCHED;
                    }

                    if (resident != null) {
                        matchedParticipantCount++;
                    } else {
                        unmatchedParticipantCount++;
                    }
                    totalParticipantCount++;

                    programParticipantRepository.save(ProgramParticipant.create(
                            program,
                            resident,
                            row.rawResidentName(),
                            row.attended(),
                            status,
                            row.rawData()
                    ));
                }
            }
        }

        return new UploadProcessingResult(
                parseResult.sheets().size(),
                createdProgramCount,
                totalParticipantCount,
                matchedParticipantCount,
                unmatchedParticipantCount
        );
    }

    private Map<String, List<Resident>> loadResidentsByNormalizedName(Long facilityId) {
        Map<String, List<Resident>> residentsByNormalizedName = new LinkedHashMap<>();
        for (Resident resident : residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId)) {
            String normalizedResidentName = normalizeName(resident.getName());
            if (normalizedResidentName.isEmpty()) {
                continue;
            }
            residentsByNormalizedName.computeIfAbsent(normalizedResidentName, ignored -> new ArrayList<>()).add(resident);
        }
        for (List<Resident> residents : residentsByNormalizedName.values()) {
            residents.sort(Comparator.comparing(Resident::getId));
        }
        return residentsByNormalizedName;
    }

    private List<LocalDate> findOverlappingDates(Long facilityId, List<LocalDate> targetDates) {
        if (targetDates == null || targetDates.isEmpty()) {
            return List.of();
        }
        return programRepository.findDistinctTargetDatesIn(facilityId, targetDates);
    }

    private List<String> toDateStrings(List<LocalDate> dates) {
        return dates.stream().map(LocalDate::toString).toList();
    }

    private boolean isActiveResident(Resident resident, LocalDate targetDate) {
        if (resident.getAdmittedAt() != null && resident.getAdmittedAt().isAfter(targetDate)) {
            return false;
        }
        return resident.getDischargedAt() == null || !resident.getDischargedAt().isBefore(targetDate);
    }

    private UploadDuplicateDecision parseDecision(String decisionValue) {
        if (decisionValue == null || decisionValue.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "decision 값이 필요합니다. (ACCEPT 또는 REJECT)");
        }
        try {
            return UploadDuplicateDecision.valueOf(decisionValue.trim().toUpperCase(Locale.ROOT));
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
        String lowerCaseName = originalFilename.toLowerCase(Locale.ROOT);
        if (!lowerCaseName.endsWith(".xls") && !lowerCaseName.endsWith(".xlsx")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "엑셀 파일만 업로드할 수 있습니다.");
        }
    }

    private String normalizeName(String value) {
        if (value == null) {
            return "";
        }
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFKC)
                .replace('\u200b', ' ')
                .replace('\u200c', ' ')
                .replace('\u200d', ' ')
                .replace('\ufeff', ' ')
                .replace('\u00a0', ' ');
        normalized = normalized.replaceAll("\\s+", "");
        return normalized.toLowerCase(Locale.ROOT);
    }

    private record UploadProcessingResult(
            int totalSheets,
            int createdProgramCount,
            int totalParticipantCount,
            int matchedParticipantCount,
            int unmatchedParticipantCount
    ) {
    }

    private record PendingProgramUploadPayload(
            String targetPeriod,
            List<String> targetDates,
            List<String> overlappingDates,
            List<PendingProgramSheet> sheets
    ) {
        static PendingProgramUploadPayload from(
                ProgramWorkbookParser.ProgramParseResult parseResult,
                List<LocalDate> overlappingDates
        ) {
            List<PendingProgramSheet> converted = parseResult.sheets().stream()
                    .map(PendingProgramSheet::from)
                    .toList();
            return new PendingProgramUploadPayload(
                    parseResult.targetPeriod(),
                    parseResult.targetDates().stream().map(LocalDate::toString).toList(),
                    overlappingDates.stream().map(LocalDate::toString).toList(),
                    converted
            );
        }

        int totalParticipantCount() {
            return sheets.stream().mapToInt(sheet -> sheet.participants().size()).sum();
        }

        ProgramWorkbookParser.ProgramParseResult toParseResult() {
            List<ProgramWorkbookParser.ProgramParsedSheet> parsedSheets = sheets.stream()
                    .map(PendingProgramSheet::toParsedSheet)
                    .toList();
            List<LocalDate> parsedTargetDates = targetDates.stream().map(LocalDate::parse).toList();
            return new ProgramWorkbookParser.ProgramParseResult(
                    parsedTargetDates.getFirst(),
                    targetPeriod,
                    parsedTargetDates,
                    parsedSheets
            );
        }
    }

    private record PendingProgramSheet(
            String sheetName,
            String targetDate,
            String programName,
            String programGroup,
            String programType,
            String operatedAt,
            String writer,
            String place,
            String leader,
            String goal,
            String process,
            String evaluation,
            String rawData,
            List<PendingProgramParticipant> participants
    ) {
        static PendingProgramSheet from(ProgramWorkbookParser.ProgramParsedSheet sheet) {
            List<PendingProgramParticipant> converted = sheet.participants().stream()
                    .map(PendingProgramParticipant::from)
                    .toList();
            return new PendingProgramSheet(
                    sheet.sheetName(),
                    sheet.targetDate().toString(),
                    sheet.programName(),
                    sheet.programGroup(),
                    sheet.programType(),
                    sheet.operatedAt(),
                    sheet.writer(),
                    sheet.place(),
                    sheet.leader(),
                    sheet.goal(),
                    sheet.process(),
                    sheet.evaluation(),
                    sheet.rawData(),
                    converted
            );
        }

        ProgramWorkbookParser.ProgramParsedSheet toParsedSheet() {
            List<ProgramWorkbookParser.ProgramParticipantParsedRow> parsedParticipants = participants.stream()
                    .map(PendingProgramParticipant::toParsedRow)
                    .toList();
            return new ProgramWorkbookParser.ProgramParsedSheet(
                    sheetName,
                    LocalDate.parse(targetDate),
                    programName,
                    programGroup,
                    programType,
                    operatedAt,
                    writer,
                    place,
                    leader,
                    goal,
                    process,
                    evaluation,
                    rawData,
                    parsedParticipants
            );
        }
    }

    private record PendingProgramParticipant(
            int excelRowNumber,
            String rawResidentName,
            boolean attended,
            String participationLevel,
            String satisfactionLevel,
            String performanceLevel,
            String specialNote,
            String rawData
    ) {
        static PendingProgramParticipant from(ProgramWorkbookParser.ProgramParticipantParsedRow row) {
            return new PendingProgramParticipant(
                    row.excelRowNumber(),
                    row.rawResidentName(),
                    row.attended(),
                    row.participationLevel(),
                    row.satisfactionLevel(),
                    row.performanceLevel(),
                    row.specialNote(),
                    row.rawData()
            );
        }

        ProgramWorkbookParser.ProgramParticipantParsedRow toParsedRow() {
            return new ProgramWorkbookParser.ProgramParticipantParsedRow(
                    excelRowNumber,
                    rawResidentName,
                    attended,
                    participationLevel,
                    satisfactionLevel,
                    performanceLevel,
                    specialNote,
                    rawData
            );
        }
    }
}
