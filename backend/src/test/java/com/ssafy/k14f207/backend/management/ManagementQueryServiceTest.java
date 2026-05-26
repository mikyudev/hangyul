package com.ssafy.k14f207.backend.management;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianLinkProjection;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.ManagementCareDetailSummaryProjection;
import com.ssafy.k14f207.backend.records.repository.NotifResidentSummaryProjection;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class ManagementQueryServiceTest {

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private ResidentRepository residentRepository;

    @Mock
    private GuardianRepository guardianRepository;

    @Mock
    private ResidentGuardianRepository residentGuardianRepository;

    @Mock
    private Repository refinedRecordRepository;

    @Mock
    private RawRecordRepository rawRecordRepository;

    @Mock
    private ProgramParticipantRepository programParticipantRepository;

    @Mock
    private ProgramPhotoRepository programPhotoRepository;

    @Mock
    private AppNotificationRepository appNotificationRepository;

    @Mock
    private ObjectStorageService objectStorageService;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private ManagementQueryService managementQueryService;

    @Test
    @DisplayName("facility profile query succeeds")
    void getFacilityDetail_success() {
        Facility facility = Facility.create(
                10L,
                "Test Facility",
                "02-1111-2222",
                "facility@test.com",
                OffsetDateTime.parse("2026-01-01T00:00:00+09:00"),
                OffsetDateTime.parse("2026-12-31T23:59:59+09:00"),
                java.time.LocalTime.of(18, 0)
        );
        ReflectionTestUtils.setField(facility, "id", 50L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));

        FacilityDetailResponse response = managementQueryService.getFacilityDetail(UserPrincipal.create(10L));

        assertThat(response.getFacilityId()).isEqualTo(50L);
        assertThat(response.getName()).isEqualTo("Test Facility");
        assertThat(response.getContactPhone()).isEqualTo("02-1111-2222");
        assertThat(response.getContactEmail()).isEqualTo("facility@test.com");
        assertThat(response.getContractStartedAt()).isEqualTo(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"));
        assertThat(response.getContractEndedAt()).isEqualTo(OffsetDateTime.parse("2026-12-31T23:59:59+09:00"));
        assertThat(response.getSendTime()).isEqualTo(java.time.LocalTime.of(18, 0));
    }

    @Test
    @DisplayName("facility resident detail list query succeeds")
    void listResidentRecordDetails_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        RefinedRecord first = mockRecord(9001L, LocalDate.of(2026, 5, 10), "2026-05-10T20:00:00+09:00");
        RefinedRecord second = mockRecord(9000L, LocalDate.of(2026, 5, 9), "2026-05-09T20:00:00+09:00");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 50L)).willReturn(Optional.of(resident));
        given(refinedRecordRepository.findByResident_IdAndApprovalStatusAndRecordDateBetweenOrderByRecordDateDescIdDesc(
                101L,
                ApprovalStatus.APPROVED,
                LocalDate.of(2026, 5, 1),
                LocalDate.of(2026, 5, 31)
        )).willReturn(List.of(first, second));

        GuardianPortalDetailListResponse response = managementQueryService.listResidentRecordDetails(
                UserPrincipal.create(10L),
                101L,
                "2026-05-01",
                "2026-05-31"
        );

        assertThat(response.getTotalCount()).isEqualTo(2);
        assertThat(response.getDetails()).hasSize(2);
        assertThat(response.getDetails().get(0).getDetailId()).isEqualTo(9001L);
        assertThat(response.getDetails().get(0).getResidentName()).isEqualTo("Hong Gil Dong");
        assertThat(response.getDetails().get(0).getRecordDate()).isEqualTo("2026-05-10");
    }

    @Test
    @DisplayName("resident-guardian links query succeeds")
    void listResidentGuardianLinks_success() {
        Facility facility = mockFacility(10L, 50L);
        ResidentGuardianLinkProjection link = mock(ResidentGuardianLinkProjection.class);
        given(link.getResidentId()).willReturn(101L);
        given(link.getResidentName()).willReturn("Hong Gil Dong");
        given(link.getRoom()).willReturn("101");
        given(link.getGuardianId()).willReturn(201L);
        given(link.getGuardianName()).willReturn("Guardian A");
        given(link.getRelationship()).willReturn("딸");
        given(link.getConsentStatus()).willReturn("CONSENTED");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentGuardianRepository.findResidentGuardianLinksByFacilityId(50L)).willReturn(List.of(link));

        ResidentGuardianLinkListResponse response = managementQueryService.listResidentGuardianLinks(
                UserPrincipal.create(10L)
        );

        assertThat(response.getTotalCount()).isEqualTo(1);
        assertThat(response.getLinks()).hasSize(1);
        assertThat(response.getLinks().get(0).getResidentId()).isEqualTo(101L);
        assertThat(response.getLinks().get(0).getGuardianId()).isEqualTo(201L);
        assertThat(response.getLinks().get(0).getRelationship()).isEqualTo("딸");
        assertThat(response.getLinks().get(0).getConsentStatus()).isEqualTo("CONSENTED");
    }

    @Test
    @DisplayName("from date after to date returns invalid request")
    void listResidentRecordDetails_fail_whenFromAfterTo() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 50L)).willReturn(Optional.of(resident));

        assertThatThrownBy(() -> managementQueryService.listResidentRecordDetails(
                UserPrincipal.create(10L),
                101L,
                "2026-06-01",
                "2026-05-01"
        )).isInstanceOfSatisfying(BusinessException.class, exception ->
                assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST)
        );

        then(refinedRecordRepository).should(never())
                .findByResident_IdAndApprovalStatusAndRecordDateBetweenOrderByRecordDateDescIdDesc(
                        any(),
                        any(),
                        any(),
                        any()
                );
    }

    @Test
    @DisplayName("facility resident detail body query succeeds")
    void getResidentRecordDetail_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        RefinedRecord detail = org.mockito.Mockito.mock(RefinedRecord.class);
        given(detail.getId()).willReturn(3001L);
        given(detail.getResident()).willReturn(resident);
        given(detail.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(detail.getRecordDate()).willReturn(LocalDate.of(2026, 5, 10));
        given(detail.getRawRecordId()).willReturn(5001L);
        given(detail.getCurrentText()).willReturn("{\"health\":\"stable\"}");

        RawRecord rawRecord = org.mockito.Mockito.mock(RawRecord.class);
        given(rawRecord.getRawData()).willReturn("{\"rawKey\":\"rawValue\"}");

        Program program = org.mockito.Mockito.mock(Program.class);
        given(program.getId()).willReturn(77L);
        given(program.getTargetDate()).willReturn(LocalDate.of(2026, 5, 10));
        given(program.getRawData()).willReturn("{\"programName\":\"Music\"}");

        ProgramParticipant participant = org.mockito.Mockito.mock(ProgramParticipant.class);
        given(participant.getProgram()).willReturn(program);
        given(participant.getAttended()).willReturn(Boolean.TRUE);
        given(participant.getRawData()).willReturn("{\"memo\":\"good\"}");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 50L)).willReturn(Optional.of(resident));
        given(refinedRecordRepository.findByIdAndFacilityId(3001L, 50L)).willReturn(Optional.of(detail));
        given(rawRecordRepository.findById(5001L)).willReturn(Optional.of(rawRecord));
        given(programParticipantRepository.findAttendedWithProgramByResidentIdAndTargetDate(
                101L,
                LocalDate.of(2026, 5, 10)
        )).willReturn(List.of(participant));

        GuardianPortalDetailResponse response = managementQueryService.getResidentRecordDetail(
                UserPrincipal.create(10L),
                101L,
                3001L
        );

        assertThat(response.getDetailId()).isEqualTo(3001L);
        assertThat(response.getResidentId()).isEqualTo(101L);
        assertThat(response.getResidentName()).isEqualTo("Hong Gil Dong");
        assertThat(response.getFacilityName()).isEqualTo("Test Facility");
        assertThat(response.getCurrentText().get("health").asText()).isEqualTo("stable");
        assertThat(response.getRawData().get("rawKey").asText()).isEqualTo("rawValue");
        assertThat(response.getPrograms()).hasSize(1);
        assertThat(response.getPrograms().get(0).getProgramId()).isEqualTo(77L);
        assertThat(response.getPrograms().get(0).getProgramRawData().get("programName").asText()).isEqualTo("Music");
    }

    @Test
    @DisplayName("facility resident detail photo page query succeeds")
    void getResidentRecordDetailPhotos_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        RefinedRecord detail = org.mockito.Mockito.mock(RefinedRecord.class);
        given(detail.getResident()).willReturn(resident);
        given(detail.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(detail.getRecordDate()).willReturn(LocalDate.of(2026, 5, 10));

        Program program = org.mockito.Mockito.mock(Program.class);
        given(program.getId()).willReturn(77L);

        ProgramParticipant participant = org.mockito.Mockito.mock(ProgramParticipant.class);
        given(participant.getProgram()).willReturn(program);

        ProgramPhoto photo = org.mockito.Mockito.mock(ProgramPhoto.class);
        given(photo.getId()).willReturn(8801L);
        given(photo.getProgram()).willReturn(program);
        given(photo.getPhotoUrl()).willReturn("program/77/photo.png");
        given(photo.getUploadedAt()).willReturn(OffsetDateTime.parse("2026-05-10T21:00:00+09:00"));

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 50L)).willReturn(Optional.of(resident));
        given(refinedRecordRepository.findByIdAndFacilityId(3001L, 50L)).willReturn(Optional.of(detail));
        given(programParticipantRepository.findAttendedWithProgramByResidentIdAndTargetDate(
                101L,
                LocalDate.of(2026, 5, 10)
        )).willReturn(List.of(participant));
        given(programPhotoRepository.findPageByProgramIds(anyCollection(), any(org.springframework.data.domain.Pageable.class)))
                .willReturn(new PageImpl<>(List.of(photo), PageRequest.of(0, 20), 1));
        given(objectStorageService.createProgramPhotoThumbnailAccessUrl("program/77/photo.png"))
                .willReturn("https://cdn.example.com/program/77/photo-thumb.png");

        GuardianPortalPhotoPageResponse response = managementQueryService.getResidentRecordDetailPhotos(
                UserPrincipal.create(10L),
                101L,
                3001L,
                0,
                20
        );

        assertThat(response.getDetailId()).isEqualTo(3001L);
        assertThat(response.getPage()).isEqualTo(0);
        assertThat(response.getSize()).isEqualTo(20);
        assertThat(response.getTotalElements()).isEqualTo(1);
        assertThat(response.getPhotos()).hasSize(1);
        assertThat(response.getPhotos().get(0).getPhotoId()).isEqualTo(8801L);
        assertThat(response.getPhotos().get(0).getProgramId()).isEqualTo(77L);
        assertThat(response.getPhotos().get(0).getPhotoUrl()).isNull();
        assertThat(response.getPhotos().get(0).getThumbnailUrl())
                .isEqualTo("https://cdn.example.com/program/77/photo-thumb.png");
        then(objectStorageService).should(never()).createProgramPhotoAccessUrl("program/77/photo.png");
    }

    @Test
    @DisplayName("facility resident detail photo original url query succeeds")
    void getResidentRecordDetailPhotoUrl_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        RefinedRecord detail = org.mockito.Mockito.mock(RefinedRecord.class);
        given(detail.getResident()).willReturn(resident);
        given(detail.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(detail.getRecordDate()).willReturn(LocalDate.of(2026, 5, 10));

        Program program = org.mockito.Mockito.mock(Program.class);
        given(program.getId()).willReturn(77L);

        ProgramParticipant participant = org.mockito.Mockito.mock(ProgramParticipant.class);
        given(participant.getProgram()).willReturn(program);

        ProgramPhoto photo = org.mockito.Mockito.mock(ProgramPhoto.class);
        given(photo.getId()).willReturn(8801L);
        given(photo.getPhotoUrl()).willReturn("program/77/photo.png");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByIdAndFacilityId(101L, 50L)).willReturn(Optional.of(resident));
        given(refinedRecordRepository.findByIdAndFacilityId(3001L, 50L)).willReturn(Optional.of(detail));
        given(programParticipantRepository.findAttendedWithProgramByResidentIdAndTargetDate(
                101L,
                LocalDate.of(2026, 5, 10)
        )).willReturn(List.of(participant));
        given(programPhotoRepository.findByIdAndProgram_IdIn(8801L, List.of(77L))).willReturn(Optional.of(photo));
        given(objectStorageService.createProgramPhotoAccessUrl("program/77/photo.png"))
                .willReturn("https://cdn.example.com/program/77/photo.png");

        PhotoAccessUrlResponse response = managementQueryService.getResidentRecordDetailPhotoUrl(
                UserPrincipal.create(10L),
                101L,
                3001L,
                8801L
        );

        assertThat(response.getPhotoId()).isEqualTo(8801L);
        assertThat(response.getPhotoUrl()).isEqualTo("https://cdn.example.com/program/77/photo.png");
    }

    @Test
    @DisplayName("resident management summary query succeeds")
    void listResidentManagementSummary_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");
        Guardian guardian = Guardian.createForBaseUpload("Guardian A", LocalDate.of(1970, 1, 1), "010-1111-2222");
        ReflectionTestUtils.setField(guardian, "id", 201L);

        ResidentGuardian link = mock(ResidentGuardian.class);
        given(link.getResidentId()).willReturn(101L);
        given(link.getGuardianId()).willReturn(201L);
        given(link.getRelationship()).willReturn("Daughter");
        given(link.getConsentStatus()).willReturn(com.ssafy.k14f207.backend.management.entity.ConsentStatus.CONSENTED);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.searchPageByFacilityId(eq(50L), eq("hong"), any(org.springframework.data.domain.Pageable.class)))
                .willReturn(new PageImpl<>(
                        List.of(resident),
                        PageRequest.of(0, 20, Sort.by(Sort.Order.desc("admittedAt"), Sort.Order.desc("id"))),
                        1
                ));
        given(residentGuardianRepository.findByResidentIdIn(List.of(101L))).willReturn(List.of(link));
        given(guardianRepository.findAllById(List.of(201L))).willReturn(List.of(guardian));
        given(guardianRepository.searchByFacilityId(50L, "hong")).willReturn(List.of(guardian));
        given(residentGuardianRepository.findByGuardianIdIn(List.of(201L))).willReturn(List.of(link));
        given(residentRepository.findAllById(anyCollection())).willReturn(List.of(resident));

        var response = managementQueryService.listResidentManagementSummary(
                UserPrincipal.create(10L),
                0,
                20,
                "hong",
                "admittedAt,desc"
        );

        assertThat(response.getTotalElements()).isEqualTo(1);
        assertThat(response.getResidents()).hasSize(1);
        assertThat(response.getResidents().get(0).getGuardianCount()).isEqualTo(1);
        assertThat(response.getGuardians()).hasSize(1);
        assertThat(response.getGuardians().get(0).getConsentStatus()).isEqualTo("CONSENTED");
    }

    @Test
    @DisplayName("care-details summary query succeeds")
    void getCareDetailsSummary_success() {
        Facility facility = mockFacility(10L, 50L);
        Resident resident = mockResident(50L, 101L, "Hong Gil Dong");

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(50L)).willReturn(List.of(resident));
        given(refinedRecordRepository.findApprovedDetailSummariesByFacilityId(50L)).willReturn(List.of(
                new ManagementCareDetailSummaryProjection(
                        3001L,
                        101L,
                        "Hong Gil Dong",
                        "101",
                        LocalDate.parse("2026-05-10"),
                        OffsetDateTime.parse("2026-05-10T20:00:00+09:00")
                )
        ));
        given(appNotificationRepository.findResidentSummariesByFacilityIdAndTargetDateRange(50L, null, null))
                .willReturn(List.of(
                        new NotifResidentSummaryProjection(
                                9001L,
                                801L,
                                3001L,
                                101L,
                                "Hong Gil Dong",
                                "101",
                                21L,
                                "Guardian A",
                                "TPL-A",
                                LocalDate.parse("2026-05-10"),
                                com.ssafy.k14f207.backend.records.domain.NotificationStatus.SENT,
                                OffsetDateTime.parse("2026-05-10T21:00:00+09:00"),
                                OffsetDateTime.parse("2026-05-10T20:59:00+09:00"),
                                null
                        )
                ));

        var response = managementQueryService.getCareDetailsSummary(UserPrincipal.create(10L));

        assertThat(response.getTotalResidentCount()).isEqualTo(1);
        assertThat(response.getResidents().get(0).getDetails()).hasSize(1);
        assertThat(response.getSendHistories()).hasSize(1);
        assertThat(response.getSendHistories().get(0).getNotificationId()).isEqualTo(9001L);
    }

    private Facility mockFacility(Long userId, Long facilityId) {
        Facility facility = Facility.create(
                userId,
                "Test Facility",
                null,
                null,
                OffsetDateTime.parse("2026-01-01T00:00:00+09:00"),
                null,
                null
        );
        ReflectionTestUtils.setField(facility, "id", facilityId);
        return facility;
    }

    private Resident mockResident(Long facilityId, Long residentId, String name) {
        Resident resident = Resident.createForBaseUpload(
                facilityId,
                name,
                LocalDate.of(1940, 1, 1),
                "101",
                LocalDate.of(2025, 1, 1),
                null
        );
        ReflectionTestUtils.setField(resident, "id", residentId);
        return resident;
    }

    private RefinedRecord mockRecord(Long id, LocalDate recordDate, String updatedAt) {
        RefinedRecord record = org.mockito.Mockito.mock(RefinedRecord.class);
        given(record.getId()).willReturn(id);
        given(record.getRecordDate()).willReturn(recordDate);
        given(record.getUpdatedAt()).willReturn(OffsetDateTime.parse(updatedAt));
        return record;
    }
}
