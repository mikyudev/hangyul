package com.ssafy.k14f207.backend.management;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.management.controller.ManagementQueryController;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkItemResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.service.ManagementQueryService;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalProgramItemResponse;
import java.util.List;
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
                                .photoUrl("https://cdn.example.com/program/77/photo.png")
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
                .andExpect(jsonPath("$.data.photos[0].photoUrl").value("https://cdn.example.com/program/77/photo.png"));
    }
}
