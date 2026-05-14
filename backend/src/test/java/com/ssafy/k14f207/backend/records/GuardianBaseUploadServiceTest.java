package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.repository.FacilityGuardianRepository;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import com.ssafy.k14f207.backend.records.service.GuardianBaseUploadService;
import com.ssafy.k14f207.backend.records.service.GuardianBaseWorkbookParser;
import com.ssafy.k14f207.backend.records.service.UploadPendingDecisionStore;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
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
class GuardianBaseUploadServiceTest {

    @Mock
    private FacilityRepository facilityRepository;
    @Mock
    private UploadHistoryRepository uploadHistoryRepository;
    @Mock
    private ResidentRepository residentRepository;
    @Mock
    private GuardianRepository guardianRepository;
    @Mock
    private FacilityGuardianRepository facilityGuardianRepository;
    @Mock
    private ResidentGuardianRepository residentGuardianRepository;
    @Mock
    private AppNotificationRepository appNotificationRepository;
    @Mock
    private GuardianBaseWorkbookParser guardianBaseWorkbookParser;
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
        given(multipartFile.getOriginalFilename()).willReturn("guardian-base.xlsx");
    }

    @Test
    @DisplayName("when guardian is removed by reupload, notification is deleted before guardian hard delete")
    void uploadGuardianBase_hardDeletesUnlinkedGuardianWithNotificationCleanup() {
        Resident resident = resident(101L, "Kim Hana", LocalDate.of(1950, 1, 1));
        Guardian removedGuardian = Guardian.createForBaseUpload("Lee Parent", null, "01011112222");
        ReflectionTestUtils.setField(removedGuardian, "id", 301L);
        Facility facility = facilityRepository.findByUserId(10L).orElseThrow();
        FacilityGuardian existingLink = FacilityGuardian.link(facility, removedGuardian);

        GuardianBaseWorkbookParser.GuardianBaseParseResult parseResult =
                new GuardianBaseWorkbookParser.GuardianBaseParseResult(
                        List.of(new GuardianBaseWorkbookParser.GuardianBaseParsedRow(
                                6,
                                "Kim Hana",
                                LocalDate.of(1950, 1, 1),
                                List.of()
                        )),
                        0,
                        0
                );

        given(guardianBaseWorkbookParser.parse(multipartFile)).willReturn(parseResult);
        given(uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                eq(10L),
                eq(UploadKind.GUARDIAN_BASE),
                anyString()
        )).willReturn(false);
        given(uploadHistoryRepository.save(any(UploadHistory.class))).willAnswer(invocation -> {
            UploadHistory upload = invocation.getArgument(0);
            if (upload.getId() == null) {
                ReflectionTestUtils.setField(upload, "id", 700L);
            }
            return upload;
        });
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(10L)).willReturn(List.of(resident));
        given(facilityGuardianRepository.findByFacility_Id(10L)).willReturn(List.of(existingLink));
        given(residentGuardianRepository.findByResidentIdIn(List.of(101L))).willReturn(List.of());
        given(facilityGuardianRepository.countByGuardian_Id(301L)).willReturn(0L);

        createService().uploadGuardianBase(UserPrincipal.create(10L), multipartFile);

        then(residentGuardianRepository).should().deleteByResidentIdInAndGuardianIdIn(List.of(101L), Set.of(301L));
        then(facilityGuardianRepository).should().deleteByFacility_IdAndGuardian_IdIn(10L, Set.of(301L));

        org.mockito.InOrder inOrder = inOrder(appNotificationRepository, residentGuardianRepository, guardianRepository);
        inOrder.verify(appNotificationRepository).deleteByGuardian_Id(301L);
        inOrder.verify(residentGuardianRepository).deleteByGuardianId(301L);
        inOrder.verify(guardianRepository).deleteById(301L);
    }

    private GuardianBaseUploadService createService() {
        return new GuardianBaseUploadService(
                facilityRepository,
                uploadHistoryRepository,
                residentRepository,
                guardianRepository,
                facilityGuardianRepository,
                residentGuardianRepository,
                appNotificationRepository,
                guardianBaseWorkbookParser,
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
