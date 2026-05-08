package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramUploadResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramUploadService;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramWorkbookParser;
import com.ssafy.k14f207.backend.records.service.UploadPendingDecisionStore;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class MonthlyProgramUploadServiceTest {

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private UploadHistoryRepository uploadHistoryRepository;

    @Mock
    private MonthlyProgramRepository monthlyProgramRepository;

    @Mock
    private MonthlyProgramWorkbookParser monthlyProgramWorkbookParser;

    @Mock
    private UploadPendingDecisionStore uploadPendingDecisionStore;

    @Mock
    private MultipartFile multipartFile;

    @BeforeEach
    void stubFacilityLookup() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
    }

    @Test
    @DisplayName("중복 업로드 시 pending 응답 반환")
    void uploadMonthlyProgram_duplicatePending() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("program_month.xls");

        MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult =
                new MonthlyProgramWorkbookParser.MonthlyProgramParseResult(
                        LocalDate.of(2026, 4, 1),
                        "2026-04",
                        "{\"year\":2026,\"month\":4,\"days\":[]}",
                        30,
                        12,
                        18
                );

        given(monthlyProgramWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.MONTHLY_PROGRAM, "2026-04"))
                .willReturn(true);

        UploadHistory pendingUpload = UploadHistory.startPendingDuplicateUpload(
                10L,
                UploadKind.MONTHLY_PROGRAM,
                "program_month.xls",
                "2026-04"
        );
        ReflectionTestUtils.setField(pendingUpload, "id", 501L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(pendingUpload);
        given(uploadPendingDecisionStore.pendingTtlSeconds()).willReturn(600L);

        MonthlyProgramUploadService service = createService();
        MonthlyProgramUploadResponse response = service.uploadMonthlyProgram(userPrincipal, multipartFile);

        assertThat(response.isProcessed()).isFalse();
        assertThat(response.isRequiresDecision()).isTrue();
        assertThat(response.getPendingUploadId()).isEqualTo(501L);
        then(uploadPendingDecisionStore).should().save(any(), any());
    }

    @Test
    @DisplayName("신규 업로드 시 월간 프로그램 저장 성공")
    void uploadMonthlyProgram_success() {
        UserPrincipal userPrincipal = UserPrincipal.create(10L);
        stubBasicFile("program_month.xls");

        MonthlyProgramWorkbookParser.MonthlyProgramParseResult parseResult =
                new MonthlyProgramWorkbookParser.MonthlyProgramParseResult(
                        LocalDate.of(2026, 4, 1),
                        "2026-04",
                        "{\"year\":2026,\"month\":4,\"days\":[]}",
                        30,
                        12,
                        18
                );

        given(monthlyProgramWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, UploadKind.MONTHLY_PROGRAM, "2026-04"))
                .willReturn(false);

        UploadHistory uploadHistory = UploadHistory.startUpload(10L, UploadKind.MONTHLY_PROGRAM, "program_month.xls", "2026-04");
        ReflectionTestUtils.setField(uploadHistory, "id", 801L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        given(monthlyProgramRepository.findByFacility_IdAndMonthStartDate(10L, LocalDate.of(2026, 4, 1)))
                .willReturn(Optional.empty());
        given(monthlyProgramRepository.save(any(MonthlyProgram.class))).willAnswer(invocation -> {
            MonthlyProgram saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 701L);
            return saved;
        });

        MonthlyProgramUploadService service = createService();
        MonthlyProgramUploadResponse response = service.uploadMonthlyProgram(userPrincipal, multipartFile);

        assertThat(response.isProcessed()).isTrue();
        assertThat(response.getUploadId()).isEqualTo(801L);
        assertThat(response.getMonthlyProgramId()).isEqualTo(701L);
        assertThat(response.getTargetPeriod()).isEqualTo("2026-04");
    }

    private MonthlyProgramUploadService createService() {
        return new MonthlyProgramUploadService(
                facilityRepository,
                uploadHistoryRepository,
                monthlyProgramRepository,
                monthlyProgramWorkbookParser,
                uploadPendingDecisionStore
        );
    }

    private void stubBasicFile(String filename) {
        given(multipartFile.isEmpty()).willReturn(false);
        given(multipartFile.getOriginalFilename()).willReturn(filename);
    }
}
