package com.ssafy.k14f207.backend.records.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApproveResponse {

    private List<Long> approvedDraftIds;
    private int approvedCount;
    private String approvalStatus;
    private Long pendingApprovalId;
    private boolean duplicateDetected;
    private boolean processed;
    private boolean requiresDecision;
    private String decisionStatus;
    private Long pendingTtlSeconds;
    private List<ApproveDuplicateTargetResponse> duplicateTargets;

    public static ApproveResponse approved(List<Long> approvedDraftIds) {
        return ApproveResponse.builder()
                .approvedDraftIds(approvedDraftIds)
                .approvedCount(approvedDraftIds.size())
                .approvalStatus("APPROVED")
                .pendingApprovalId(null)
                .duplicateDetected(false)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("NONE")
                .pendingTtlSeconds(null)
                .duplicateTargets(List.of())
                .build();
    }

    public static ApproveResponse from(List<Long> approvedDraftIds) {
        return approved(approvedDraftIds);
    }

    public static ApproveResponse pendingDecision(
            Long pendingApprovalId,
            long pendingTtlSeconds,
            List<ApproveDuplicateTargetResponse> duplicateTargets
    ) {
        return ApproveResponse.builder()
                .approvedDraftIds(List.of())
                .approvedCount(0)
                .approvalStatus("DRAFT")
                .pendingApprovalId(pendingApprovalId)
                .duplicateDetected(true)
                .processed(false)
                .requiresDecision(true)
                .decisionStatus("PENDING")
                .pendingTtlSeconds(pendingTtlSeconds)
                .duplicateTargets(duplicateTargets)
                .build();
    }

    public static ApproveResponse acceptedWithDuplicateWarning(
            List<Long> approvedDraftIds,
            List<ApproveDuplicateTargetResponse> duplicateTargets
    ) {
        return ApproveResponse.builder()
                .approvedDraftIds(approvedDraftIds)
                .approvedCount(approvedDraftIds.size())
                .approvalStatus("APPROVED")
                .pendingApprovalId(null)
                .duplicateDetected(true)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("ACCEPTED")
                .pendingTtlSeconds(null)
                .duplicateTargets(duplicateTargets)
                .build();
    }

    public static ApproveResponse rejectedWithDuplicateWarning(
            List<ApproveDuplicateTargetResponse> duplicateTargets
    ) {
        return ApproveResponse.builder()
                .approvedDraftIds(List.of())
                .approvedCount(0)
                .approvalStatus("DRAFT")
                .pendingApprovalId(null)
                .duplicateDetected(true)
                .processed(false)
                .requiresDecision(false)
                .decisionStatus("REJECTED")
                .pendingTtlSeconds(null)
                .duplicateTargets(duplicateTargets)
                .build();
    }
}
