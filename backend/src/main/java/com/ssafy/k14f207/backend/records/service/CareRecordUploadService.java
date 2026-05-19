package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MatchStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.domain.UploadStatus;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryListResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class CareRecordUploadService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX");
    private static final Pattern WHITESPACE_PATTERN = Pattern.compile("\\s+");
    private static final Pattern NAME_TRAILING_TITLE_PATTERN = Pattern.compile("(?:\\s*(?:어르신|님|씨))?");
    private static final String RESIDENT_NAME_BOUNDARY_CLASS = "\\p{IsHangul}A-Za-z0-9";
    private static final String SELF_RESIDENT_TOKEN = "어르신";
    private static final String OTHER_RESIDENT_TOKEN = "다른 어르신";

    private static final String HEALTH_BUNDLE_KEY = "healthBundle";
    private static final String ACTIVITY_BUNDLE_KEY = "activityBundle";

    private final UploadHistoryRepository uploadHistoryRepository;
    private final RawRecordRepository rawRecordRepository;
    private final ResidentRepository residentRepository;
    private final GuardianReferenceRepository guardianReferenceRepository;
    private final FacilityRepository facilityRepository;
    private final Repository refinedRecordRepository;
    private final CareRecordWorkbookParser workbookParser;
    private final RefineRequestPublisher refineRequestPublisher;
    private final CareRecordUploadSseService careRecordUploadSseService;
    private final ObjectMapper objectMapper;
    private final UploadPendingDecisionStore uploadPendingDecisionStore;

    public CareRecordUploadHistoryListResponse listCareRecordUploadHistories(UserPrincipal userPrincipal) {
        Long facilityId = extractFacilityId(userPrincipal);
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

    public CareRecordUploadDetailResponse getCareRecordUploadHistoryDetail(UserPrincipal userPrincipal, Long uploadId) {
        Long facilityId = extractFacilityId(userPrincipal);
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

    public SseEmitter subscribeCareRecordUploadEvents(UserPrincipal userPrincipal, Long uploadId) {
        Long facilityId = extractFacilityId(userPrincipal);
        uploadHistoryRepository.findByIdAndFacilityIdAndKind(uploadId, facilityId, UploadKind.CARE_RECORD)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "Upload history not found. uploadId=" + uploadId
                ));
        return careRecordUploadSseService.subscribe(uploadId);
    }

    public CareRecordUploadResponse uploadCareRecords(
            UserPrincipal userPrincipal,
            MultipartFile file,
            String targetDate
    ) {
        Long facilityId = extractFacilityId(userPrincipal);
        validateFile(file);
        LocalDate selectedDate = parseTargetDate(targetDate);

        List<CareRecordParsedSheet> parsedSheets = workbookParser.parse(file, selectedDate);
        String targetPeriod = selectedDate.toString();

        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facilityId,
                UploadKind.CARE_RECORD,
                targetPeriod
        );

        if (duplicateDetected) {
            UploadHistory pendingUpload = uploadHistoryRepository.save(UploadHistory.startPendingDuplicateUpload(
                    facilityId,
                    UploadKind.CARE_RECORD,
                    file.getOriginalFilename(),
                    targetPeriod
            ));
            uploadPendingDecisionStore.save(pendingUpload.getId(), PendingCareUploadPayload.from(parsedSheets));

            return CareRecordUploadResponse.builder()
                    .uploadId(null)
                    .pendingUploadId(pendingUpload.getId())
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(true)
                    .decisionStatus("PENDING")
                    .pendingTtlSeconds(uploadPendingDecisionStore.pendingTtlSeconds())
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
                    .pendingUploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(false)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("NONE")
                    .pendingTtlSeconds(null)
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

    public CareRecordUploadResponse decideCareRecordDuplicate(
            UserPrincipal userPrincipal,
            Long pendingUploadId,
            String decisionValue
    ) {
        Long facilityId = extractFacilityId(userPrincipal);
        UploadHistory pendingUpload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        pendingUploadId,
                        facilityId,
                        UploadKind.CARE_RECORD
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 업로드를 찾을 수 없습니다."));

        if (pendingUpload.getStatus() != UploadStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 처리된 업로드입니다.");
        }

        UploadDuplicateDecision decision = parseDecision(decisionValue);
        PendingCareUploadPayload payload = uploadPendingDecisionStore
                .get(pendingUploadId, PendingCareUploadPayload.class)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 시간이 만료되었습니다. 파일을 다시 업로드해 주세요."));

        if (decision == UploadDuplicateDecision.REJECT) {
            pendingUpload.markFailed("사용자가 중복 업로드를 거절했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            careRecordUploadSseService.emitUploadFailed(pendingUpload.getId(), "사용자가 중복 업로드를 거절했습니다.");

            return CareRecordUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(false)
                    .decisionStatus("REJECTED")
                    .pendingTtlSeconds(null)
                    .totalSheets(payload.totalSheets())
                    .matchedResidentCount(0)
                    .unmatchedResidentCount(0)
                    .createdRawRecordCount(0)
                    .createdRefinedRecordCount(0)
                    .publishedItemCount(0)
                    .build();
        }

        try {
            pendingUpload.markParsing();
            uploadHistoryRepository.save(pendingUpload);
            careRecordUploadSseService.emitUploadAccepted(pendingUpload.getId(), pendingUpload.getFileName());

            List<CareRecordParsedSheet> parsedSheets = payload.toParsedSheets();
            UploadResult uploadResult = saveRecordsAndBuildRefineRequest(facilityId, pendingUpload, parsedSheets);
            if (!uploadResult.refineItems().isEmpty()) {
                refineRequestPublisher.publish(new RefineRequestEnvelope(
                        "req-" + UUID.randomUUID(),
                        uploadResult.refineItems()
                ));
            }
            careRecordUploadSseService.initializeRefineProgress(pendingUpload.getId(), uploadResult.refineItems().size());

            pendingUpload.markDone(payload.totalSheets());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return CareRecordUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("ACCEPTED")
                    .pendingTtlSeconds(null)
                    .totalSheets(payload.totalSheets())
                    .matchedResidentCount(uploadResult.matchedResidentCount())
                    .unmatchedResidentCount(uploadResult.unmatchedResidentCount())
                    .createdRawRecordCount(uploadResult.createdRawRecordCount())
                    .createdRefinedRecordCount(uploadResult.createdRefinedRecordCount())
                    .publishedItemCount(uploadResult.refineItems().size())
                    .build();
        } catch (BusinessException e) {
            pendingUpload.markFailed(e.getMessage());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            careRecordUploadSseService.emitUploadFailed(pendingUpload.getId(), e.getMessage());
            throw e;
        } catch (Exception e) {
            pendingUpload.markFailed("건강기록 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            careRecordUploadSseService.emitUploadFailed(pendingUpload.getId(), "건강기록 업로드 처리에 실패했습니다.");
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
        List<Resident> facilityResidents = residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId);
        Map<String, List<Resident>> residentsByName = loadResidentsByName(facilityResidents, parsedSheets);
        Set<String> facilityResidentNames = extractResidentNames(facilityResidents);
        Set<Long> residentIdsWithGuardian = loadResidentIdsWithGuardian(facilityId, flattenResidents(residentsByName.values()));

        for (CareRecordParsedSheet sheet : parsedSheets) {
            Resident resident = resolveResidentForSheet(sheet, residentsByName);
            boolean residentMatched = resident != null;
            boolean guardianMatched = residentMatched
                    && residentIdsWithGuardian.contains(resident.getId());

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
                        buildRefinePayload(rawData, resident.getName(), sheet.residentName(), facilityResidentNames)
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

    private Map<String, List<Resident>> loadResidentsByName(
            Collection<Resident> facilityResidents,
            Collection<CareRecordParsedSheet> parsedSheets
    ) {
        Set<String> residentNameKeys = new LinkedHashSet<>();
        for (CareRecordParsedSheet sheet : parsedSheets) {
            String residentNameKey = normalizeResidentNameKey(sheet.residentName());
            if (!residentNameKey.isEmpty()) {
                residentNameKeys.add(residentNameKey);
            }
        }
        if (residentNameKeys.isEmpty()) {
            return Map.of();
        }

        Map<String, List<Resident>> residentsByName = new LinkedHashMap<>();
        for (Resident resident : facilityResidents) {
            String residentNameKey = normalizeResidentNameKey(resident.getName());
            if (residentNameKey.isEmpty() || !residentNameKeys.contains(residentNameKey)) {
                continue;
            }
            residentsByName.computeIfAbsent(residentNameKey, ignored -> new ArrayList<>()).add(resident);
        }
        for (List<Resident> candidates : residentsByName.values()) {
            candidates.sort(Comparator.comparing(Resident::getId));
        }
        return residentsByName;
    }

    private List<Resident> flattenResidents(Collection<List<Resident>> groupedResidents) {
        List<Resident> residents = new ArrayList<>();
        for (List<Resident> group : groupedResidents) {
            residents.addAll(group);
        }
        return residents;
    }

    private Resident resolveResidentForSheet(
            CareRecordParsedSheet sheet,
            Map<String, List<Resident>> residentsByName
    ) {
        String residentNameKey = normalizeResidentNameKey(sheet.residentName());
        List<Resident> candidates = residentsByName.get(residentNameKey);
        if (candidates == null || candidates.isEmpty()) {
            return null;
        }

        LocalDate residentBirthDate = extractRawResidentBirthDate(sheet.rawData());
        if (residentBirthDate != null) {
            List<Resident> birthDateMatched = new ArrayList<>();
            for (Resident candidate : candidates) {
                if (residentBirthDate.equals(candidate.getBirthDate())) {
                    birthDateMatched.add(candidate);
                }
            }
            if (birthDateMatched.size() == 1) {
                return birthDateMatched.getFirst();
            }
            if (birthDateMatched.size() > 1) {
                return resolveResidentByRoom(sheet.rawData(), birthDateMatched);
            }
            return null;
        }

        if (candidates.size() == 1) {
            return candidates.getFirst();
        }
        return resolveResidentByRoom(sheet.rawData(), candidates);
    }

    private Set<Long> loadResidentIdsWithGuardian(Long facilityId, Collection<Resident> residents) {
        Set<Long> residentIds = new LinkedHashSet<>();
        for (Resident resident : residents) {
            residentIds.add(resident.getId());
        }
        if (residentIds.isEmpty()) {
            return Set.of();
        }
        return new LinkedHashSet<>(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(
                facilityId,
                residentIds
        ));
    }

    private Set<String> extractResidentNames(Collection<Resident> residents) {
        Set<String> names = new LinkedHashSet<>();
        for (Resident resident : residents) {
            if (resident == null || resident.getName() == null) {
                continue;
            }
            String name = resident.getName().trim();
            if (!name.isEmpty()) {
                names.add(name);
            }
        }
        return names;
    }

    private Map<String, Object> buildRefinePayload(
            Map<String, Object> rawData,
            String residentName,
            String rawResidentName,
            Set<String> facilityResidentNames
    ) {
        Map<String, Object> payload = new LinkedHashMap<>();
        Map<String, String> specialNotes = extractSpecialNotes(rawData);
        Map<String, String> sanitizedSpecialNotes = sanitizeSpecialNotesForLlm(
                specialNotes,
                residentName,
                rawResidentName,
                facilityResidentNames
        );
        payload.put("specialNotes", buildBundledSpecialNotesForLlm(sanitizedSpecialNotes));
        return payload;
    }

    private Map<String, String> buildBundledSpecialNotesForLlm(Map<String, String> specialNotes) {
        Map<String, String> bundled = new LinkedHashMap<>();

        String healthBundle = combineSpecialNotes(
                specialNotes.get("healthNursing"),
                specialNotes.get("cognitiveCommunication")
        );
        if (!healthBundle.isBlank()) {
            bundled.put(HEALTH_BUNDLE_KEY, healthBundle);
        }

        String activityBundle = combineSpecialNotes(
                specialNotes.get("physicalSupport"),
                specialNotes.get("functionalRecovery")
        );
        if (!activityBundle.isBlank()) {
            bundled.put(ACTIVITY_BUNDLE_KEY, activityBundle);
        }
        return bundled;
    }

    private String combineSpecialNotes(String first, String second) {
        String left = first == null ? "" : first.trim();
        String right = second == null ? "" : second.trim();
        if (left.isBlank()) {
            return right;
        }
        if (right.isBlank()) {
            return left;
        }
        if (left.equals(right)) {
            return left;
        }
        return left + " " + right;
    }

    private Map<String, String> sanitizeSpecialNotesForLlm(
            Map<String, String> specialNotes,
            String residentName,
            String rawResidentName,
            Set<String> facilityResidentNames
    ) {
        if (specialNotes.isEmpty()) {
            return specialNotes;
        }

        List<String> selfNames = resolveSelfNames(residentName, rawResidentName);
        Set<String> selfKeys = new LinkedHashSet<>();
        for (String selfName : selfNames) {
            String key = normalizeResidentNameKey(selfName);
            if (!key.isEmpty()) {
                selfKeys.add(key);
            }
        }

        List<String> otherNames = new ArrayList<>();
        for (String name : facilityResidentNames) {
            String key = normalizeResidentNameKey(name);
            if (key.isEmpty() || selfKeys.contains(key)) {
                continue;
            }
            otherNames.add(name);
        }

        selfNames.sort((a, b) -> Integer.compare(normalizeResidentNameKey(b).length(), normalizeResidentNameKey(a).length()));
        otherNames.sort((a, b) -> Integer.compare(normalizeResidentNameKey(b).length(), normalizeResidentNameKey(a).length()));

        Map<String, String> sanitized = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : specialNotes.entrySet()) {
            String note = entry.getValue();
            String replaced = replaceResidentNames(note, selfNames, SELF_RESIDENT_TOKEN);
            replaced = replaceResidentNames(replaced, otherNames, OTHER_RESIDENT_TOKEN);
            sanitized.put(entry.getKey(), replaced);
        }
        return sanitized;
    }

    private List<String> resolveSelfNames(String residentName, String rawResidentName) {
        List<String> names = new ArrayList<>();
        addNameIfPresent(names, residentName);
        addNameIfPresent(names, rawResidentName);
        return names;
    }

    private void addNameIfPresent(List<String> names, String name) {
        if (name == null) {
            return;
        }
        String trimmed = name.trim();
        if (trimmed.isEmpty()) {
            return;
        }
        String normalized = normalizeResidentNameKey(trimmed);
        boolean exists = names.stream().anyMatch(existing -> normalizeResidentNameKey(existing).equals(normalized));
        if (!exists) {
            names.add(trimmed);
        }
    }

    private String replaceResidentNames(String text, List<String> residentNames, String replacement) {
        String replaced = text;
        for (String residentName : residentNames) {
            String normalized = normalizeResidentNameKey(residentName);
            if (normalized.isEmpty()) {
                continue;
            }
            Pattern pattern = buildResidentNamePattern(normalized);
            replaced = pattern.matcher(replaced).replaceAll(replacement);
        }
        return replaced;
    }

    private Pattern buildResidentNamePattern(String normalizedResidentName) {
        StringBuilder namePattern = new StringBuilder();
        for (int i = 0; i < normalizedResidentName.length(); i++) {
            if (i > 0) {
                namePattern.append("\\s*");
            }
            namePattern.append(Pattern.quote(String.valueOf(normalizedResidentName.charAt(i))));
        }

        String regex = "(?<![" + RESIDENT_NAME_BOUNDARY_CLASS + "])"
                + namePattern
                + NAME_TRAILING_TITLE_PATTERN.pattern();
        return Pattern.compile(regex, Pattern.CASE_INSENSITIVE);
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

    private LocalDate extractRawResidentBirthDate(Map<String, Object> rawData) {
        if (rawData == null) {
            return null;
        }
        Object residentObj = rawData.get("resident");
        if (!(residentObj instanceof Map<?, ?> residentMap)) {
            return null;
        }
        Object birthDateObj = residentMap.get("birthDate");
        if (birthDateObj == null) {
            return null;
        }
        return parseBirthDateText(birthDateObj.toString());
    }

    private Resident resolveResidentByRoom(Map<String, Object> rawData, List<Resident> candidates) {
        String roomKey = extractRawResidentRoomKey(rawData);
        if (roomKey == null) {
            return null;
        }

        List<Resident> roomMatched = new ArrayList<>();
        for (Resident candidate : candidates) {
            String candidateRoomKey = normalizeRoomKey(candidate.getRoom());
            if (candidateRoomKey != null && candidateRoomKey.equals(roomKey)) {
                roomMatched.add(candidate);
            }
        }
        return roomMatched.size() == 1 ? roomMatched.getFirst() : null;
    }

    private String extractRawResidentRoomKey(Map<String, Object> rawData) {
        if (rawData == null) {
            return null;
        }
        Object residentObj = rawData.get("resident");
        if (!(residentObj instanceof Map<?, ?> residentMap)) {
            return null;
        }
        return normalizeRoomKey(residentMap.get("room"));
    }

    private LocalDate parseBirthDateText(String rawBirthDate) {
        String normalized = normalizeBirthDateText(rawBirthDate);
        if (normalized == null) {
            return null;
        }
        try {
            return LocalDate.parse(normalized);
        } catch (DateTimeParseException ignored) {
            return null;
        }
    }

    private String normalizeBirthDateText(String rawBirthDate) {
        if (rawBirthDate == null) {
            return null;
        }
        String compact = rawBirthDate.trim().replace(" ", "");
        if (compact.isEmpty()) {
            return null;
        }

        if (compact.matches("\\d{8}")) {
            return compact.substring(0, 4) + "-" + compact.substring(4, 6) + "-" + compact.substring(6, 8);
        }

        String dashed = compact.replace('.', '-').replace('/', '-');
        if (!dashed.matches("\\d{4}-\\d{1,2}-\\d{1,2}")) {
            return null;
        }

        String[] parts = dashed.split("-");
        return String.format("%s-%02d-%02d", parts[0], Integer.parseInt(parts[1]), Integer.parseInt(parts[2]));
    }

    private String normalizeResidentNameKey(String rawName) {
        if (rawName == null) {
            return "";
        }
        String normalized = Normalizer.normalize(rawName, Normalizer.Form.NFKC);
        normalized = removeZeroWidthCharacters(normalized);
        normalized = WHITESPACE_PATTERN.matcher(normalized.trim()).replaceAll("");
        if (normalized.isEmpty()) {
            return "";
        }
        return normalized.toLowerCase(Locale.ROOT);
    }

    private String normalizeRoomKey(Object rawRoom) {
        if (rawRoom == null) {
            return null;
        }
        String normalized = Normalizer.normalize(rawRoom.toString(), Normalizer.Form.NFKC);
        normalized = removeZeroWidthCharacters(normalized);
        normalized = WHITESPACE_PATTERN.matcher(normalized.trim()).replaceAll("");
        if (normalized.isEmpty()) {
            return null;
        }
        return normalized.toUpperCase(Locale.ROOT);
    }

    private String removeZeroWidthCharacters(String value) {
        return value
                .replace("\u200B", "")
                .replace("\u200C", "")
                .replace("\u200D", "")
                .replace("\uFEFF", "");
    }

    private LocalDate parseTargetDate(String targetDate) {
        if (targetDate == null || targetDate.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "targetDate 형식은 YYYY-MM-DD 이어야 합니다.");
        }
        try {
            return LocalDate.parse(targetDate);
        } catch (DateTimeParseException e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "targetDate 형식은 YYYY-MM-DD 이어야 합니다.");
        }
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

    private Long extractFacilityId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 식별 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."))
                .getId();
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

    private record UploadResult(
            int matchedResidentCount,
            int unmatchedResidentCount,
            int createdRawRecordCount,
            int createdRefinedRecordCount,
            List<RefineRequestItem> refineItems
    ) {
    }

    private record PendingCareUploadPayload(
            int totalSheets,
            List<PendingCareSheet> sheets
    ) {
        static PendingCareUploadPayload from(List<CareRecordParsedSheet> parsedSheets) {
            List<PendingCareSheet> converted = parsedSheets.stream()
                    .map(PendingCareSheet::from)
                    .toList();
            return new PendingCareUploadPayload(parsedSheets.size(), converted);
        }

        List<CareRecordParsedSheet> toParsedSheets() {
            return sheets.stream().map(PendingCareSheet::toParsedSheet).toList();
        }
    }

    private record PendingCareSheet(
            int sheetIndex,
            String sheetName,
            String residentName,
            String recordDate,
            Map<String, Object> rawData
    ) {
        static PendingCareSheet from(CareRecordParsedSheet sheet) {
            return new PendingCareSheet(
                    sheet.sheetIndex(),
                    sheet.sheetName(),
                    sheet.residentName(),
                    sheet.recordDate() == null ? null : sheet.recordDate().toString(),
                    sheet.rawData()
            );
        }

        CareRecordParsedSheet toParsedSheet() {
            return new CareRecordParsedSheet(
                    sheetIndex,
                    sheetName,
                    residentName,
                    LocalDate.parse(recordDate),
                    rawData
            );
        }
    }
}
