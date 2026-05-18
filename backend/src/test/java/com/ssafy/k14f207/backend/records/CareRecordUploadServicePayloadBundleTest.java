package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MatchStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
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
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class CareRecordUploadServicePayloadBundleTest {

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
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
    }

    @Test
    @DisplayName("refine payload contains only bundled special notes with resident names masked")
    void uploadCareRecords_refinePayloadUsesBundledSpecialNotes() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        given(multipartFile.isEmpty()).willReturn(false);
        given(multipartFile.getOriginalFilename()).willReturn("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "Alice",
                        LocalDate.of(2026, 4, 30),
                        buildRawDataWithSpecialNotes(
                                "Alice walked with Bob",
                                "Carol talked to Alice",
                                "Alice blood pressure checked",
                                "Asked Bob guardian"
                        )
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident self = mockResident(310L, "Alice");
        Resident otherA = mockResident(311L, "Bob");
        Resident otherB = mockResident(312L, "Carol");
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
                "Alice",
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
        assertThat(specialNotes).containsOnlyKeys("healthBundle", "activityBundle");

        String healthBundle = specialNotes.get("healthBundle");
        String activityBundle = specialNotes.get("activityBundle");

        assertThat(healthBundle).contains("blood pressure checked");
        assertThat(healthBundle).contains("talked to");
        assertThat(activityBundle).contains("walked with");
        assertThat(activityBundle).contains("guardian");

        assertThat(healthBundle).doesNotContain("Alice").doesNotContain("Bob").doesNotContain("Carol");
        assertThat(activityBundle).doesNotContain("Alice").doesNotContain("Bob").doesNotContain("Carol");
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

    private Resident mockResident(Long id, String name) {
        Resident resident = mock(Resident.class);
        org.mockito.Mockito.lenient().when(resident.getId()).thenReturn(id);
        org.mockito.Mockito.lenient().when(resident.getName()).thenReturn(name);
        return resident;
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
}
