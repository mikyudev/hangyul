package com.ssafy.k14f207.backend.management;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.management.controller.ManagementQueryController;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsRecordResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsResidentResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsSendHistoryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryGuardianResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResidentGuardianResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResidentResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkItemResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalProgramItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import java.util.List;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ManagementQueryController.class)
@AutoConfigureMockMvc(addFilters = false)
class ManagementQueryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ManagementQueryService managementQueryService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("facility profile endpoint works")
    void getFacilityDetail_success() throws Exception {
        FacilityDetailResponse response = FacilityDetailResponse.builder()
                .facilityId(50L)
                .name("Test Facility")
                .contactPhone("02-1111-2222")
                .contactEmail("facility@test.com")
                .contractStartedAt(java.time.OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .contractEndedAt(java.time.OffsetDateTime.parse("2026-12-31T23:59:59+09:00"))
                .sendTime(java.time.LocalTime.of(18, 0))
                .build();

        given(managementQueryService.getFacilityDetail(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/facility"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.facilityId").value(50))
                .andExpect(jsonPath("$.data.name").value("Test Facility"))
                .andExpect(jsonPath("$.data.contactPhone").value("02-1111-2222"))
                .andExpect(jsonPath("$.data.contactEmail").value("facility@test.com"))
                .andExpect(jsonPath("$.data.sendTime").value("18:00:00"));
    }

    @Test
    @DisplayName("facility resident detail list endpoint works")
    void listResidentRecordDetails_success() throws Exception {
        GuardianPortalDetailListResponse response = GuardianPortalDetailListResponse.builder()
                .details(List.of(
                        GuardianPortalDetailListItemResponse.builder()
                                .detailId(123L)
                                .residentId(101L)
                                .residentName("Hong Gil Dong")
                                .recordDate("2026-05-10")
                                .updatedAt("2026-05-10T20:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();

        given(managementQueryService.listResidentRecordDetails(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq("2026-05-01"),
                eq("2026-05-31")
        )).willReturn(response);

        mockMvc.perform(get("/api/management/residents/101/details")
                        .param("from", "2026-05-01")
                        .param("to", "2026-05-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.details[0].detailId").value(123))
                .andExpect(jsonPath("$.data.details[0].residentId").value(101))
                .andExpect(jsonPath("$.data.details[0].residentName").value("Hong Gil Dong"))
                .andExpect(jsonPath("$.data.details[0].recordDate").value("2026-05-10"));
    }

    @Test
    @DisplayName("resident-guardian links endpoint works")
    void listResidentGuardianLinks_success() throws Exception {
        ResidentGuardianLinkListResponse response = ResidentGuardianLinkListResponse.from(List.of(
                ResidentGuardianLinkItemResponse.builder()
                        .residentId(101L)
                        .residentName("Hong Gil Dong")
                        .room("301")
                        .guardianId(201L)
                        .guardianName("Guardian A")
                        .relationship("딸")
                        .consentStatus("CONSENTED")
                        .build()
        ));

        given(managementQueryService.listResidentGuardianLinks(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/resident-guardians"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.links[0].residentId").value(101))
                .andExpect(jsonPath("$.data.links[0].guardianId").value(201))
                .andExpect(jsonPath("$.data.links[0].relationship").value("딸"))
                .andExpect(jsonPath("$.data.links[0].consentStatus").value("CONSENTED"));
    }

    @Test
    @DisplayName("facility resident detail body endpoint works")
    void getResidentRecordDetail_success() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        GuardianPortalDetailResponse response = GuardianPortalDetailResponse.builder()
                .detailId(3001L)
                .residentId(101L)
                .residentName("Hong Gil Dong")
                .recordDate("2026-05-10")
                .currentText(mapper.readTree("{\"health\":\"stable\"}"))
                .rawData(mapper.readTree("{\"rawKey\":\"rawValue\"}"))
                .programs(List.of(
                        GuardianPortalProgramItemResponse.builder()
                                .programId(77L)
                                .targetDate("2026-05-10")
                                .attended(true)
                                .programRawData(mapper.readTree("{\"programName\":\"Music\"}"))
                                .participantRawData(mapper.readTree("{\"memo\":\"good\"}"))
                                .build()
                ))
                .build();

        given(managementQueryService.getResidentRecordDetail(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq(3001L)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/residents/101/details/3001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.detailId").value(3001))
                .andExpect(jsonPath("$.data.residentId").value(101))
                .andExpect(jsonPath("$.data.currentText.health").value("stable"))
                .andExpect(jsonPath("$.data.rawData.rawKey").value("rawValue"))
                .andExpect(jsonPath("$.data.programs[0].programId").value(77));
    }

    @Test
    @DisplayName("facility resident detail photo endpoint works")
    void getResidentRecordDetailPhotos_success() throws Exception {
        GuardianPortalPhotoPageResponse response = GuardianPortalPhotoPageResponse.builder()
                .detailId(3001L)
                .page(0)
                .size(20)
                .totalElements(1)
                .totalPages(1)
                .hasNext(false)
                .photos(List.of(
                        GuardianPortalPhotoItemResponse.builder()
                                .photoId(8801L)
                                .programId(77L)
                                .thumbnailUrl("https://cdn.example.com/program/77/photo-thumb.png")
                                .uploadedAt("2026-05-10T21:00:00+09:00")
                                .build()
                ))
                .build();

        given(managementQueryService.getResidentRecordDetailPhotos(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq(3001L),
                eq(0),
                eq(20)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/residents/101/details/3001/photos")
                        .param("page", "0")
                        .param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.detailId").value(3001))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.photos[0].photoId").value(8801))
                .andExpect(jsonPath("$.data.photos[0].programId").value(77))
                .andExpect(jsonPath("$.data.photos[0].photoUrl").doesNotExist())
                .andExpect(jsonPath("$.data.photos[0].thumbnailUrl")
                        .value("https://cdn.example.com/program/77/photo-thumb.png"));
    }

    @Test
    @DisplayName("facility resident detail photo original url endpoint works")
    void getResidentRecordDetailPhotoUrl_success() throws Exception {
        PhotoAccessUrlResponse response = PhotoAccessUrlResponse.builder()
                .photoId(8801L)
                .photoUrl("https://cdn.example.com/program/77/photo.png")
                .build();

        given(managementQueryService.getResidentRecordDetailPhotoUrl(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq(3001L),
                eq(8801L)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/residents/101/details/3001/photos/8801/url"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.photoId").value(8801))
                .andExpect(jsonPath("$.data.photoUrl").value("https://cdn.example.com/program/77/photo.png"));
    }

    @Test
    @DisplayName("resident management summary endpoint works")
    void listResidentManagementSummary_success() throws Exception {
        ResidentManagementSummaryResponse response = ResidentManagementSummaryResponse.of(
                List.of(
                        ResidentManagementSummaryResidentResponse.from(
                                com.ssafy.k14f207.backend.records.domain.Resident.createForBaseUpload(
                                        1L,
                                        "Kim Resident",
                                        LocalDate.of(1940, 1, 1),
                                        "101",
                                        LocalDate.of(2025, 1, 1),
                                        null
                                ),
                                List.of(
                                        ResidentManagementSummaryResidentGuardianResponse.builder()
                                                .guardianId(10L)
                                                .name("Guardian A")
                                                .birthDate(LocalDate.of(1970, 1, 1))
                                                .phone("010-1111-2222")
                                                .relationship("Daughter")
                                                .consentStatus("CONSENTED")
                                                .build()
                                )
                        )
                ),
                List.of(
                        ResidentManagementSummaryGuardianResponse.builder()
                                .guardianId(10L)
                                .name("Guardian A")
                                .birthDate(LocalDate.of(1970, 1, 1))
                                .phone("010-1111-2222")
                                .residentId(1L)
                                .residentName("Kim Resident")
                                .residentRoom("101")
                                .relationship("Daughter")
                                .consentStatus("CONSENTED")
                                .build()
                ),
                1L,
                0,
                20,
                1,
                false
        );

        given(managementQueryService.listResidentManagementSummary(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(0),
                eq(20),
                eq("kim"),
                eq("admittedAt,desc")
        )).willReturn(response);

        mockMvc.perform(get("/api/management/residents/summary")
                        .param("page", "0")
                        .param("size", "20")
                        .param("keyword", "kim")
                        .param("sort", "admittedAt,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.residents[0].guardianCount").value(1))
                .andExpect(jsonPath("$.data.guardians[0].consentStatus").value("CONSENTED"));
    }

    @Test
    @DisplayName("care-details summary endpoint works")
    void getCareDetailsSummary_success() throws Exception {
        ManagementCareDetailsSummaryResponse response = ManagementCareDetailsSummaryResponse.of(
                List.of(
                        ManagementCareDetailsResidentResponse.builder()
                                .residentId(1L)
                                .name("Kim Resident")
                                .room("101")
                                .details(List.of(
                                        ManagementCareDetailsRecordResponse.builder()
                                                .detailId(100L)
                                                .recordDate(LocalDate.parse("2026-05-10"))
                                                .updatedAt(OffsetDateTime.parse("2026-05-10T10:00:00+09:00"))
                                                .status("ready")
                                                .build()
                                ))
                                .build()
                ),
                List.of(
                        ManagementCareDetailsSendHistoryResponse.builder()
                                .notificationId(500L)
                                .uploadId(300L)
                                .refinedRecordId(100L)
                                .residentId(1L)
                                .residentName("Kim Resident")
                                .guardianName("Guardian A")
                                .templateCode("TPL-A")
                                .targetDate(LocalDate.parse("2026-05-10"))
                                .status("SENT")
                                .sentAt(OffsetDateTime.parse("2026-05-10T11:00:00+09:00"))
                                .createdAt(OffsetDateTime.parse("2026-05-10T10:50:00+09:00"))
                                .failReason(null)
                                .build()
                )
        );

        given(managementQueryService.getCareDetailsSummary(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/management/care-details/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalResidentCount").value(1))
                .andExpect(jsonPath("$.data.residents[0].details[0].detailId").value(100))
                .andExpect(jsonPath("$.data.sendHistories[0].notificationId").value(500));
    }
}
