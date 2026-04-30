package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.repository.GuardianReferenceRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.CareRecordParsedSheet;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
import com.ssafy.k14f207.backend.records.service.CareRecordWorkbookParser;
import com.ssafy.k14f207.backend.records.service.RefineRequestEnvelope;
import com.ssafy.k14f207.backend.records.service.RefineRequestPublisher;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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
    private Repository refinedRecordRepository;

    @Mock
    private CareRecordWorkbookParser workbookParser;

    @Mock
    private RefineRequestPublisher refineRequestPublisher;

    @Mock
    private MultipartFile multipartFile;

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("중복 승인 없는 업로드는 경고 후 즉시 종료")
    void uploadCareRecords_duplicateWithoutApproval() {
        authenticate(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "가나다",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, com.ssafy.k14f207.backend.records.domain.UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(true);

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(multipartFile, false);

        assertThat(response.isProcessed()).isFalse();
        assertThat(response.isDuplicateDetected()).isTrue();
        assertThat(response.getCreatedRawRecordCount()).isZero();
        then(uploadHistoryRepository).should().existsByFacilityIdAndKindAndTargetPeriod(10L, com.ssafy.k14f207.backend.records.domain.UploadKind.CARE_RECORD, "2026-04-30");
        then(uploadHistoryRepository).shouldHaveNoMoreInteractions();
        then(refineRequestPublisher).shouldHaveNoInteractions();
    }

    @Test
    @DisplayName("중복 승인 후 업로드는 저장 및 refine-request 발행")
    void uploadCareRecords_successWithDuplicateApproval() {
        authenticate(10L);
        stubBasicFile("sample.xls");

        List<CareRecordParsedSheet> parsedSheets = List.of(
                new CareRecordParsedSheet(
                        0,
                        "Page 1",
                        "가나다",
                        LocalDate.of(2026, 4, 30),
                        buildRawData()
                )
        );

        given(workbookParser.parse(multipartFile)).willReturn(parsedSheets);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(10L, com.ssafy.k14f207.backend.records.domain.UploadKind.CARE_RECORD, "2026-04-30"))
                .willReturn(true);

        UploadHistory uploadHistory = UploadHistory.startCareRecordUpload(10L, "sample.xls", "2026-04-30");
        ReflectionTestUtils.setField(uploadHistory, "id", 500L);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willReturn(uploadHistory);

        Resident resident = org.mockito.Mockito.mock(Resident.class);
        given(resident.getId()).willReturn(300L);
        given(residentRepository.findByFacilityIdAndName(10L, "가나다")).willReturn(Optional.of(resident));
        given(guardianReferenceRepository.existsByFacilityIdAndResidentId(10L, 300L)).willReturn(true);
        given(refinedRecordRepository.findByResidentIdAndRecordDate(300L, LocalDate.of(2026, 4, 30)))
                .willReturn(Optional.empty());

        RawRecord rawRecord = RawRecord.create(
                10L,
                uploadHistory,
                resident,
                "가나다",
                LocalDate.of(2026, 4, 30),
                "{}",
                com.ssafy.k14f207.backend.records.domain.MatchStatus.AUTO_MATCHED
        );
        ReflectionTestUtils.setField(rawRecord, "id", 700L);
        given(rawRecordRepository.save(any(RawRecord.class))).willReturn(rawRecord);
        given(refinedRecordRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        CareRecordUploadService service = createService();
        CareRecordUploadResponse response = service.uploadCareRecords(multipartFile, true);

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
    @DisplayName("인증 없는 요청은 401 예외")
    void uploadCareRecords_unauthorized() {
        CareRecordUploadService service = createService();

        assertThatThrownBy(() -> service.uploadCareRecords(multipartFile, false))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    private CareRecordUploadService createService() {
        return new CareRecordUploadService(
                uploadHistoryRepository,
                rawRecordRepository,
                residentRepository,
                guardianReferenceRepository,
                refinedRecordRepository,
                workbookParser,
                refineRequestPublisher,
                new ObjectMapper()
        );
    }

    private void authenticate(Long userId) {
        UserPrincipal principal = UserPrincipal.create(userId);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities())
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
        sections.put("physicalSupport", Map.of("specialNote", "식사량 저하", "writer", "홍길동"));
        sections.put("cognitiveCommunication", Map.of("specialNote", "", "writer", ""));
        sections.put("healthNursing", Map.of("specialNote", "혈압 변동", "writer", "홍길동"));
        sections.put("functionalRecovery", Map.of("specialNote", "", "writer", ""));
        rawData.put("sections", sections);
        return rawData;
    }
}
