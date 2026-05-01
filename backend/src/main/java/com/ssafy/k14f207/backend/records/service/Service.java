package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.dto.response.ApproveResponse;
import com.ssafy.k14f207.backend.records.dto.response.DetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.EditResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.PreviewResponse;
import com.ssafy.k14f207.backend.records.dto.response.SummaryResponse;
import com.ssafy.k14f207.backend.records.repository.FacilityReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.SummaryProjection;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class Service {

    private final Repository repository;
    private final GuardianReferenceRepository guardianReferenceRepository;
    private final FacilityReferenceRepository facilityReferenceRepository;
    private final CareRecordPreviewTemplateService previewTemplateService;
    private final CareRecordJsonEditMergeService jsonEditMergeService;

    @Transactional(readOnly = true)
    public ListResponse listDrafts() {
        validateAuthenticated();

        List<SummaryProjection> rows = repository.findDraftSummaries(ApprovalStatus.DRAFT);
        List<SummaryResponse> summaries = rows.stream()
                .map(SummaryResponse::from)
                .toList();

        return ListResponse.from(summaries);
    }

    @Transactional(readOnly = true)
    public DetailResponse getDraftDetail(Long draftId) {
        validateAuthenticated();

        RefinedRecord refinedRecord = repository.findById(draftId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "초안을 찾을 수 없습니다. draftId=" + draftId
                ));

        return DetailResponse.from(refinedRecord);
    }

    @Transactional(readOnly = true)
    public PreviewResponse getDraftPreview(Long draftId) {
        validateAuthenticated();

        RefinedRecord refinedRecord = repository.findById(draftId)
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

        return PreviewResponse.from(refinedRecord, sendText);
    }

    @Transactional
    public EditResponse editDraftText(Long draftId, String refinedText) {
        validateAuthenticated();
        validateEditText(refinedText);

        RefinedRecord refinedRecord = repository.findById(draftId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.DRAFT_NOT_FOUND,
                        "초안을 찾을 수 없습니다. draftId=" + draftId
                ));

        if (refinedRecord.getApprovalStatus() != ApprovalStatus.DRAFT) {
            throw new BusinessException(
                    ErrorCode.DRAFT_NOT_EDITABLE,
                    "초안 상태에서만 편집할 수 있습니다. draftId=" + draftId
            );
        }

        String mergedJson = jsonEditMergeService.mergeObjectPatch(refinedRecord.getCurrentText(), refinedText.trim());
        refinedRecord.editCurrentText(mergedJson);
        return EditResponse.from(refinedRecord);
    }

    @Transactional
    public ApproveResponse approveDrafts(List<Long> draftIds) {
        validateAuthenticated();
        validateApproveDraftIds(draftIds);

        List<Long> uniqueDraftIds = draftIds.stream().distinct().toList();
        List<RefinedRecord> records = repository.findAllById(uniqueDraftIds);

        Set<Long> foundIds = records.stream().map(RefinedRecord::getId).collect(java.util.stream.Collectors.toSet());
        List<Long> missingDraftIds = uniqueDraftIds.stream()
                .filter(id -> !foundIds.contains(id))
                .toList();

        if (!missingDraftIds.isEmpty()) {
            throw new BusinessException(
                    ErrorCode.DRAFT_NOT_FOUND,
                    "초안을 찾을 수 없습니다. missingDraftIds=" + missingDraftIds
            );
        }

        for (RefinedRecord record : records) {
            if (record.getApprovalStatus() != ApprovalStatus.DRAFT) {
                throw new BusinessException(
                        ErrorCode.DRAFT_NOT_APPROVABLE,
                        "초안 상태에서만 승인할 수 있습니다. draftId=" + record.getId()
                );
            }
        }

        records.forEach(RefinedRecord::approve);
        List<Long> approvedDraftIds = records.stream().map(RefinedRecord::getId).toList();
        return ApproveResponse.from(approvedDraftIds);
    }

    private void validateAuthenticated() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        if (!authentication.isAuthenticated()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        if (authentication instanceof AnonymousAuthenticationToken) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
    }

    private void validateEditText(String refinedText) {
        if (refinedText == null || refinedText.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수정할 문구는 비어 있을 수 없습니다.");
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
