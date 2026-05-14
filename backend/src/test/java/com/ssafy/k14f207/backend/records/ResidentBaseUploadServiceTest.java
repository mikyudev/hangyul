package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.PersonalPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.ResidentBaseUploadService;
import com.ssafy.k14f207.backend.records.service.ResidentBaseWorkbookParser;
import com.ssafy.k14f207.backend.records.service.UploadPendingDecisionStore;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.inOrder;

@ExtendWith(MockitoExtension.class)
class ResidentBaseUploadServiceTest {

    @Mock
    private FacilityRepository facilityRepository;
    @Mock
    private UploadHistoryRepository uploadHistoryRepository;
    @Mock
    private ResidentRepository residentRepository;
    @Mock
    private ResidentGuardianRepository residentGuardianRepository;
    @Mock
    private RawRecordRepository rawRecordRepository;
    @Mock
    private Repository refinedRecordRepository;
    @Mock
    private AppNotificationRepository appNotificationRepository;
    @Mock
    private ProgramParticipantRepository programParticipantRepository;
    @Mock
    private PersonalPhotoRepository personalPhotoRepository;
    @Mock
    private ResidentBaseWorkbookParser residentBaseWorkbookParser;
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
        given(multipartFile.getOriginalFilename()).willReturn("resident-base.xlsx");
    }

    @Test
    @DisplayName("when residents are removed by reupload, participant and personal photo rows are deleted before resident delete")
    void uploadResidentBase_deletesProgramParticipantsBeforeResidents() {
        Resident keepResident = resident(101L, "Kim Hana", LocalDate.of(1950, 1, 1));
        Resident removedResident = resident(202L, "Lee Duri", LocalDate.of(1952, 2, 2));

        ResidentBaseWorkbookParser.ResidentBaseParseResult parseResult =
                new ResidentBaseWorkbookParser.ResidentBaseParseResult(
                        List.of(new ResidentBaseWorkbookParser.ResidentBaseParsedRow(
                                6,
                                "Kim Hana",
                                LocalDate.of(1950, 1, 1),
                                "101",
                                LocalDate.of(2020, 1, 1),
                                null
                        )),
                        0
                );

        given(residentBaseWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                eq(10L),
                eq(UploadKind.RESIDENT_BASE),
                anyString()
        )).willReturn(false);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willAnswer(invocation -> {
            UploadHistory upload = invocation.getArgument(0);
            if (upload.getId() == null) {
                ReflectionTestUtils.setField(upload, "id", 500L);
            }
            return upload;
        });
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L))
                .willReturn(List.of(keepResident, removedResident));
        given(refinedRecordRepository.findByResidentIdIn(List.of(202L))).willReturn(List.of());

        createService().uploadResidentBase(UserPrincipal.create(10L), multipartFile);

        org.mockito.InOrder inOrder = inOrder(programParticipantRepository, personalPhotoRepository, residentRepository);
        inOrder.verify(programParticipantRepository).deleteByResidentIds(List.of(202L));
        inOrder.verify(personalPhotoRepository).deleteByResidentIds(List.of(202L));
        inOrder.verify(residentRepository).deleteAllByIdInBatch(List.of(202L));
    }

    private ResidentBaseUploadService createService() {
        return new ResidentBaseUploadService(
                facilityRepository,
                uploadHistoryRepository,
                residentRepository,
                residentGuardianRepository,
                rawRecordRepository,
                refinedRecordRepository,
                appNotificationRepository,
                programParticipantRepository,
                personalPhotoRepository,
                residentBaseWorkbookParser,
                uploadPendingDecisionStore
        );
    }

    private Resident resident(Long id, String name, LocalDate birthDate) {
        Resident resident = Resident.createForBaseUpload(
                10L,
                name,
                birthDate,
                "101",
                LocalDate.of(2020, 1, 1),
                null
        );
        ReflectionTestUtils.setField(resident, "id", id);
        return resident;
    }
}
