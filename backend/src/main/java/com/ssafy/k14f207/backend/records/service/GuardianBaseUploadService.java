package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityGuardianRepository;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.domain.UploadStatus;
import com.ssafy.k14f207.backend.records.dto.response.GuardianBaseUploadResponse;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class GuardianBaseUploadService {

    private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

    private final FacilityRepository facilityRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final ResidentRepository residentRepository;
    private final GuardianRepository guardianRepository;
    private final FacilityGuardianRepository facilityGuardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final AppNotificationRepository appNotificationRepository;
    private final GuardianBaseWorkbookParser guardianBaseWorkbookParser;
    private final UploadPendingDecisionStore uploadPendingDecisionStore;

    @Transactional
    public GuardianBaseUploadResponse uploadGuardianBase(
            UserPrincipal userPrincipal,
            MultipartFile file
    ) {
        Facility facility = extractFacility(userPrincipal);
        validateFile(file);

        GuardianBaseWorkbookParser.GuardianBaseParseResult parseResult = guardianBaseWorkbookParser.parse(file);
        String targetPeriod = LocalDate.now(SEOUL_ZONE).toString();
        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facility.getId(),
                UploadKind.GUARDIAN_BASE,
                targetPeriod
        );

        if (duplicateDetected) {
            UploadHistory pendingUpload = uploadHistoryRepository.save(UploadHistory.startPendingDuplicateUpload(
                    facility.getId(),
                    UploadKind.GUARDIAN_BASE,
                    file.getOriginalFilename(),
                    targetPeriod
            ));

            uploadPendingDecisionStore.save(pendingUpload.getId(), PendingGuardianUploadPayload.from(parseResult));

            return GuardianBaseUploadResponse.builder()
                    .uploadId(null)
                    .pendingUploadId(pendingUpload.getId())
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(true)
                    .decisionStatus("PENDING")
                    .pendingTtlSeconds(uploadPendingDecisionStore.pendingTtlSeconds())
                    .totalRows(parseResult.rows().size())
                    .totalGuardianSlots(parseResult.totalGuardianSlots())
                    .createdGuardianCount(0)
                    .existingGuardianCount(0)
                    .linkedFacilityGuardianCount(0)
                    .linkedResidentGuardianCount(0)
                    .unmatchedResidentCount(0)
                    .skippedGuardianSlotCount(parseResult.skippedGuardianSlotCount())
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(UploadHistory.startUpload(
                facility.getId(),
                UploadKind.GUARDIAN_BASE,
                file.getOriginalFilename(),
                targetPeriod
        ));

        try {
            GuardianProcessResult processResult = processRows(facility, parseResult.rows());

            uploadHistory.markDone(parseResult.rows().size());
            uploadHistoryRepository.save(uploadHistory);

            return GuardianBaseUploadResponse.builder()
                    .uploadId(uploadHistory.getId())
                    .pendingUploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(false)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("NONE")
                    .pendingTtlSeconds(null)
                    .totalRows(parseResult.rows().size())
                    .totalGuardianSlots(parseResult.totalGuardianSlots())
                    .createdGuardianCount(processResult.createdGuardianCount())
                    .existingGuardianCount(processResult.updatedGuardianCount())
                    .linkedFacilityGuardianCount(processResult.linkedFacilityGuardianCount())
                    .linkedResidentGuardianCount(processResult.linkedResidentGuardianCount())
                    .unmatchedResidentCount(processResult.unmatchedResidentCount())
                    .skippedGuardianSlotCount(parseResult.skippedGuardianSlotCount())
                    .build();
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("보호자 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "보호자 기본정보 업로드 처리에 실패했습니다.");
        }
    }

    @Transactional
    public GuardianBaseUploadResponse decideGuardianBaseDuplicate(
            UserPrincipal userPrincipal,
            Long pendingUploadId,
            String decisionValue
    ) {
        Facility facility = extractFacility(userPrincipal);
        UploadHistory pendingUpload = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                        pendingUploadId,
                        facility.getId(),
                        UploadKind.GUARDIAN_BASE
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 업로드를 찾을 수 없습니다."));

        if (pendingUpload.getStatus() != UploadStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 처리된 업로드입니다.");
        }

        UploadDuplicateDecision decision = parseDecision(decisionValue);
        PendingGuardianUploadPayload payload = uploadPendingDecisionStore
                .get(pendingUploadId, PendingGuardianUploadPayload.class)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "중복 확인 대기 시간이 만료되었습니다. 파일을 다시 업로드해 주세요."));

        if (decision == UploadDuplicateDecision.REJECT) {
            pendingUpload.markFailed("사용자가 중복 업로드를 거절했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return GuardianBaseUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(false)
                    .requiresDecision(false)
                    .decisionStatus("REJECTED")
                    .pendingTtlSeconds(null)
                    .totalRows(payload.totalRows())
                    .totalGuardianSlots(payload.totalGuardianSlots())
                    .createdGuardianCount(0)
                    .existingGuardianCount(0)
                    .linkedFacilityGuardianCount(0)
                    .linkedResidentGuardianCount(0)
                    .unmatchedResidentCount(0)
                    .skippedGuardianSlotCount(payload.skippedGuardianSlotCount())
                    .build();
        }

        try {
            pendingUpload.markParsing();
            uploadHistoryRepository.save(pendingUpload);

            GuardianProcessResult processResult = processRows(facility, payload.toParsedRows());
            pendingUpload.markDone(payload.totalRows());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);

            return GuardianBaseUploadResponse.builder()
                    .uploadId(pendingUpload.getId())
                    .pendingUploadId(null)
                    .targetPeriod(pendingUpload.getTargetPeriod())
                    .duplicateDetected(true)
                    .processed(true)
                    .requiresDecision(false)
                    .decisionStatus("ACCEPTED")
                    .pendingTtlSeconds(null)
                    .totalRows(payload.totalRows())
                    .totalGuardianSlots(payload.totalGuardianSlots())
                    .createdGuardianCount(processResult.createdGuardianCount())
                    .existingGuardianCount(processResult.updatedGuardianCount())
                    .linkedFacilityGuardianCount(processResult.linkedFacilityGuardianCount())
                    .linkedResidentGuardianCount(processResult.linkedResidentGuardianCount())
                    .unmatchedResidentCount(processResult.unmatchedResidentCount())
                    .skippedGuardianSlotCount(payload.skippedGuardianSlotCount())
                    .build();
        } catch (BusinessException e) {
            pendingUpload.markFailed(e.getMessage());
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw e;
        } catch (Exception e) {
            pendingUpload.markFailed("보호자 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(pendingUpload);
            uploadPendingDecisionStore.delete(pendingUploadId);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "보호자 기본정보 업로드 처리에 실패했습니다.");
        }
    }

    private GuardianProcessResult processRows(
            Facility facility,
            List<GuardianBaseWorkbookParser.GuardianBaseParsedRow> rows
    ) {
        Long facilityId = facility.getId();
        List<Resident> facilityResidents = residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId);
        Map<String, Resident> residentByKey = facilityResidents.stream()
                .collect(java.util.stream.Collectors.toMap(
                        resident -> toResidentKey(resident.getName(), resident.getBirthDate()),
                        resident -> resident,
                        (left, right) -> right
                ));
        List<Long> facilityResidentIds = facilityResidents.stream().map(Resident::getId).toList();

        List<FacilityGuardian> existingFacilityLinks = facilityGuardianRepository.findByFacility_Id(facilityId);
        Map<String, Guardian> existingGuardianByPhone = existingFacilityLinks.stream()
                .collect(java.util.stream.Collectors.toMap(
                        link -> normalizeGuardianPhone(link.getGuardian().getPhone()),
                        FacilityGuardian::getGuardian,
                        (left, right) -> right
                ));
        Set<Long> existingFacilityGuardianIds = existingFacilityLinks.stream()
                .map(link -> link.getGuardian().getId())
                .collect(java.util.stream.Collectors.toSet());

        Map<String, DesiredGuardian> desiredGuardianByPhone = new LinkedHashMap<>();
        List<DesiredResidentGuardianLink> desiredLinks = new ArrayList<>();
        int unmatchedResidentCount = 0;

        for (GuardianBaseWorkbookParser.GuardianBaseParsedRow row : rows) {
            Resident resident = residentByKey.get(toResidentKey(row.residentName(), row.residentBirthDate()));

            for (GuardianBaseWorkbookParser.GuardianSlot slot : row.slots()) {
                String normalizedPhone = normalizeGuardianPhone(slot.phone());
                if (normalizedPhone.isBlank()) {
                    continue;
                }

                desiredGuardianByPhone.put(normalizedPhone, new DesiredGuardian(slot.guardianName(), normalizedPhone));

                if (resident == null) {
                    unmatchedResidentCount++;
                    continue;
                }

                desiredLinks.add(new DesiredResidentGuardianLink(
                        resident.getId(),
                        normalizedPhone,
                        slot.relationship()
                ));
            }
        }

        int createdGuardianCount = 0;
        int updatedGuardianCount = 0;
        int linkedFacilityGuardianCount = 0;

        Map<String, Guardian> resolvedGuardianByPhone = new HashMap<>();
        for (DesiredGuardian desiredGuardian : desiredGuardianByPhone.values()) {
            Guardian existingGuardian = existingGuardianByPhone.get(desiredGuardian.phone());
            if (existingGuardian == null) {
                Guardian createdGuardian = guardianRepository.save(Guardian.createForBaseUpload(
                        desiredGuardian.name(),
                        null,
                        desiredGuardian.phone()
                ));
                facilityGuardianRepository.save(FacilityGuardian.link(facility, createdGuardian));
                resolvedGuardianByPhone.put(desiredGuardian.phone(), createdGuardian);
                createdGuardianCount++;
                linkedFacilityGuardianCount++;
            } else {
                existingGuardian.overwriteFromBaseUpload(desiredGuardian.name(), desiredGuardian.phone());
                resolvedGuardianByPhone.put(desiredGuardian.phone(), existingGuardian);
                updatedGuardianCount++;
            }
        }

        Set<Long> desiredGuardianIds = resolvedGuardianByPhone.values().stream()
                .map(Guardian::getId)
                .collect(java.util.stream.Collectors.toSet());
        Set<Long> scopedGuardianIds = new HashSet<>(existingFacilityGuardianIds);
        scopedGuardianIds.addAll(desiredGuardianIds);

        List<ResidentGuardian> existingResidentGuardiansInScope;
        if (facilityResidentIds.isEmpty() || scopedGuardianIds.isEmpty()) {
            existingResidentGuardiansInScope = List.of();
        } else {
            existingResidentGuardiansInScope = residentGuardianRepository.findByResidentIdIn(facilityResidentIds).stream()
                    .filter(link -> scopedGuardianIds.contains(link.getGuardianId()))
                    .toList();
        }

        Map<String, ResidentGuardian> existingLinkByKey = existingResidentGuardiansInScope.stream()
                .collect(java.util.stream.Collectors.toMap(
                        link -> residentGuardianKey(link.getResidentId(), link.getGuardianId()),
                        link -> link,
                        (left, right) -> right
                ));

        List<DesiredResidentGuardianLink> dedupedDesiredLinks = dedupeDesiredLinks(desiredLinks);

        int linkedResidentGuardianCount = 0;
        Set<String> desiredLinkKeys = new HashSet<>();
        for (DesiredResidentGuardianLink desiredLink : dedupedDesiredLinks) {
            Guardian guardian = resolvedGuardianByPhone.get(desiredLink.guardianPhone());
            if (guardian == null) {
                continue;
            }

            String linkKey = residentGuardianKey(desiredLink.residentId(), guardian.getId());
            desiredLinkKeys.add(linkKey);

            ResidentGuardian existingLink = existingLinkByKey.get(linkKey);
            if (existingLink == null) {
                ResidentGuardian createdLink = residentGuardianRepository.save(ResidentGuardian.createPending(
                        desiredLink.residentId(),
                        guardian.getId(),
                        normalizeRelationship(desiredLink.relationship())
                ));
                // Prevent duplicate insert attempts within a single upload request.
                existingLinkByKey.put(linkKey, createdLink);
                linkedResidentGuardianCount++;
            } else {
                String nextRelationship = normalizeRelationship(desiredLink.relationship());
                if (nextRelationship != null) {
                    existingLink.updateRelationship(nextRelationship);
                }
            }
        }

        List<ResidentGuardian> linksToDelete = existingResidentGuardiansInScope.stream()
                .filter(link -> !desiredLinkKeys.contains(residentGuardianKey(link.getResidentId(), link.getGuardianId())))
                .toList();
        if (!linksToDelete.isEmpty()) {
            residentGuardianRepository.deleteAllInBatch(linksToDelete);
        }

        Set<Long> guardianIdsToRemoveFromFacility = new HashSet<>(existingFacilityGuardianIds);
        guardianIdsToRemoveFromFacility.removeAll(desiredGuardianIds);

        if (!guardianIdsToRemoveFromFacility.isEmpty()) {
            if (!facilityResidentIds.isEmpty()) {
                residentGuardianRepository.deleteByResidentIdInAndGuardianIdIn(facilityResidentIds, guardianIdsToRemoveFromFacility);
            }
            facilityGuardianRepository.deleteByFacility_IdAndGuardian_IdIn(facilityId, guardianIdsToRemoveFromFacility);

            for (Long guardianId : guardianIdsToRemoveFromFacility) {
                if (facilityGuardianRepository.countByGuardian_Id(guardianId) == 0) {
                    appNotificationRepository.deleteByGuardian_Id(guardianId);
                    residentGuardianRepository.deleteByGuardianId(guardianId);
                    guardianRepository.deleteById(guardianId);
                }
            }
        }

        return new GuardianProcessResult(
                createdGuardianCount,
                updatedGuardianCount,
                linkedFacilityGuardianCount,
                linkedResidentGuardianCount,
                unmatchedResidentCount
        );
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

    private String toResidentKey(String residentName, LocalDate birthDate) {
        String normalizedName = normalizeResidentNameKey(residentName);
        String normalizedBirthDate = birthDate == null ? "" : birthDate.toString();
        return normalizedName + "|" + normalizedBirthDate;
    }

    private List<DesiredResidentGuardianLink> dedupeDesiredLinks(List<DesiredResidentGuardianLink> desiredLinks) {
        Map<String, DesiredResidentGuardianLink> deduped = new LinkedHashMap<>();

        for (DesiredResidentGuardianLink desiredLink : desiredLinks) {
            String residentPhoneKey = residentPhoneKey(desiredLink.residentId(), desiredLink.guardianPhone());
            DesiredResidentGuardianLink existing = deduped.get(residentPhoneKey);

            if (existing == null) {
                deduped.put(residentPhoneKey, new DesiredResidentGuardianLink(
                        desiredLink.residentId(),
                        desiredLink.guardianPhone(),
                        normalizeRelationship(desiredLink.relationship())
                ));
                continue;
            }

            // Keep the latest non-blank relationship when duplicates exist.
            String mergedRelationship = mergeRelationship(existing.relationship(), desiredLink.relationship());
            deduped.put(residentPhoneKey, new DesiredResidentGuardianLink(
                    desiredLink.residentId(),
                    desiredLink.guardianPhone(),
                    mergedRelationship
            ));
        }

        return new ArrayList<>(deduped.values());
    }

    private String residentPhoneKey(Long residentId, String guardianPhone) {
        return residentId + "|" + normalizeGuardianPhone(guardianPhone);
    }

    private String normalizeResidentNameKey(String name) {
        if (name == null) {
            return "";
        }
        return name.replaceAll("\\s+", "").toLowerCase(Locale.ROOT);
    }

    private String normalizeGuardianPhone(String phone) {
        String normalized = PhoneNumbers.normalizeKorean(phone);
        return normalized == null ? "" : normalized;
    }

    private String mergeRelationship(String currentRelationship, String candidateRelationship) {
        String normalizedCandidate = normalizeRelationship(candidateRelationship);
        if (normalizedCandidate != null) {
            return normalizedCandidate;
        }
        return normalizeRelationship(currentRelationship);
    }

    private String normalizeRelationship(String relationship) {
        if (relationship == null) {
            return null;
        }
        String trimmed = relationship.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String residentGuardianKey(Long residentId, Long guardianId) {
        return residentId + "|" + guardianId;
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

    private record GuardianProcessResult(
            int createdGuardianCount,
            int updatedGuardianCount,
            int linkedFacilityGuardianCount,
            int linkedResidentGuardianCount,
            int unmatchedResidentCount
    ) {
    }

    private record DesiredGuardian(
            String name,
            String phone
    ) {
    }

    private record DesiredResidentGuardianLink(
            Long residentId,
            String guardianPhone,
            String relationship
    ) {
    }

    private record PendingGuardianUploadPayload(
            int totalRows,
            int totalGuardianSlots,
            int skippedGuardianSlotCount,
            List<PendingGuardianRow> rows
    ) {
        static PendingGuardianUploadPayload from(GuardianBaseWorkbookParser.GuardianBaseParseResult parseResult) {
            List<PendingGuardianRow> converted = parseResult.rows().stream()
                    .map(PendingGuardianRow::from)
                    .toList();
            return new PendingGuardianUploadPayload(
                    parseResult.rows().size(),
                    parseResult.totalGuardianSlots(),
                    parseResult.skippedGuardianSlotCount(),
                    converted
            );
        }

        List<GuardianBaseWorkbookParser.GuardianBaseParsedRow> toParsedRows() {
            return rows.stream().map(PendingGuardianRow::toParsedRow).toList();
        }
    }

    private record PendingGuardianRow(
            int excelRowNumber,
            String residentName,
            String residentBirthDate,
            List<PendingGuardianSlot> slots
    ) {
        static PendingGuardianRow from(GuardianBaseWorkbookParser.GuardianBaseParsedRow row) {
            List<PendingGuardianSlot> convertedSlots = row.slots().stream()
                    .map(PendingGuardianSlot::from)
                    .toList();
            return new PendingGuardianRow(
                    row.excelRowNumber(),
                    row.residentName(),
                    toDateText(row.residentBirthDate()),
                    convertedSlots
            );
        }

        GuardianBaseWorkbookParser.GuardianBaseParsedRow toParsedRow() {
            List<GuardianBaseWorkbookParser.GuardianSlot> parsedSlots = slots.stream()
                    .map(PendingGuardianSlot::toParsedSlot)
                    .toList();
            return new GuardianBaseWorkbookParser.GuardianBaseParsedRow(
                    excelRowNumber,
                    residentName,
                    parseDate(residentBirthDate),
                    parsedSlots
            );
        }

        private static String toDateText(LocalDate date) {
            return date == null ? null : date.toString();
        }

        private static LocalDate parseDate(String date) {
            return date == null || date.isBlank() ? null : LocalDate.parse(date);
        }
    }

    private record PendingGuardianSlot(
            int slotNumber,
            String guardianName,
            String relationship,
            String phone
    ) {
        static PendingGuardianSlot from(GuardianBaseWorkbookParser.GuardianSlot slot) {
            return new PendingGuardianSlot(
                    slot.slotNumber(),
                    slot.guardianName(),
                    slot.relationship(),
                    slot.phone()
            );
        }

        GuardianBaseWorkbookParser.GuardianSlot toParsedSlot() {
            return new GuardianBaseWorkbookParser.GuardianSlot(
                    slotNumber,
                    guardianName,
                    relationship,
                    phone
            );
        }
    }
}
