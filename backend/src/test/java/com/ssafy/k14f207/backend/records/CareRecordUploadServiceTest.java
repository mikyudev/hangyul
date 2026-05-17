package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MatchStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.CareRecordParsedSheet;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadSseService;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
import com.ssafy.k14f207.backend.records.service.CareRecordWorkbookParser;
import com.ssafy.k14f207.backend.records.service.RefineRequestEnvelope;
import com.ssafy.k14f207.backend.records.service.RefineRequestPublisher;
import com.ssafy.k14f207.backend.records.service.UploadPendingDecisionStore;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class CareRecordUploadServiceTest {

    @Mock
    private UploadHistoryRepository uploadHistoryRepository;

    @Mock
    private RawRecordRepository rawRecordRepository;

    @Mock
    private ResidentRepository residentRepository;

    @Mock
    private GuardianReferenceRepository guardianReferenceRepository;

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private Repository refinedRecordRepository;

    @Mock
    private CareRecordWorkbookParser workbookParser;

    @Mock
    private RefineRequestPublisher refineRequestPublisher;

    @Mock
    private CareRecordUploadSseService careRecordUploadSseService;

    @Mock
    private UploadPendingDecisionStore uploadPendingDecisionStore;

    @Mock
    private MultipartFile multipartFile;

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
    @DisplayName("upload history detail success")
    void getCareRecordUploadHistoryDetail_success() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "care-record-2026-04-30.xls", "2026-04-30");
        uploadHistory.markDone(4);
        ReflectionTestUtils.setField(uploadHistory, "uploadedAt", OffsetDateTime.parse("2026-04-30T11:00:00+09:00"));

        given(uploadHistoryRepository.findByIdAndFacilityIdAndKind(801L, 10L, UploadKind.CARE_RECORD))
                .willReturn(Optional.of(uploadHistory));

        CareRecordUploadService service = createService();
        CareRecordUploadDetailResponse response = service.getCareRecordUploadHistoryDetail(userPrincipal, 801L);

        assertThat(response.getFileName()).isEqualTo("care-record-2026-04-30.xls");
        assertThat(response.getStatus()).isEqualTo("DONE");
        assertThat(response.getTargetPeriod()).isEqualTo("2026-04-30");
        assertThat(response.getResidentCount()).isEqualTo(4);
        assertThat(response.getUploadedAt()).isEqualTo("2026-04-30T11:00:00+09:00");
    }

    @Test
    @DisplayName("upload history detail not found")
    void getCareRecordUploadHistoryDetail_notFound() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);

        given(uploadHistoryRepository.findByIdAndFacilityIdAndKind(801L, 10L, UploadKind.CARE_RECORD))
                .willReturn(Optional.empty());

        CareRecordUploadService service = createService();

        assertThatThrownBy(() -> service.getCareRecordUploadHistoryDetail(userPrincipal, 801L))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.DRAFT_NOT_FOUND));
    }

    @Test
    @DisplayName("duplicate without approval returns warning")
    void uploadCareRecords_duplicateWithoutApproval() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(true);
        UploadHistory pendingUpload = UploadHistory.startPendingDuplicateUpload(
                10L,
                UploadKind.CARE_RECORD,
                "sample.xls",
                "2026-04-30"
        );
        ReflectionTestUtils.setField(pendingUpload, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(pendingUpload);
        given(uploadPendingDecisionStore.pendingTtlSeconds()).willReturn(600L);

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.isProcessed()).isFalse();
        assertThat(response.isDuplicateDetected()).isTrue();
        assertThat(response.isRequiresDecision()).isTrue();
        assertThat(response.getPendingUploadId()).isEqualTo(500L);
        assertThat(response.getCreatedRawRecordCount()).isZero();
        then(uploadHistoryRepository).should().existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30");
        then(uploadPendingDecisionStore).should().save(any(), any());
        then(refineRequestPublisher).shouldHaveNoInteractions();
    }

    @Test
    @DisplayName("new upload saves and publishes")
    void uploadCareRecords_successForNewUpload() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident resident = mockResident(300L, "Resident A", LocalDate.of(1940, 1, 1), "101");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(resident));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(300L));
        given(refinedRecordRepository.findByResidentIdAndRecordDate(300L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                resident,
                "Resident A",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 700L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.isProcessed()).isTrue();
        assertThat(response.getUploadId()).isEqualTo(500L);
        assertThat(response.getMatchedResidentCount()).isEqualTo(1);
        assertThat(response.getUnmatchedResidentCount()).isZero();
        assertThat(response.getPublishedItemCount()).isEqualTo(1);

        ArgumentCaptor<RefineRequestEnvelope> envelopeCaptor = ArgumentCaptor.forClass(RefineRequestEnvelope.class);
        then(refineRequestPublisher).should().publish(envelopeCaptor.capture());
        RefineRequestEnvelope envelope = envelopeCaptor.getValue();
        assertThat(envelope.items()).hasSize(1);
        assertThat(envelope.items().get(0).raw_record_id()).isEqualTo(700L);
        assertThat(envelope.items().get(0).upload_id()).isEqualTo(500L);
    }

    @Test
    @DisplayName("publish payload masks resident names in special notes and excludes raw record")
    @org.junit.jupiter.api.Disabled("Replaced by CareRecordUploadServicePayloadBundleTest after bundled-special-notes change")
    void uploadCareRecords_publishPayloadMasksNamesAndExcludesRawRecord() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "홍길동",
                        LocalDate.of(2026, 4, 30),
                        buildRawDataWithSpecialNotes(
                                "홍길동님은 김철수와 산책",
                                "인지 지원",
                                "홍 길 동 씨 혈압 체크",
                                "최영희 보호자 문의 전달"
                        )
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident self = mockResident(310L, "홍길동", LocalDate.of(1940, 1, 1), "101");
        Resident otherA = mockResident(311L, "김철수", LocalDate.of(1942, 1, 1), "102");
        Resident otherB = mockResident(312L, "최영희", LocalDate.of(1944, 1, 1), "103");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(self, otherA, otherB));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(310L));
        given(refinedRecordRepository.findByResidentIdAndRecordDate(310L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                self,
                "홍길동",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 710L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        service.uploadCareRecords(userPrincipal, multipartFile);

        ArgumentCaptor<RefineRequestEnvelope> envelopeCaptor = ArgumentCaptor.forClass(RefineRequestEnvelope.class);
        then(refineRequestPublisher).should().publish(envelopeCaptor.capture());
        Map<String, Object> payload = envelopeCaptor.getValue().items().getFirst().raw_data();
        assertThat(payload).containsOnlyKeys("specialNotes");

        @SuppressWarnings("unchecked")
        Map<String, String> specialNotes = (Map<String, String>) payload.get("specialNotes");
        assertThat(specialNotes).containsEntry("physicalSupport", "어르신은 다른 어르신와 산책");
        assertThat(specialNotes).containsEntry("healthNursing", "어르신 혈압 체크");
        assertThat(specialNotes).containsEntry("functionalRecovery", "다른 어르신 보호자 문의 전달");
    }

    @Test
    @DisplayName("same name residents are resolved by birth date")
    void uploadCareRecords_sameNameResidentsResolvedByBirthDate() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawDataWithResidentBirth("1940.01.02")
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident residentOld = mockResident(301L, "Resident A", LocalDate.of(1940, 1, 1), "101");
        Resident residentTarget = mockResident(302L, "Resident A", LocalDate.of(1940, 1, 2), "102");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(residentOld, residentTarget));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(302L));
        given(refinedRecordRepository.findByResidentIdAndRecordDate(302L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                residentTarget,
                "Resident A",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 701L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.getMatchedResidentCount()).isEqualTo(1);
        assertThat(response.getUnmatchedResidentCount()).isZero();
        assertThat(response.getPublishedItemCount()).isEqualTo(1);
        then(refinedRecordRepository).should().findByResidentIdAndRecordDate(302L, LocalDate.of(2026, 4, 30));
        then(refinedRecordRepository).should(Mockito.never()).findByResidentIdAndRecordDate(301L, LocalDate.of(2026, 4, 30));
    }

    @Test
    @DisplayName("same name residents without birth date stay unmatched")
    void uploadCareRecords_sameNameResidentsWithoutBirthDateUnmatched() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident residentFirst = mockResident(301L, "Resident A", LocalDate.of(1940, 1, 1), "101");
        Resident residentSecond = mockResident(302L, "Resident A", LocalDate.of(1940, 1, 2), "102");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(residentFirst, residentSecond));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(301L, 302L));

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                null,
                "Resident A",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.FAILED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 702L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.getMatchedResidentCount()).isZero();
        assertThat(response.getUnmatchedResidentCount()).isEqualTo(1);
        assertThat(response.getPublishedItemCount()).isZero();
        then(refineRequestPublisher).shouldHaveNoInteractions();
    }

    @Test
    @DisplayName("resident name is matched after whitespace normalization")
    void uploadCareRecords_matchesResidentByNormalizedName() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident resident = mockResident(303L, "ResidentA", LocalDate.of(1940, 1, 1), "101");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(resident));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(303L));
        given(refinedRecordRepository.findByResidentIdAndRecordDate(303L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                resident,
                "Resident A",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 703L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.getMatchedResidentCount()).isEqualTo(1);
        assertThat(response.getUnmatchedResidentCount()).isZero();
    }

    @Test
    @DisplayName("same name residents are resolved by room when birth date is missing")
    void uploadCareRecords_sameNameResidentsResolvedByRoom() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Resident A",
                        LocalDate.of(2026, 4, 30),
                        buildRawDataWithResidentRoom("102")
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident residentFirst = mockResident(304L, "Resident A", LocalDate.of(1940, 1, 1), "101");
        Resident residentSecond = mockResident(305L, "Resident A", LocalDate.of(1940, 1, 2), "102");
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(residentFirst, residentSecond));
        given(guardianReferenceRepository.findResidentIdsWithGuardianByFacilityIdAndResidentIdIn(any(Long.class), anyCollection()))
                .willReturn(List.of(305L));
        given(refinedRecordRepository.findByResidentIdAndRecordDate(305L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                residentSecond,
                "Resident A",
                LocalDate.of(2026, 4, 30),
                "{}",
                MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 704L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(userPrincipal, multipartFile);

        assertThat(response.getMatchedResidentCount()).isEqualTo(1);
        assertThat(response.getUnmatchedResidentCount()).isZero();
        then(refinedRecordRepository).should().findByResidentIdAndRecordDate(305L, LocalDate.of(2026, 4, 30));
        then(refinedRecordRepository).should(Mockito.never()).findByResidentIdAndRecordDate(304L, LocalDate.of(2026, 4, 30));
    }

    @Test
    @DisplayName("unauthorized request")
    void uploadCareRecords_unauthorized() {
        CareRecordUploadService service = createService();

        assertThatThrownBy(() -> service.uploadCareRecords(null, multipartFile))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    private CareRecordUploadService createService() {
        return new CareRecordUploadService(
                uploadHistoryRepository,
                rawRecordRepository,
                residentRepository,
                guardianReferenceRepository,
                facilityRepository,
                refinedRecordRepository,
                workbookParser,
                refineRequestPublisher,
                careRecordUploadSseService,
                new ObjectMapper(),
                uploadPendingDecisionStore
        );
    }

    private void stubBasicFile(String filename) {
        given(multipartFile.isEmpty()).willReturn(false);
        given(multipartFile.getOriginalFilename()).willReturn(filename);
    }

    private Map<String, Object> buildRawData() {
        Map<String, Object> rawData = new LinkedHashMap<>();
        rawData.put("sheetIndex", 0);
        rawData.put("sheetName", "Page 1");
        rawData.put("recordDate", "2026-04-30");

        Map<String, Object> sections = new LinkedHashMap<>();
        sections.put("physicalSupport", Map.of("specialNote", "assist meal", "writer", "caregiver"));
        sections.put("cognitiveCommunication", Map.of("specialNote", "", "writer", ""));
        sections.put("healthNursing", Map.of("specialNote", "sleep changed", "writer", "caregiver"));
        sections.put("functionalRecovery", Map.of("specialNote", "", "writer", ""));
        rawData.put("sections", sections);
        return rawData;
    }

    private Map<String, Object> buildRawDataWithResidentBirth(String birthDate) {
        Map<String, Object> rawData = buildRawData();
        rawData.put("resident", Map.of("birthDate", birthDate));
        return rawData;
    }

    private Map<String, Object> buildRawDataWithResidentRoom(String room) {
        Map<String, Object> rawData = buildRawData();
        rawData.put("resident", Map.of("room", room));
        return rawData;
    }

    private Map<String, Object> buildRawDataWithSpecialNotes(
            String physicalSupportNote,
            String cognitiveCommunicationNote,
            String healthNursingNote,
            String functionalRecoveryNote
    ) {
        Map<String, Object> rawData = new LinkedHashMap<>();
        rawData.put("sheetIndex", 0);
        rawData.put("sheetName", "Page 1");
        rawData.put("recordDate", "2026-04-30");

        Map<String, Object> sections = new LinkedHashMap<>();
        sections.put("physicalSupport", Map.of("specialNote", physicalSupportNote, "writer", "caregiver"));
        sections.put("cognitiveCommunication", Map.of("specialNote", cognitiveCommunicationNote, "writer", "caregiver"));
        sections.put("healthNursing", Map.of("specialNote", healthNursingNote, "writer", "caregiver"));
        sections.put("functionalRecovery", Map.of("specialNote", functionalRecoveryNote, "writer", "caregiver"));
        rawData.put("sections", sections);
        return rawData;
    }

    private Resident mockResident(Long id, String name, LocalDate birthDate, String room) {
        Resident resident = Mockito.mock(Resident.class);
        Mockito.lenient().when(resident.getId()).thenReturn(id);
        Mockito.lenient().when(resident.getName()).thenReturn(name);
        Mockito.lenient().when(resident.getBirthDate()).thenReturn(birthDate);
        Mockito.lenient().when(resident.getRoom()).thenReturn(room);
        return resident;
    }
}
