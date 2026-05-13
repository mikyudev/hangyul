package com.ssafy.k14f207.backend.management;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.dto.request.FacilityUpsertRequest;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityGuardianRepository;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.management.service.ManagementCommandService;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.PersonalPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.inOrder;

@ExtendWith(MockitoExtension.class)
class ManagementCommandServiceTest {

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private ResidentRepository residentRepository;

    @Mock
    private GuardianRepository guardianRepository;

    @Mock
    private ResidentGuardianRepository residentGuardianRepository;

    @Mock
    private FacilityGuardianRepository facilityGuardianRepository;

    @Mock
    private RawRecordRepository rawRecordRepository;

    @Mock
    private Repository refinedRecordRepository;

    @Mock
    private AppNotificationRepository appNotificationRepository;

    @Mock
    private PersonalPhotoRepository personalPhotoRepository;

    @Mock
    private ProgramParticipantRepository programParticipantRepository;

    @Mock
    private ManagementQueryService managementQueryService;

    @InjectMocks
    private ManagementCommandService managementCommandService;

    private FacilityUpsertRequest facilityUpsertRequest;

    @BeforeEach
    void setUp() {
        facilityUpsertRequest = new FacilityUpsertRequest();
        ReflectionTestUtils.setField(facilityUpsertRequest, "name", "Test Facility");
        ReflectionTestUtils.setField(facilityUpsertRequest, "contactPhone", "01012341234");
        ReflectionTestUtils.setField(facilityUpsertRequest, "contactEmail", "facility@test.local");
        ReflectionTestUtils.setField(
                facilityUpsertRequest,
                "contractStartedAt",
                OffsetDateTime.parse("2026-05-01T00:00:00+09:00")
        );
        ReflectionTestUtils.setField(
                facilityUpsertRequest,
                "contractEndedAt",
                OffsetDateTime.parse("2027-05-01T00:00:00+09:00")
        );
        ReflectionTestUtils.setField(facilityUpsertRequest, "sendTime", java.time.LocalTime.of(17, 30));
    }

    @Test
    @DisplayName("create facility success")
    void createFacility_success() {
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.empty());
        given(facilityRepository.save(any(Facility.class))).willAnswer(invocation -> {
            Facility saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 900L);
            return saved;
        });

        FacilityDetailResponse response = managementCommandService.createFacility(UserPrincipal.create(10L), facilityUpsertRequest);

        assertThat(response.getFacilityId()).isEqualTo(900L);
        assertThat(response.getName()).isEqualTo("Test Facility");
        assertThat(response.getContactPhone()).isEqualTo("01012341234");
        assertThat(response.getContactEmail()).isEqualTo("facility@test.local");
        assertThat(response.getSendTime()).isEqualTo(java.time.LocalTime.of(17, 30));
    }

    @Test
    @DisplayName("create facility fails when facility already exists")
    void createFacility_fail_whenAlreadyExists() {
        Facility existing = Facility.builder()
                .userId(10L)
                .name("Existing")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(existing, "id", 1L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(existing));

        assertThatThrownBy(() -> managementCommandService.createFacility(UserPrincipal.create(10L), facilityUpsertRequest))
                .isInstanceOfSatisfying(BusinessException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST);
                    assertThat(exception.getMessage()).contains("already exists");
                });

        then(facilityRepository).should(never()).save(any(Facility.class));
    }

    @Test
    @DisplayName("update facility success")
    void updateFacility_success() {
        Facility existing = Facility.create(
                10L,
                "Before",
                "01011112222",
                "before@test.local",
                OffsetDateTime.parse("2026-01-01T00:00:00+09:00"),
                null,
                java.time.LocalTime.of(15, 0)
        );
        ReflectionTestUtils.setField(existing, "id", 900L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(existing));

        FacilityDetailResponse response = managementCommandService.updateFacility(UserPrincipal.create(10L), facilityUpsertRequest);

        assertThat(response.getFacilityId()).isEqualTo(900L);
        assertThat(response.getName()).isEqualTo("Test Facility");
        assertThat(response.getContactPhone()).isEqualTo("01012341234");
        assertThat(response.getContactEmail()).isEqualTo("facility@test.local");
        assertThat(response.getContractStartedAt()).isEqualTo(OffsetDateTime.parse("2026-05-01T00:00:00+09:00"));
        assertThat(response.getContractEndedAt()).isEqualTo(OffsetDateTime.parse("2027-05-01T00:00:00+09:00"));
        assertThat(response.getSendTime()).isEqualTo(java.time.LocalTime.of(17, 30));
    }

    @Test
    @DisplayName("update facility fails when facility not found")
    void updateFacility_fail_whenNotFound() {
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.empty());

        assertThatThrownBy(() -> managementCommandService.updateFacility(UserPrincipal.create(10L), facilityUpsertRequest))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.FORBIDDEN));
    }

    @Test
    @DisplayName("단건 어르신 삭제 시 program participant를 포함한 연관 데이터가 먼저 정리된다")
    void deleteResident_deletesProgramParticipantsBeforeResidentDelete() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 1L)).willReturn(Optional.of(mockResident()));
        given(refinedRecordRepository.findByResidentIdIn(List.of(101L))).willReturn(List.of());

        managementCommandService.deleteResident(UserPrincipal.create(10L), 101L);

        org.mockito.InOrder inOrder = inOrder(programParticipantRepository, personalPhotoRepository, residentRepository);
        inOrder.verify(programParticipantRepository).deleteByResidentIds(List.of(101L));
        inOrder.verify(personalPhotoRepository).deleteByResidentIds(List.of(101L));
        inOrder.verify(residentRepository).deleteAllByIdInBatch(List.of(101L));
    }

    @Test
    @DisplayName("guardian hard delete includes notification cleanup when no facility links remain")
    void deleteGuardian_deletesNotificationsAndGuardianWhenNoFacilityLinksRemain() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(guardianRepository.findByIdAndFacilityId(201L, 1L)).willReturn(Optional.of(mockGuardian()));
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(1L))
                .willReturn(List.of(residentWithId(101L)));
        given(facilityGuardianRepository.countByGuardian_Id(201L)).willReturn(0L);

        managementCommandService.deleteGuardian(UserPrincipal.create(10L), 201L);

        then(residentGuardianRepository).should().deleteByResidentIdInAndGuardianIdIn(List.of(101L), List.of(201L));
        then(facilityGuardianRepository).should().deleteByFacility_IdAndGuardian_Id(1L, 201L);
        then(appNotificationRepository).should().deleteByGuardian_Id(201L);
        then(residentGuardianRepository).should().deleteByGuardianId(201L);
        then(guardianRepository).should().deleteById(201L);
    }

    @Test
    @DisplayName("guardian is not hard-deleted when linked to another facility")
    void deleteGuardian_skipsHardDeleteWhenLinkedToAnotherFacility() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(guardianRepository.findByIdAndFacilityId(201L, 1L)).willReturn(Optional.of(mockGuardian()));
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(1L))
                .willReturn(List.of(residentWithId(101L)));
        given(facilityGuardianRepository.countByGuardian_Id(201L)).willReturn(1L);

        managementCommandService.deleteGuardian(UserPrincipal.create(10L), 201L);

        then(residentGuardianRepository).should().deleteByResidentIdInAndGuardianIdIn(List.of(101L), List.of(201L));
        then(facilityGuardianRepository).should().deleteByFacility_IdAndGuardian_Id(1L, 201L);
        then(appNotificationRepository).should(never()).deleteByGuardian_Id(201L);
        then(residentGuardianRepository).should(never()).deleteByGuardianId(201L);
        then(guardianRepository).should(never()).deleteById(201L);
    }

    @Test
    @DisplayName("보호자 수신 상태를 CONSENTED로 변경한다")
    void updateGuardianConsent_consented_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);
        ResidentGuardian residentGuardian = ResidentGuardian.createPending(101L, 201L, "딸");
        ResidentDetailResponse detailResponse = ResidentDetailResponse.builder().residentId(101L).build();

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 1L)).willReturn(Optional.of(mockResident()));
        given(guardianRepository.findByIdAndFacilityId(201L, 1L)).willReturn(Optional.of(mockGuardian()));
        given(residentGuardianRepository.findByResidentIdAndGuardianId(101L, 201L)).willReturn(Optional.of(residentGuardian));
        given(managementQueryService.getResidentDetail(any(UserPrincipal.class), anyLong())).willReturn(detailResponse);

        ResidentDetailResponse result = managementCommandService.updateGuardianConsent(
                UserPrincipal.create(10L),
                101L,
                201L,
                ConsentStatus.CONSENTED
        );

        assertThat(result.getResidentId()).isEqualTo(101L);
        assertThat(residentGuardian.getConsentStatus()).isEqualTo(ConsentStatus.CONSENTED);
        assertThat(residentGuardian.getConsentGivenAt()).isNotNull();
    }

    @Test
    @DisplayName("보호자 수신 상태를 REVOKED로 변경하면 consentGivenAt을 비운다")
    void updateGuardianConsent_revoked_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);
        ResidentGuardian residentGuardian = ResidentGuardian.createPending(101L, 201L, "딸");
        residentGuardian.updateConsent(ConsentStatus.CONSENTED, OffsetDateTime.parse("2026-05-01T10:00:00+09:00"));
        ResidentDetailResponse detailResponse = ResidentDetailResponse.builder().residentId(101L).build();

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 1L)).willReturn(Optional.of(mockResident()));
        given(guardianRepository.findByIdAndFacilityId(201L, 1L)).willReturn(Optional.of(mockGuardian()));
        given(residentGuardianRepository.findByResidentIdAndGuardianId(101L, 201L)).willReturn(Optional.of(residentGuardian));
        given(managementQueryService.getResidentDetail(any(UserPrincipal.class), anyLong())).willReturn(detailResponse);

        ResidentDetailResponse result = managementCommandService.updateGuardianConsent(
                UserPrincipal.create(10L),
                101L,
                201L,
                ConsentStatus.REVOKED
        );

        assertThat(result.getResidentId()).isEqualTo(101L);
        assertThat(residentGuardian.getConsentStatus()).isEqualTo(ConsentStatus.REVOKED);
        assertThat(residentGuardian.getConsentGivenAt()).isNull();
    }

    @Test
    @DisplayName("PENDING 상태로는 수신 상태를 변경할 수 없다")
    void updateGuardianConsent_invalidStatus() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));

        assertThatThrownBy(() -> managementCommandService.updateGuardianConsent(
                UserPrincipal.create(10L),
                101L,
                201L,
                ConsentStatus.PENDING
        )).isInstanceOfSatisfying(BusinessException.class, exception -> {
            assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST);
            assertThat(exception.getMessage()).contains("CONSENTED 또는 REVOKED");
        });
    }

    @Test
    @DisplayName("어르신과 보호자 연결 정보가 없으면 예외를 던진다")
    void updateGuardianConsent_mappingMissing() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 1L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 1L)).willReturn(Optional.of(mockResident()));
        given(guardianRepository.findByIdAndFacilityId(201L, 1L)).willReturn(Optional.of(mockGuardian()));
        given(residentGuardianRepository.findByResidentIdAndGuardianId(101L, 201L)).willReturn(Optional.empty());

        assertThatThrownBy(() -> managementCommandService.updateGuardianConsent(
                UserPrincipal.create(10L),
                101L,
                201L,
                ConsentStatus.CONSENTED
        )).isInstanceOfSatisfying(BusinessException.class, exception -> {
            assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST);
            assertThat(exception.getMessage()).contains("연결 정보를 찾을 수 없습니다");
        });

        then(managementQueryService).should(never()).getResidentDetail(any(), eq(101L));
    }

    private com.ssafy.k14f207.backend.records.domain.Resident mockResident() {
        return org.mockito.Mockito.mock(com.ssafy.k14f207.backend.records.domain.Resident.class);
    }

    private com.ssafy.k14f207.backend.records.domain.Resident residentWithId(Long id) {
        com.ssafy.k14f207.backend.records.domain.Resident resident =
                com.ssafy.k14f207.backend.records.domain.Resident.createForBaseUpload(
                        1L,
                        "Resident-" + id,
                        java.time.LocalDate.of(1950, 1, 1),
                        "101",
                        java.time.LocalDate.of(2020, 1, 1),
                        null
                );
        ReflectionTestUtils.setField(resident, "id", id);
        return resident;
    }

    private com.ssafy.k14f207.backend.management.entity.Guardian mockGuardian() {
        return org.mockito.Mockito.mock(com.ssafy.k14f207.backend.management.entity.Guardian.class);
    }
}
