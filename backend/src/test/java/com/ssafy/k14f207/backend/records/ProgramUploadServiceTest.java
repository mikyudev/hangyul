package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.dto.response.ProgramUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.ProgramUploadService;
import com.ssafy.k14f207.backend.records.service.ProgramWorkbookParser;
import com.ssafy.k14f207.backend.records.service.UploadPendingDecisionStore;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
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
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith(MockitoExtension.class)
class ProgramUploadServiceTest {

    @Mock
    private FacilityRepository facilityRepository;
    @Mock
    private UploadHistoryRepository uploadHistoryRepository;
    @Mock
    private ResidentRepository residentRepository;
    @Mock
    private ProgramRepository programRepository;
    @Mock
    private ProgramParticipantRepository programParticipantRepository;
    @Mock
    private ProgramPhotoRepository programPhotoRepository;
    @Mock
    private ProgramWorkbookParser programWorkbookParser;
    @Mock
    private UploadPendingDecisionStore uploadPendingDecisionStore;
    @Mock
    private MultipartFile multipartFile;

    @BeforeEach
    void setupFacility() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(multipartFile.isEmpty()).willReturn(false);
        given(multipartFile.getOriginalFilename()).willReturn("program_a.xls");
    }

    @Test
    @DisplayName("homonym mismatch marks the whole group failed")
    void uploadPrograms_homonymCountMismatch_allFailed() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        ProgramWorkbookParser.ProgramParseResult parseResult = singleSheetParseResult(
                "2026-04-01",
                List.of(
                        participant(28, "홍길동", true),
                        participant(29, "김영희", true)
                )
        );

        stubBasicUpload(parseResult);
        given(residentRepository.findAllByFacilityIdAndNameOrderByIdAsc(10L, "홍길동"))
                .willReturn(List.of(resident(101L, "홍길동"), resident(102L, "홍길동")));
        given(residentRepository.findAllByFacilityIdAndNameOrderByIdAsc(10L, "김영희"))
                .willReturn(List.of(resident(201L, "김영희")));

        ProgramUploadService service = createService();
        ProgramUploadResponse response = service.uploadPrograms(userPrincipal, multipartFile);

        assertThat(response.getMatchedParticipantCount()).isEqualTo(1);
        assertThat(response.getUnmatchedParticipantCount()).isEqualTo(1);

        ArgumentCaptor<ProgramParticipant> participantCaptor = ArgumentCaptor.forClass(ProgramParticipant.class);
        then(programParticipantRepository).should(times(2)).save(participantCaptor.capture());
        List<ProgramParticipant> saved = participantCaptor.getAllValues();
        assertThat(saved.get(0).getRawResidentName()).isEqualTo("홍길동");
        assertThat(saved.get(0).getResident()).isNull();
        assertThat(saved.get(1).getRawResidentName()).isEqualTo("김영희");
        assertThat(saved.get(1).getResident()).isNotNull();
        assertThat(saved.get(1).getResident().getId()).isEqualTo(201L);
    }

    @Test
    @DisplayName("homonym equal count maps sequentially")
    void uploadPrograms_homonymCountEqual_sequentialMatch() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        ProgramWorkbookParser.ProgramParseResult parseResult = singleSheetParseResult(
                "2026-04-01",
                List.of(
                        participant(28, "홍길동", true),
                        participant(29, "홍길동", false)
                )
        );

        stubBasicUpload(parseResult);
        given(residentRepository.findAllByFacilityIdAndNameOrderByIdAsc(10L, "홍길동"))
                .willReturn(List.of(resident(101L, "홍길동"), resident(102L, "홍길동")));

        ProgramUploadService service = createService();
        ProgramUploadResponse response = service.uploadPrograms(userPrincipal, multipartFile);

        assertThat(response.getMatchedParticipantCount()).isEqualTo(2);
        assertThat(response.getUnmatchedParticipantCount()).isEqualTo(0);

        ArgumentCaptor<ProgramParticipant> participantCaptor = ArgumentCaptor.forClass(ProgramParticipant.class);
        then(programParticipantRepository).should(times(2)).save(participantCaptor.capture());
        List<ProgramParticipant> saved = participantCaptor.getAllValues();
        assertThat(saved.get(0).getResident().getId()).isEqualTo(101L);
        assertThat(saved.get(1).getResident().getId()).isEqualTo(102L);
    }

    @Test
    @DisplayName("multi-date overlap returns pending duplicate response")
    void uploadPrograms_overlappingDates_returnsPendingDuplicate() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        ProgramWorkbookParser.ProgramParseResult parseResult = new ProgramWorkbookParser.ProgramParseResult(
                LocalDate.of(2026, 4, 1),
                "2026-04-01~2026-04-02",
                List.of(LocalDate.of(2026, 4, 1), LocalDate.of(2026, 4, 2)),
                List.of(
                        sheet("report1", "2026-04-01", List.of(participant(28, "홍길동", true))),
                        sheet("report2", "2026-04-02", List.of(participant(28, "김영희", true)))
                )
        );

        given(programWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(programRepository.findDistinctTargetDatesIn(10L, parseResult.targetDates()))
                .willReturn(List.of(LocalDate.of(2026, 4, 2)));
        given(uploadPendingDecisionStore.pendingTtlSeconds()).willReturn(600L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willAnswer(invocation -> {
            UploadHistory upload = invocation.getArgument(0);
            if (upload.getId() == null) {
                ReflectionTestUtils.setField(upload, "id", 990L);
            }
            return upload;
        });

        ProgramUploadService service = createService();
        ProgramUploadResponse response = service.uploadPrograms(userPrincipal, multipartFile);

        assertThat(response.isDuplicateDetected()).isTrue();
        assertThat(response.isRequiresDecision()).isTrue();
        assertThat(response.getPendingUploadId()).isEqualTo(990L);
        assertThat(response.getTargetDates()).containsExactly("2026-04-01", "2026-04-02");
        assertThat(response.getOverlappingDates()).containsExactly("2026-04-02");
        then(programRepository).should(never()).save(any(Program.class));
    }

    private void stubBasicUpload(ProgramWorkbookParser.ProgramParseResult parseResult) {
        given(programWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(programRepository.findDistinctTargetDatesIn(10L, parseResult.targetDates()))
                .willReturn(List.of());
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willAnswer(invocation -> {
            UploadHistory upload = invocation.getArgument(0);
            if (upload.getId() == null) {
                ReflectionTestUtils.setField(upload, "id", 900L);
            }
            return upload;
        });
        given(programRepository.save(any(Program.class))).willAnswer(invocation -> {
            Program program = invocation.getArgument(0);
            if (program.getId() == null) {
                ReflectionTestUtils.setField(program, "id", 500L);
            }
            return program;
        });
        given(programParticipantRepository.save(any(ProgramParticipant.class))).willAnswer(invocation -> invocation.getArgument(0));
    }

    private ProgramUploadService createService() {
        return new ProgramUploadService(
                facilityRepository,
                uploadHistoryRepository,
                residentRepository,
                programRepository,
                programParticipantRepository,
                programPhotoRepository,
                programWorkbookParser,
                uploadPendingDecisionStore
        );
    }

    private ProgramWorkbookParser.ProgramParseResult singleSheetParseResult(
            String targetDateText,
            List<ProgramWorkbookParser.ProgramParticipantParsedRow> participants
    ) {
        LocalDate targetDate = LocalDate.parse(targetDateText);
        ProgramWorkbookParser.ProgramParsedSheet sheet = sheet("report1", targetDateText, participants);
        return new ProgramWorkbookParser.ProgramParseResult(
                targetDate,
                targetDateText,
                List.of(targetDate),
                List.of(sheet)
        );
    }

    private ProgramWorkbookParser.ProgramParsedSheet sheet(
            String sheetName,
            String targetDateText,
            List<ProgramWorkbookParser.ProgramParticipantParsedRow> participants
    ) {
        LocalDate targetDate = LocalDate.parse(targetDateText);
        return new ProgramWorkbookParser.ProgramParsedSheet(
                sheetName,
                targetDate,
                "종이접기",
                "인지A",
                "[인지] 종이접기",
                targetDateText + " 14:00~15:00",
                "작성자",
                "프로그램실",
                "진행자",
                "목표",
                "진행",
                "평가",
                "{\"programName\":\"종이접기\"}",
                participants
        );
    }

    private ProgramWorkbookParser.ProgramParticipantParsedRow participant(
            int excelRowNumber,
            String rawResidentName,
            boolean attended
    ) {
        return new ProgramWorkbookParser.ProgramParticipantParsedRow(
                excelRowNumber,
                rawResidentName,
                attended,
                null,
                null,
                null,
                null,
                "{}"
        );
    }

    private Resident resident(Long id, String name) {
        Resident resident = Resident.createForBaseUpload(
                10L,
                name,
                LocalDate.of(1950, 1, 1),
                "101",
                LocalDate.of(2020, 1, 1),
                null
        );
        ReflectionTestUtils.setField(resident, "id", id);
        return resident;
    }

    private static org.mockito.verification.VerificationMode times(int wantedNumberOfInvocations) {
        return org.mockito.Mockito.times(wantedNumberOfInvocations);
    }
}
