package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.ApproveDuplicateTargetResponse;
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
import com.ssafy.k14f207.backend.records.service.ApprovalPendingDecisionStore;
import com.ssafy.k14f207.backend.records.service.CareRecordJsonEditMergeService;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import com.ssafy.k14f207.backend.records.service.PendingApprovalPayload;
import com.ssafy.k14f207.backend.records.service.Service;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;

@ExtendWith(MockitoExtension.class)
class ServiceTest {

    @Mock
    private Repository draftRepository;

    @Mock
    private GuardianReferenceRepository guardianReferenceRepository;

    @Mock
    private FacilityReferenceRepository facilityReferenceRepository;

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private CareRecordPreviewTemplateService previewTemplateService;

    @Mock
    private CareRecordJsonEditMergeService jsonEditMergeService;

    @Mock
    private AppNotificationRepository appNotificationRepository;

    @Mock
    private UploadHistoryRepository uploadHistoryRepository;

    @Mock
    private ApprovalPendingDecisionStore approvalPendingDecisionStore;

    @InjectMocks
    private Service draftService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @BeforeEach
    void stubFacilityLookup() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("Test Facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Mockito.lenient().when(facilityRepository.findByUserId(10L)).thenReturn(Optional.of(facility));
    }

    @Test
    @DisplayName("list drafts rejects unscoped request")
    void listDrafts_badRequest_whenNoUploadIdAndNoTargetDate() {
        authenticateUser();

        assertThatThrownBy(() -> draftService.listDrafts(UserPrincipal.create(10L)))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
        then(draftRepository).should(never()).findDraftSummariesByFacilityId(10L, ApprovalStatus.DRAFT);
    }

    @Test
    @DisplayName("list drafts with upload and target date skips upload history lookup")
    void listDrafts_withUploadIdAndTargetDate_skipsUploadHistoryLookup() {
        authenticateUser();
        LocalDate targetDate = LocalDate.parse("2026-04-29");

        given(draftRepository.findDraftSummariesByFacilityIdAndUploadIdAndRecordDate(
                10L,
                ApprovalStatus.DRAFT,
                9001L,
                UploadKind.CARE_RECORD,
                targetDate
        )).willReturn(List.of(
                new SummaryProjection(
                        1003L,
                        501L,
                        "Hong Gil Dong",
                        "current upload date draft",
                        ApprovalStatus.DRAFT,
                        OffsetDateTime.parse("2026-04-29T11:00:00+09:00")
                )
        ));

        ListResponse result = draftService.listDrafts(UserPrincipal.create(10L), 9001L, targetDate);

        assertThat(result.getTotalCount()).isEqualTo(1);
        assertThat(result.getDrafts()).extracting(SummaryResponse::getDraftId).containsExactly(1003L);
        then(uploadHistoryRepository).shouldHaveNoInteractions();
        then(draftRepository).should().findDraftSummariesByFacilityIdAndUploadIdAndRecordDate(
                10L,
                ApprovalStatus.DRAFT,
                9001L,
                UploadKind.CARE_RECORD,
                targetDate
        );
        then(draftRepository).should(never()).findDraftSummariesByFacilityId(10L, ApprovalStatus.DRAFT);
    }

    @Test
    @DisplayName("list drafts filtered by upload")
    void listDrafts_filtersByUploadId() {
        authenticateUser();

        given(uploadHistoryRepository.findByIdAndFacilityIdAndKind(9001L, 10L, UploadKind.CARE_RECORD))
                .willReturn(Optional.of(mock(UploadHistory.class)));
        given(draftRepository.findDraftSummariesByFacilityIdAndUploadId(
                10L,
                ApprovalStatus.DRAFT,
                9001L,
                UploadKind.CARE_RECORD
        ))
                .willReturn(List.of(
                        new SummaryProjection(
                                1002L,
                                501L,
                                "Hong Gil Dong",
                                "current upload draft",
                                ApprovalStatus.DRAFT,
                                OffsetDateTime.parse("2026-04-29T10:00:00+09:00")
                        )
                ));

        ListResponse result = draftService.listDrafts(UserPrincipal.create(10L), 9001L);

        assertThat(result.getTotalCount()).isEqualTo(1);
        assertThat(result.getDrafts()).extracting(SummaryResponse::getDraftId).containsExactly(1002L);
        then(uploadHistoryRepository).should().findByIdAndFacilityIdAndKind(9001L, 10L, UploadKind.CARE_RECORD);
        then(draftRepository).should().findDraftSummariesByFacilityIdAndUploadId(
                10L,
                ApprovalStatus.DRAFT,
                9001L,
                UploadKind.CARE_RECORD
        );
        then(draftRepository).should(never()).findDraftSummariesByFacilityId(10L, ApprovalStatus.DRAFT);
    }

    @Test
    @DisplayName("list drafts without auth")
    void listDrafts_unauthorized_whenMissingAuthentication() {
        SecurityContextHolder.clearContext();

        assertThatThrownBy(() -> draftService.listDrafts(null))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    @Test
    @DisplayName("list drafts with anonymous auth")
    void listDrafts_unauthorized_whenAnonymousAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(
                new AnonymousAuthenticationToken(
                        "anonymous-key",
                        "anonymousUser",
                        List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS"))
                )
        );

        assertThatThrownBy(() -> draftService.listDrafts(null))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    @Test
    @DisplayName("get draft detail")
    void getDraftDetail_success() {
        authenticateUser();

        Resident resident = mock(Resident.class);
        RefinedRecord record = mock(RefinedRecord.class);

        given(resident.getId()).willReturn(501L);
        given(resident.getName()).willReturn("Hong Gil Dong");
        given(record.getId()).willReturn(1001L);
        given(record.getResident()).willReturn(resident);
        given(record.getLlmText()).willReturn("original draft");
        given(record.getCurrentText()).willReturn("edited draft");
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record.getRecordDate()).willReturn(LocalDate.parse("2026-04-29"));
        given(record.getUpdatedAt()).willReturn(OffsetDateTime.parse("2026-04-29T09:00:00+09:00"));
        given(draftRepository.findByIdAndFacilityId(1001L, 10L)).willReturn(java.util.Optional.of(record));

        DetailResponse result = draftService.getDraftDetail(UserPrincipal.create(10L), 1001L);

        assertThat(result.getDraftId()).isEqualTo(1001L);
        assertThat(result.getResidentId()).isEqualTo(501L);
        assertThat(result.getOriginalText()).isEqualTo("original draft");
        assertThat(result.getRefinedText()).isEqualTo("edited draft");
        then(draftRepository).should().findByIdAndFacilityId(1001L, 10L);
    }

    @Test
    @DisplayName("get draft detail not found")
    void getDraftDetail_notFound_whenMissing() {
        authenticateUser();
        given(draftRepository.findByIdAndFacilityId(999L, 10L)).willReturn(java.util.Optional.empty());

        assertThatThrownBy(() -> draftService.getDraftDetail(UserPrincipal.create(10L), 999L))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_FOUND);
                    assertThat(exception.getMessage()).contains("draftId=999");
                });
    }

    @Test
    @DisplayName("get draft detail unauthorized")
    void getDraftDetail_unauthorized_whenMissingAuthentication() {
        SecurityContextHolder.clearContext();

        assertThatThrownBy(() -> draftService.getDraftDetail(null, 1001L))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    @Test
    @DisplayName("get draft preview")
    void getDraftPreview_success() {
        authenticateUser();

        Resident resident = mock(Resident.class);
        RefinedRecord record = mock(RefinedRecord.class);

        given(resident.getId()).willReturn(501L);
        given(resident.getName()).willReturn("Hong Gil Dong");
        given(record.getId()).willReturn(1001L);
        given(record.getFacilityId()).willReturn(10L);
        given(record.getResident()).willReturn(resident);
        given(record.getCurrentText()).willReturn("{\"sample\":true}");
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record.getUpdatedAt()).willReturn(OffsetDateTime.parse("2026-04-29T09:00:00+09:00"));
        given(draftRepository.findByIdAndFacilityId(1001L, 10L)).willReturn(java.util.Optional.of(record));
        given(guardianReferenceRepository.findPreferredGuardianName(10L, 501L)).willReturn(Optional.of("김보호자"));
        given(facilityReferenceRepository.findFacilityNameById(10L)).willReturn(Optional.of("행복요양원"));
        given(previewTemplateService.buildPreviewMessage(
                "{\"sample\":true}",
                "Hong Gil Dong",
                "김보호자",
                "행복요양원"
        )).willReturn("formatted preview");

        PreviewResponse result = draftService.getDraftPreview(UserPrincipal.create(10L), 1001L);

        assertThat(result.getDraftId()).isEqualTo(1001L);
        assertThat(result.getResidentId()).isEqualTo(501L);
        assertThat(result.getSendText()).isEqualTo("formatted preview");
        assertThat(result.getApprovalStatus()).isEqualTo("DRAFT");
    }

    @Test
    @DisplayName("get draft preview not found")
    void getDraftPreview_notFound_whenMissing() {
        authenticateUser();
        given(draftRepository.findByIdAndFacilityId(999L, 10L)).willReturn(java.util.Optional.empty());

        assertThatThrownBy(() -> draftService.getDraftPreview(UserPrincipal.create(10L), 999L))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_FOUND);
                    assertThat(exception.getMessage()).contains("draftId=999");
                });
    }

    @Test
    @DisplayName("edit draft text")
    void editDraftText_success() {
        authenticateUser();

        RefinedRecord record = mock(RefinedRecord.class);
        given(record.getId()).willReturn(1001L);
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record.getCurrentText()).willReturn(
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}",
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}"
        );
        given(draftRepository.findByIdAndFacilityId(1001L, 10L)).willReturn(java.util.Optional.of(record));
        given(jsonEditMergeService.mergeObjectPatch(
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}",
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}"
        )).willReturn("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}");

        EditResponse result = draftService.editDraftText(
                UserPrincipal.create(10L),
                1001L,
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}"
        );

        assertThat(result.getDraftId()).isEqualTo(1001L);
        assertThat(result.getRefinedText()).isEqualTo("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}");
        assertThat(result.getApprovalStatus()).isEqualTo("DRAFT");
        then(jsonEditMergeService).should().mergeObjectPatch(
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}",
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}"
        );
        then(record).should().editCurrentText("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}");
    }

    @Test
    @DisplayName("edit draft blank text")
    void editDraftText_badRequest_whenBlankText() {
        authenticateUser();

        assertThatThrownBy(() -> draftService.editDraftText(UserPrincipal.create(10L), 1001L, "   "))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("edit draft invalid patch")
    void editDraftText_badRequest_whenInvalidPatch() {
        authenticateUser();

        RefinedRecord record = mock(RefinedRecord.class);
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record.getCurrentText()).willReturn("{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}");
        given(draftRepository.findByIdAndFacilityId(1001L, 10L)).willReturn(java.util.Optional.of(record));
        given(jsonEditMergeService.mergeObjectPatch(
                "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}",
                "{\"unknown\":\"value\"}"
        )).willThrow(new BusinessException(ErrorCode.INVALID_REQUEST));

        assertThatThrownBy(() -> draftService.editDraftText(UserPrincipal.create(10L), 1001L, "{\"unknown\":\"value\"}"))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("edit draft conflict")
    void editDraftText_conflict_whenNotDraftStatus() {
        authenticateUser();

        RefinedRecord record = mock(RefinedRecord.class);
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(draftRepository.findByIdAndFacilityId(1001L, 10L)).willReturn(java.util.Optional.of(record));

        assertThatThrownBy(() -> draftService.editDraftText(UserPrincipal.create(10L), 1001L, "{\"sections\":{}}"))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_EDITABLE);
                    assertThat(exception.getMessage()).contains("draftId=1001");
                });
    }

    @Test
    @DisplayName("approve selected drafts")
    void approveDrafts_success() {
        authenticateUser();

        RefinedRecord record1 = mock(RefinedRecord.class);
        RefinedRecord record2 = mock(RefinedRecord.class);
        given(record1.getId()).willReturn(1001L);
        given(record1.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record2.getId()).willReturn(1002L);
        given(record2.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(draftRepository.findByIdInAndFacilityId(List.of(1001L, 1002L), 10L)).willReturn(List.of(record1, record2));
        given(appNotificationRepository.findDuplicateSendTargetsByFacilityAndDraftIds(
                10L,
                List.of(NotificationStatus.SENT, NotificationStatus.SCHEDULED),
                List.of(1001L, 1002L)
        )).willReturn(List.of());

        var result = draftService.approveDrafts(UserPrincipal.create(10L), List.of(1001L, 1002L));

        assertThat(result.getApprovedDraftIds()).containsExactly(1001L, 1002L);
        assertThat(result.getApprovedCount()).isEqualTo(2);
        assertThat(result.getApprovalStatus()).isEqualTo("APPROVED");
        then(record1).should().approve();
        then(record2).should().approve();
    }

    @Test
    @DisplayName("approve drafts requires decision when duplicate targets exist")
    void approveDrafts_pendingDecision_whenDuplicateTargetsExist() {
        authenticateUser();

        RefinedRecord record1 = mock(RefinedRecord.class);
        RefinedRecord record2 = mock(RefinedRecord.class);
        given(record1.getId()).willReturn(1001L);
        given(record1.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record2.getId()).willReturn(1002L);
        given(record2.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(draftRepository.findByIdInAndFacilityId(List.of(1001L, 1002L), 10L)).willReturn(List.of(record1, record2));
        given(appNotificationRepository.findDuplicateSendTargetsByFacilityAndDraftIds(
                10L,
                List.of(NotificationStatus.SENT, NotificationStatus.SCHEDULED),
                List.of(1001L, 1002L)
        )).willReturn(List.of(
                new ApprovalDuplicateTargetProjection(
                        1001L,
                        501L,
                        "Hong Gil Dong",
                        LocalDate.parse("2026-04-29"),
                        7001L,
                        "Guardian Kim",
                        "01012345678",
                        OffsetDateTime.parse("2026-04-29T09:00:00+09:00"),
                        1L
                )
        ));
        given(approvalPendingDecisionStore.save(any())).willReturn(55L);

        var result = draftService.approveDrafts(UserPrincipal.create(10L), List.of(1001L, 1002L));

        assertThat(result.isRequiresDecision()).isTrue();
        assertThat(result.getPendingApprovalId()).isEqualTo(55L);
        assertThat(result.isProcessed()).isFalse();
        assertThat(result.getDecisionStatus()).isEqualTo("PENDING");
        assertThat(result.getDuplicateTargets()).hasSize(1);
        then(record1).should(never()).approve();
        then(record2).should(never()).approve();
        then(approvalPendingDecisionStore).should().save(any(PendingApprovalPayload.class));
    }

    @Test
    @DisplayName("approve duplicate decision accept")
    void decideApproveDraftsDuplicate_acceptsAndApprovesDrafts() {
        authenticateUser();

        RefinedRecord record1 = mock(RefinedRecord.class);
        RefinedRecord record2 = mock(RefinedRecord.class);
        given(record1.getId()).willReturn(1001L);
        given(record1.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);
        given(record2.getId()).willReturn(1002L);
        given(record2.getApprovalStatus()).willReturn(ApprovalStatus.DRAFT);

        ApproveDuplicateTargetResponse duplicateTarget = ApproveDuplicateTargetResponse.builder()
                .draftId(1001L)
                .residentId(501L)
                .residentName("Hong Gil Dong")
                .targetDate(LocalDate.parse("2026-04-29"))
                .guardianId(7001L)
                .guardianName("Guardian Kim")
                .guardianPhoneMasked("010****5678")
                .lastSentAt(OffsetDateTime.parse("2026-04-29T09:00:00+09:00"))
                .sentCount(1L)
                .build();

        PendingApprovalPayload payload = new PendingApprovalPayload(
                10L,
                List.of(1001L, 1002L),
                List.of(duplicateTarget)
        );

        given(approvalPendingDecisionStore.get(55L, PendingApprovalPayload.class)).willReturn(Optional.of(payload));
        given(draftRepository.findByIdInAndFacilityId(List.of(1001L, 1002L), 10L)).willReturn(List.of(record1, record2));

        var result = draftService.decideApproveDraftsDuplicate(UserPrincipal.create(10L), 55L, "ACCEPT");

        assertThat(result.isProcessed()).isTrue();
        assertThat(result.getDecisionStatus()).isEqualTo("ACCEPTED");
        assertThat(result.getApprovedDraftIds()).containsExactly(1001L, 1002L);
        then(record1).should().approve();
        then(record2).should().approve();
        then(approvalPendingDecisionStore).should().delete(55L);
    }

    @Test
    @DisplayName("approve duplicate decision reject")
    void decideApproveDraftsDuplicate_rejects() {
        authenticateUser();

        ApproveDuplicateTargetResponse duplicateTarget = ApproveDuplicateTargetResponse.builder()
                .draftId(1001L)
                .residentId(501L)
                .residentName("Hong Gil Dong")
                .targetDate(LocalDate.parse("2026-04-29"))
                .guardianId(7001L)
                .guardianName("Guardian Kim")
                .guardianPhoneMasked("010****5678")
                .lastSentAt(OffsetDateTime.parse("2026-04-29T09:00:00+09:00"))
                .sentCount(1L)
                .build();

        PendingApprovalPayload payload = new PendingApprovalPayload(
                10L,
                List.of(1001L, 1002L),
                List.of(duplicateTarget)
        );

        given(approvalPendingDecisionStore.get(77L, PendingApprovalPayload.class)).willReturn(Optional.of(payload));

        var result = draftService.decideApproveDraftsDuplicate(UserPrincipal.create(10L), 77L, "REJECT");

        assertThat(result.isProcessed()).isFalse();
        assertThat(result.getDecisionStatus()).isEqualTo("REJECTED");
        then(draftRepository).should(never()).findByIdInAndFacilityId(List.of(1001L, 1002L), 10L);
        then(approvalPendingDecisionStore).should().delete(77L);
    }

    @Test
    @DisplayName("approve drafts with empty ids")
    void approveDrafts_badRequest_whenEmptyIds() {
        authenticateUser();

        assertThatThrownBy(() -> draftService.approveDrafts(UserPrincipal.create(10L), List.of()))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("approve drafts not found")
    void approveDrafts_notFound_whenAnyDraftMissing() {
        authenticateUser();

        RefinedRecord record = mock(RefinedRecord.class);
        given(record.getId()).willReturn(1001L);
        given(draftRepository.findByIdInAndFacilityId(List.of(1001L, 1002L), 10L)).willReturn(List.of(record));

        assertThatThrownBy(() -> draftService.approveDrafts(UserPrincipal.create(10L), List.of(1001L, 1002L)))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_FOUND);
                    assertThat(exception.getMessage()).contains("missingDraftIds=[1002]");
                });
    }

    @Test
    @DisplayName("approve drafts conflict")
    void approveDrafts_conflict_whenNotDraftStatus() {
        authenticateUser();

        RefinedRecord record = mock(RefinedRecord.class);
        given(record.getId()).willReturn(1001L);
        given(record.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(draftRepository.findByIdInAndFacilityId(List.of(1001L), 10L)).willReturn(List.of(record));

        assertThatThrownBy(() -> draftService.approveDrafts(UserPrincipal.create(10L), List.of(1001L)))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_APPROVABLE);
                    assertThat(exception.getMessage()).contains("draftId=1001");
                });
    }

    private void authenticateUser() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "facility-user",
                        "N/A",
                        List.of(new SimpleGrantedAuthority("ROLE_USER"))
                )
        );
    }
}
