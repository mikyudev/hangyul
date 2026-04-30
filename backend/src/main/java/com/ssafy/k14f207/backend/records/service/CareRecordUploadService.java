package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.domain.MatchStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryListResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class CareRecordUploadService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX");

    private final UploadHistoryRepository uploadHistoryRepository;
    private final RawRecordRepository rawRecordRepository;
    private final ResidentRepository residentRepository;
    private final GuardianReferenceRepository guardianReferenceRepository;
    private final Repository refinedRecordRepository;
    private final CareRecordWorkbookParser workbookParser;
    private final RefineRequestPublisher refineRequestPublisher;
    private final CareRecordUploadSseService careRecordUploadSseService;
    private final ObjectMapper objectMapper;

    public CareRecordUploadHistoryListResponse listCareRecordUploadHistories() {
        Long facilityId = extractFacilityIdFromAuthentication();
        List<UploadHistory> uploads = uploadHistoryRepository.findByFacilityIdAndKindOrderByUploadedAtDesc(
                facilityId,
                UploadKind.CARE_RECORD
        );

        List<CareRecordUploadHistoryItemResponse> items = uploads.stream()
                .map(upload -> CareRecordUploadHistoryItemResponse.builder()
                        .fileName(upload.getFileName())
                        .status(upload.getStatus().name())
                        .targetPeriod(upload.getTargetPeriod())
                        .residentCount(upload.getResidentCount())
                        .uploadedAt(formatDateTime(upload.getUploadedAt()))
                        .build())
                .toList();

        return CareRecordUploadHistoryListResponse.builder()
                .uploads(items)
                .totalCount(items.size())
                .build();
    }

    public CareRecordUploadDetailResponse getCareRecordUploadHistoryDetail(Long uploadId) {
        Long facilityId = extractFacilityIdFromAuthentication();
        UploadHistory upload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        uploadId,
                        facilityId,
                        UploadKind.CARE_RECORD
                )
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "Upload history not found. uploadId=" + uploadId
                ));

        return CareRecordUploadDetailResponse.builder()
                .fileName(upload.getFileName())
                .status(upload.getStatus().name())
                .targetPeriod(upload.getTargetPeriod())
                .residentCount(upload.getResidentCount())
                .uploadedAt(formatDateTime(upload.getUploadedAt()))
                .build();
    }

    public SseEmitter subscribeCareRecordUploadEvents(Long uploadId) {
        Long facilityId = extractFacilityIdFromAuthentication();
        uploadHistoryRepository.findByIdAndFacilityIdAndKind(uploadId, facilityId, UploadKind.CARE_RECORD)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "Upload history not found. uploadId=" + uploadId
                ));
        return careRecordUploadSseService.subscribe(uploadId);
    }

    public CareRecordUploadResponse uploadCareRecords(MultipartFile file, boolean approveDuplicate) {
        Long facilityId = extractFacilityIdFromAuthentication();
        validateFile(file);

        List<CareRecordParsedSheet> parsedSheets = workbookParser.parse(file);
        LocalDate targetDate = validateAndResolveTargetDate(parsedSheets);
        String targetPeriod = targetDate.toString();

        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facilityId,
                UploadKind.CARE_RECORD,
                targetPeriod
        );

        if (duplicateDetected && !approveDuplicate) {
            return CareRecordUploadResponse.builder()
                    .uploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .approvedDuplicate(false)
                    .processed(false)
                    .totalSheets(parsedSheets.size())
                    .matchedResidentCount(0)
                    .unmatchedResidentCount(0)
                    .createdRawRecordCount(0)
                    .createdRefinedRecordCount(0)
                    .publishedItemCount(0)
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(
                UploadHistory.startCareRecordUpload(facilityId, file.getOriginalFilename(), targetPeriod)
        );
        careRecordUploadSseService.emitUploadAccepted(uploadHistory.getId(), uploadHistory.getFileName());

        try {
            UploadResult uploadResult = saveRecordsAndBuildRefineRequest(facilityId, uploadHistory, parsedSheets);
            if (!uploadResult.refineItems().isEmpty()) {
                refineRequestPublisher.publish(new RefineRequestEnvelope(
                        "req-" + UUID.randomUUID(),
                        uploadResult.refineItems()
                ));
            }
            careRecordUploadSseService.initializeRefineProgress(uploadHistory.getId(), uploadResult.refineItems().size());

            uploadHistory.markDone(parsedSheets.size());
            uploadHistoryRepository.save(uploadHistory);

            return CareRecordUploadResponse.builder()
                    .uploadId(uploadHistory.getId())
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(duplicateDetected)
                    .approvedDuplicate(approveDuplicate)
                    .processed(true)
                    .totalSheets(parsedSheets.size())
                    .matchedResidentCount(uploadResult.matchedResidentCount())
                    .unmatchedResidentCount(uploadResult.unmatchedResidentCount())
                    .createdRawRecordCount(uploadResult.createdRawRecordCount())
                    .createdRefinedRecordCount(uploadResult.createdRefinedRecordCount())
                    .publishedItemCount(uploadResult.refineItems().size())
                    .build();
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            careRecordUploadSseService.emitUploadFailed(uploadHistory.getId(), e.getMessage());
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("건강기록 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            careRecordUploadSseService.emitUploadFailed(uploadHistory.getId(), "건강기록 업로드 처리에 실패했습니다.");
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "건강기록 업로드 처리에 실패했습니다.");
        }
    }

    private UploadResult saveRecordsAndBuildRefineRequest(
            Long facilityId,
            UploadHistory uploadHistory,
            List<CareRecordParsedSheet> parsedSheets
    ) {
        int matched = 0;
        int unmatched = 0;
        int createdRawRecords = 0;
        int createdRefinedRecords = 0;
        List<RefineRequestItem> refineItems = new ArrayList<>();

        for (CareRecordParsedSheet sheet : parsedSheets) {
            Resident resident = residentRepository.findByFacilityIdAndName(facilityId, sheet.residentName()).orElse(null);
            boolean residentMatched = resident != null;
            boolean guardianMatched = residentMatched
                    && guardianReferenceRepository.existsByFacilityIdAndResidentId(facilityId, resident.getId());

            Map<String, Object> rawData = cloneMap(sheet.rawData());
            rawData.put("match", Map.of(
                    "residentMatched", residentMatched,
                    "guardianMatched", guardianMatched
            ));

            MatchStatus matchStatus = residentMatched ? MatchStatus.AUTO_MATCHED : MatchStatus.FAILED;
            String rawDataJson = toJson(rawData);

            RawRecord rawRecord = rawRecordRepository.save(RawRecord.create(
                    facilityId,
                    uploadHistory,
                    resident,
                    sheet.residentName(),
                    sheet.recordDate(),
                    rawDataJson,
                    matchStatus
            ));
            createdRawRecords++;

            if (residentMatched) {
                matched++;

                String fullCurrentJson = toJson(rawData);
                RefinedRecord refinedRecord = refinedRecordRepository.findByResidentIdAndRecordDate(
                                resident.getId(),
                                sheet.recordDate()
                        )
                        .map(existing -> {
                            existing.replaceFromReupload(rawRecord.getId(), fullCurrentJson, fullCurrentJson);
                            return existing;
                        })
                        .orElseGet(() -> RefinedRecord.createDraft(
                                facilityId,
                                rawRecord.getId(),
                                resident,
                                sheet.recordDate(),
                                fullCurrentJson,
                                fullCurrentJson
                        ));
                refinedRecordRepository.save(refinedRecord);
                createdRefinedRecords++;

                refineItems.add(new RefineRequestItem(
                        rawRecord.getId(),
                        facilityId,
                        uploadHistory.getId(),
                        resident.getId(),
                        sheet.recordDate().toString(),
                        buildRefinePayload(rawData)
                ));
            } else {
                unmatched++;
            }
        }

        return new UploadResult(
                matched,
                unmatched,
                createdRawRecords,
                createdRefinedRecords,
                refineItems
        );
    }

    private Map<String, Object> buildRefinePayload(Map<String, Object> rawData) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("specialNotes", extractSpecialNotes(rawData));
        payload.put("rawRecord", rawData);
        return payload;
    }

    private Map<String, String> extractSpecialNotes(Map<String, Object> rawData) {
        Map<String, String> specialNotes = new LinkedHashMap<>();
        Object sectionsObj = rawData.get("sections");
        if (!(sectionsObj instanceof Map<?, ?> sections)) {
            return specialNotes;
        }

        addSpecialNote(sections, "physicalSupport", "physicalSupport", specialNotes);
        addSpecialNote(sections, "cognitiveCommunication", "cognitiveCommunication", specialNotes);
        addSpecialNote(sections, "healthNursing", "healthNursing", specialNotes);
        addSpecialNote(sections, "functionalRecovery", "functionalRecovery", specialNotes);
        return specialNotes;
    }

    private void addSpecialNote(Map<?, ?> sections, String sourceKey, String targetKey, Map<String, String> accumulator) {
        Object sectionObj = sections.get(sourceKey);
        if (!(sectionObj instanceof Map<?, ?> sectionMap)) {
            return;
        }
        Object specialNoteObj = sectionMap.get("specialNote");
        if (specialNoteObj == null) {
            return;
        }
        String note = specialNoteObj.toString().trim();
        if (!note.isEmpty()) {
            accumulator.put(targetKey, note);
        }
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "JSON 변환에 실패했습니다.");
        }
    }

    private Map<String, Object> cloneMap(Map<String, Object> source) {
        return objectMapper.convertValue(source, new TypeReference<>() {
        });
    }

    private LocalDate validateAndResolveTargetDate(List<CareRecordParsedSheet> parsedSheets) {
        LocalDate firstDate = parsedSheets.get(0).recordDate();
        boolean hasDifferentDate = parsedSheets.stream().anyMatch(sheet -> !firstDate.equals(sheet.recordDate()));
        if (hasDifferentDate) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "하루 단위 파일만 업로드할 수 있습니다.");
        }
        return firstDate;
    }

    private String formatDateTime(OffsetDateTime dateTime) {
        if (dateTime == null) {
            return null;
        }
        return dateTime.format(DATE_TIME_FORMATTER);
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 파일이 비어 있습니다.");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "파일명을 확인할 수 없습니다.");
        }
        String lowerCaseName = originalFilename.toLowerCase();
        if (!lowerCaseName.endsWith(".xls") && !lowerCaseName.endsWith(".xlsx")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "엑셀 파일만 업로드할 수 있습니다.");
        }
    }

    private Long extractFacilityIdFromAuthentication() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal) {
            return userPrincipal.getId();
        }

        if (principal instanceof String principalString && !"anonymousUser".equalsIgnoreCase(principalString)) {
            try {
                return Long.parseLong(principalString);
            } catch (NumberFormatException ignored) {
                // fall-through
            }
        }

        throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 식별 정보를 확인할 수 없습니다.");
    }

    private record UploadResult(
            int matchedResidentCount,
            int unmatchedResidentCount,
            int createdRawRecordCount,
            int createdRefinedRecordCount,
            List<RefineRequestItem> refineItems
    ) {
    }
}
