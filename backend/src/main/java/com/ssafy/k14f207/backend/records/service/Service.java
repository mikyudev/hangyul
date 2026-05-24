package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.UploadDuplicateDecision;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.ApproveDuplicateTargetResponse;
import com.ssafy.k14f207.backend.records.dto.response.ApproveResponse;
import com.ssafy.k14f207.backend.records.dto.response.DetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.EditResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.PreviewResponse;
import com.ssafy.k14f207.backend.records.dto.response.SummaryResponse;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.ApprovalDuplicateTargetProjection;
import com.ssafy.k14f207.backend.records.repository.FacilityReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.SummaryProjection;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class Service {

    private final Repository repository;
    private final GuardianReferenceRepository guardianReferenceRepository;
    private final FacilityReferenceRepository facilityReferenceRepository;
    private final FacilityRepository facilityRepository;
    private final CareRecordPreviewTemplateService previewTemplateService;
    private final CareRecordJsonEditMergeService jsonEditMergeService;
    private final AppNotificationRepository appNotificationRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final ApprovalPendingDecisionStore approvalPendingDecisionStore;

    @Transactional(readOnly = true)
    public ListResponse listDrafts(UserPrincipal userPrincipal, Long uploadId, LocalDate targetDate) {
        Long facilityId = resolveFacilityId(userPrincipal);

        List<SummaryProjection> rows;

        if (uploadId != null && targetDate != null) {
            rows = repository.findDraftSummariesByFacilityIdAndUploadIdAndRecordDate(
                    facilityId,
                    ApprovalStatus.DRAFT,
                    uploadId,
                    UploadKind.CARE_RECORD,
                    targetDate
            );
        } else if (uploadId != null) {
            UploadHistory uploadHistory = uploadHistoryRepository.findByIdAndFacilityIdAndKind(
                            uploadId,
                            facilityId,
                            UploadKind.CARE_RECORD
                    )
                    .orElseThrow(() -> new BusinessException(
                            ErrorCode.DRAFT_NOT_FOUND,
                            "Upload history not found. uploadId=" + uploadId
                    ));
            LocalDate effectiveTargetDate = parseCareRecordTargetDate(uploadHistory);
            if (effectiveTargetDate != null) {
                rows = repository.findDraftSummariesByFacilityIdAndUploadIdAndRecordDate(
                        facilityId,
                        ApprovalStatus.DRAFT,
                        uploadId,
                        UploadKind.CARE_RECORD,
                        effectiveTargetDate
                );
            } else {
                rows = repository.findDraftSummariesByFacilityIdAndUploadId(
                        facilityId,
                        ApprovalStatus.DRAFT,
                        uploadId,
                        UploadKind.CARE_RECORD
                );
            }
        } else if (targetDate != null) {
            rows = repository.findDraftSummariesByFacilityIdAndRecordDate(
                    facilityId,
                    ApprovalStatus.DRAFT,
                    targetDate
            );
        } else {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "uploadId or targetDate is required.");
        }

        List<SummaryResponse> summaries = rows.stream()
                .map(SummaryResponse::from)
                .toList();

        return ListResponse.from(summaries);
    }

    @Transactional(readOnly = true)
    public ListResponse listDrafts(UserPrincipal userPrincipal, Long uploadId) {
        return listDrafts(userPrincipal, uploadId, null);
    }

    @Transactional(readOnly = true)
    public ListResponse listDrafts(UserPrincipal userPrincipal) {
        return listDrafts(userPrincipal, null, null);
    }

    private LocalDate parseCareRecordTargetDate(UploadHistory uploadHistory) {
        if (uploadHistory == null || uploadHistory.getTargetPeriod() == null || uploadHistory.getTargetPeriod().isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(uploadHistory.getTargetPeriod());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    @Transactional(readOnly = true)
    public DetailResponse getDraftDetail(UserPrincipal userPrincipal, Long draftId) {
        Long facilityId = resolveFacilityId(userPrincipal);

        RefinedRecord refinedRecord = repository.findByIdAndFacilityId(draftId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "초안을 찾을 수 없습니다. draftId=" + draftId
                ));

        return DetailResponse.from(refinedRecord);
    }

    @Transactional(readOnly = true)
    public PreviewResponse getDraftPreview(UserPrincipal userPrincipal, Long draftId) {
        Long facilityId = resolveFacilityId(userPrincipal);

        RefinedRecord refinedRecord = repository.findByIdAndFacilityId(draftId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "초안을 찾을 수 없습니다. draftId=" + draftId
                ));

        String guardianName = guardianReferenceRepository
                .findPreferredGuardianName(refinedRecord.getFacilityId(), refinedRecord.getResident().getId())
                .orElse(null);
        String facilityName = facilityReferenceRepository
                .findFacilityNameById(refinedRecord.getFacilityId())
                .orElse(null);
        String sendText = previewTemplateService.buildPreviewMessage(
                refinedRecord.getCurrentText(),
                refinedRecord.getResident().getName(),
                guardianName,
                facilityName
        );

        // 알림톡 템플릿 변수 맵을 사용해 영역별 요약/특이사항을 구조화 필드로 노출.
        // 변수값에는 "\n요약 : " / "\n특이사항 : " 라벨이 포함되어 있어 응답 단계에서 라벨을 제거해 본문만 전달한다.
        Map<String, String> vars = previewTemplateService.buildTemplateVariables(
                refinedRecord.getCurrentText(),
                refinedRecord.getResident().getName(),
                guardianName,
                facilityName
        );
        String healthSummary = stripVarLabel(vars.get("#{건강간호요약}"), "요약 :");
        String healthSpecial = stripVarLabel(vars.get("#{건강간호특이사항}"), "특이사항 :");
        String mealSummary = stripVarLabel(vars.get("#{식사신체활동요약}"), "요약 :");
        String mealSpecial = stripVarLabel(vars.get("#{식사신체활동특이사항}"), "특이사항 :");

        return PreviewResponse.from(refinedRecord, sendText, healthSummary, healthSpecial, mealSummary, mealSpecial);
    }

    private String stripVarLabel(String value, String label) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.startsWith(label)) {
            trimmed = trimmed.substring(label.length()).trim();
        }
        return trimmed;
    }

    @Transactional
    public EditResponse editDraftText(UserPrincipal userPrincipal, Long draftId, String refinedText) {
        Long facilityId = resolveFacilityId(userPrincipal);
        validateEditText(refinedText);

        RefinedRecord refinedRecord = repository.findByIdAndFacilityId(draftId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "초안을 찾을 수 없습니다. draftId=" + draftId
                ));

        if (refinedRecord.getApprovalStatus() != ApprovalStatus.DRAFT) {
            throw new BusinessException(
                    ErrorCode.DRAFT_NOT_EDITABLE,
                    "초안 상태에서만 수정할 수 있습니다. draftId=" + draftId
            );
        }

        String mergedJson = jsonEditMergeService.mergeObjectPatch(refinedRecord.getCurrentText(), refinedText.trim());
        refinedRecord.editCurrentText(mergedJson);
        return EditResponse.from(refinedRecord);
    }

    @Transactional
    public ApproveResponse approveDrafts(UserPrincipal userPrincipal, List<Long> draftIds) {
        Long facilityId = resolveFacilityId(userPrincipal);
        List<RefinedRecord> records = loadAndValidateDraftRecords(facilityId, draftIds);
        List<ApproveDuplicateTargetResponse> duplicateTargets = findDuplicateSendTargets(facilityId, records);

        if (!duplicateTargets.isEmpty()) {
            List<Long> pendingDraftIds = records.stream().map(RefinedRecord::getId).toList();
            PendingApprovalPayload payload = new PendingApprovalPayload(facilityId, pendingDraftIds, duplicateTargets);
            Long pendingApprovalId = approvalPendingDecisionStore.save(payload);

            return ApproveResponse.pendingDecision(
                    pendingApprovalId,
                    approvalPendingDecisionStore.pendingTtlSeconds(),
                    duplicateTargets
            );
        }

        return approveRecords(records, false, List.of());
    }

    @Transactional
    public ApproveResponse decideApproveDraftsDuplicate(
            UserPrincipal userPrincipal,
            Long pendingApprovalId,
            String decisionValue
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        UploadDuplicateDecision decision = parseDecision(decisionValue);

        PendingApprovalPayload payload = approvalPendingDecisionStore
                .get(pendingApprovalId, PendingApprovalPayload.class)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.INVALID_REQUEST,
                        "중복 승인 확인 요청이 만료되었습니다. 승인을 다시 요청해주세요."
                ));

        if (!payload.facilityId().equals(facilityId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }

        if (decision == UploadDuplicateDecision.REJECT) {
            approvalPendingDecisionStore.delete(pendingApprovalId);
            return ApproveResponse.rejectedWithDuplicateWarning(payload.duplicateTargets());
        }

        List<RefinedRecord> records = loadAndValidateDraftRecords(facilityId, payload.draftIds());
        ApproveResponse response = approveRecords(records, true, payload.duplicateTargets());
        approvalPendingDecisionStore.delete(pendingApprovalId);
        return response;
    }

    private List<RefinedRecord> loadAndValidateDraftRecords(Long facilityId, List<Long> draftIds) {
        validateApproveDraftIds(draftIds);

        List<Long> uniqueDraftIds = draftIds.stream().distinct().toList();
        List<RefinedRecord> records = repository.findByIdInAndFacilityId(uniqueDraftIds, facilityId);

        Map<Long, RefinedRecord> recordsById = new LinkedHashMap<>();
        for (RefinedRecord record : records) {
            recordsById.put(record.getId(), record);
        }

        List<Long> missingDraftIds = uniqueDraftIds.stream()
                .filter(id -> !recordsById.containsKey(id))
                .toList();
        if (!missingDraftIds.isEmpty()) {
            throw new BusinessException(
                    ErrorCode.DRAFT_NOT_FOUND,
                    "초안을 찾을 수 없습니다. missingDraftIds=" + missingDraftIds
            );
        }

        for (RefinedRecord record : recordsById.values()) {
            if (record.getApprovalStatus() != ApprovalStatus.DRAFT) {
                throw new BusinessException(
                        ErrorCode.DRAFT_NOT_APPROVABLE,
                        "초안 상태에서만 승인할 수 있습니다. draftId=" + record.getId()
                );
            }
        }

        return uniqueDraftIds.stream().map(recordsById::get).toList();
    }

    private List<ApproveDuplicateTargetResponse> findDuplicateSendTargets(Long facilityId, List<RefinedRecord> records) {
        List<Long> draftIds = records.stream().map(RefinedRecord::getId).toList();
        List<ApprovalDuplicateTargetProjection> rows = appNotificationRepository
                .findDuplicateSendTargetsByFacilityAndDraftIds(
                        facilityId,
                        List.of(NotificationStatus.SENT, NotificationStatus.SCHEDULED),
                        draftIds
                );

        List<ApproveDuplicateTargetResponse> targets = new ArrayList<>();
        for (ApprovalDuplicateTargetProjection row : rows) {
            targets.add(ApproveDuplicateTargetResponse.builder()
                    .draftId(row.getDraftId())
                    .residentId(row.getResidentId())
                    .residentName(row.getResidentName())
                    .targetDate(row.getTargetDate())
                    .guardianId(row.getGuardianId())
                    .guardianName(row.getGuardianName())
                    .guardianPhoneMasked(maskPhone(row.getGuardianPhone()))
                    .lastSentAt(row.getLastSentAt())
                    .sentCount(row.getSentCount())
                    .build());
        }
        return targets;
    }

    private ApproveResponse approveRecords(
            List<RefinedRecord> records,
            boolean approvedByDuplicateDecision,
            List<ApproveDuplicateTargetResponse> duplicateTargets
    ) {
        records.forEach(RefinedRecord::approve);
        List<Long> approvedDraftIds = records.stream().map(RefinedRecord::getId).toList();
        if (approvedByDuplicateDecision) {
            return ApproveResponse.acceptedWithDuplicateWarning(approvedDraftIds, duplicateTargets);
        }
        return ApproveResponse.approved(approvedDraftIds);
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

    private String maskPhone(String phone) {
        if (phone == null || phone.isBlank()) {
            return null;
        }
        String digits = phone.replaceAll("\\D", "");
        if (digits.length() >= 7) {
            return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 4);
        }
        if (digits.length() >= 3) {
            return digits.substring(0, 1) + "**" + digits.substring(digits.length() - 1);
        }
        return "***";
    }

    private Long resolveFacilityId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."))
                .getId();
    }

    private void validateEditText(String refinedText) {
        if (refinedText == null || refinedText.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수정할 문구가 비어 있을 수 없습니다.");
        }
    }

    private void validateApproveDraftIds(List<Long> draftIds) {
        if (draftIds == null || draftIds.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "승인할 초안 ID 목록은 비어 있을 수 없습니다.");
        }

        boolean hasNullId = draftIds.stream().anyMatch(id -> id == null);
        if (hasNullId) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "승인할 초안 ID 목록은 null 값을 포함할 수 없습니다.");
        }
    }
}

