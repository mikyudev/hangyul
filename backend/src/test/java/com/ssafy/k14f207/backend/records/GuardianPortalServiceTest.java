package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.service.GuardianPortalService;
import com.ssafy.k14f207.backend.user.entity.AuthProvider;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.entity.UserType;
import com.ssafy.k14f207.backend.user.repository.UserRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class GuardianPortalServiceTest {

    @Mock
    private GuardianRepository guardianRepository;

    @Mock
    private ResidentGuardianRepository residentGuardianRepository;

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ResidentRepository residentRepository;

    @Mock
    private Repository refinedRecordRepository;

    @Mock
    private RawRecordRepository rawRecordRepository;

    @Mock
    private MonthlyProgramRepository monthlyProgramRepository;

    @Mock
    private ProgramRepository programRepository;

    @Mock
    private ProgramParticipantRepository programParticipantRepository;

    @Mock
    private ProgramPhotoRepository programPhotoRepository;

    @Mock
    private ObjectStorageService objectStorageService;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private GuardianPortalService guardianPortalService;

    @Test
    @DisplayName("guardian detail includes the resident facility name and contact phone")
    void getResidentDetail_includesFacilityIdentity() {
        Facility facility = Facility.create(
                10L,
                "Real Facility",
                "02-1234-5678",
                null,
                OffsetDateTime.parse("2026-01-01T00:00:00+09:00"),
                null,
                null
        );
        ReflectionTestUtils.setField(facility, "id", 20L);

        Resident resident = Resident.createForBaseUpload(
                20L,
                "Hong Resident",
                LocalDate.of(1940, 1, 1),
                "101",
                LocalDate.of(2025, 1, 1),
                null
        );
        ReflectionTestUtils.setField(resident, "id", 101L);

        User user = User.builder()
                .name("Guardian User")
                .phone("010-1234-5678")
                .provider(AuthProvider.kakao)
                .userType(UserType.GUARDIAN)
                .build();

        Guardian guardian = Guardian.createForBaseUpload(
                "Guardian User",
                LocalDate.of(1970, 1, 1),
                "01012345678"
        );
        ReflectionTestUtils.setField(guardian, "id", 201L);

        ResidentGuardian link = ResidentGuardian.createPending(101L, 201L, "Daughter");
        link.updateConsent(ConsentStatus.CONSENTED, OffsetDateTime.parse("2026-05-01T00:00:00+09:00"));

        RefinedRecord detail = mock(RefinedRecord.class);
        given(detail.getId()).willReturn(3001L);
        given(detail.getResident()).willReturn(resident);
        given(detail.getRecordDate()).willReturn(LocalDate.of(2026, 5, 10));
        given(detail.getRawRecordId()).willReturn(5001L);
        given(detail.getCurrentText()).willReturn("{\"health\":\"stable\"}");

        RawRecord rawRecord = mock(RawRecord.class);
        given(rawRecord.getRawData()).willReturn("{\"rawKey\":\"rawValue\"}");

        given(residentRepository.findById(101L)).willReturn(Optional.of(resident));
        given(userRepository.findById(501L)).willReturn(Optional.of(user));
        given(residentGuardianRepository.findByResidentIdAndConsentStatus(101L, ConsentStatus.CONSENTED))
                .willReturn(List.of(link));
        given(guardianRepository.findAllById(anyCollection())).willReturn(List.of(guardian));
        given(refinedRecordRepository.findByIdAndResident_IdAndApprovalStatus(
                3001L,
                101L,
                ApprovalStatus.APPROVED
        )).willReturn(Optional.of(detail));
        given(rawRecordRepository.findById(5001L)).willReturn(Optional.of(rawRecord));
        given(programParticipantRepository.findAttendedWithProgramByResidentIdAndTargetDate(
                101L,
                LocalDate.of(2026, 5, 10)
        )).willReturn(List.of());
        given(facilityRepository.findById(20L)).willReturn(Optional.of(facility));

        GuardianPortalDetailResponse response = guardianPortalService.getResidentDetail(
                UserPrincipal.create(501L),
                101L,
                3001L,
                20L
        );

        assertThat(response.getFacilityName()).isEqualTo("Real Facility");
        assertThat(response.getFacilityContactPhone()).isEqualTo("02-1234-5678");
    }
}
