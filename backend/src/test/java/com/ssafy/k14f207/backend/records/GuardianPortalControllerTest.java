package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.k14f207.backend.records.controller.GuardianPortalController;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalResidentItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalResidentListResponse;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.service.GuardianPortalService;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(GuardianPortalController.class)
@AutoConfigureMockMvc(addFilters = false)
class GuardianPortalControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private GuardianPortalService guardianPortalService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("보호자 연결 어르신 목록 조회")
    void listMyResidents_success() throws Exception {
        GuardianPortalResidentListResponse response = GuardianPortalResidentListResponse.builder()
                .residents(List.of(
                        GuardianPortalResidentItemResponse.builder()
                                .residentId(101L)
                                .facilityId(10L)
                                .residentName("김어르신")
                                .facilityName("행복요양원")
                                .room("301")
                                .build()
                ))
                .totalCount(1)
                .build();

        given(guardianPortalService.listMyResidents(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/guardian/portal/residents"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.residents[0].residentId").value(101))
                .andExpect(jsonPath("$.data.residents[0].facilityName").value("행복요양원"));
    }

    @Test
    @DisplayName("보호자 월간 프로그램 조회")
    void getMonthlyProgram_success() throws Exception {
        ObjectNode rawData = objectMapper.createObjectNode();
        rawData.put("monthStartDate", "2026-05-01");
        MonthlyProgramDetailResponse response = MonthlyProgramDetailResponse.builder()
                .monthlyProgramId(51L)
                .monthStartDate("2026-05-01")
                .rawData(rawData)
                .updatedAt("2026-05-17T10:00:00+09:00")
                .build();

        given(guardianPortalService.getMonthlyProgram(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(String.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/guardian/portal/monthly-programs")
                        .param("facilityId", "10")
                        .param("month", "2026-05"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.monthlyProgramId").value(51))
                .andExpect(jsonPath("$.data.monthStartDate").value("2026-05-01"));
    }

    @Test
    @DisplayName("보호자 일별 프로그램 목록 조회")
    void listPrograms_success() throws Exception {
        ProgramListResponse response = ProgramListResponse.builder()
                .programs(List.of(
                        ProgramListItemResponse.builder()
                                .programId(201L)
                                .targetDate("2026-05-15")
                                .programName("실버 체조")
                                .programGroup("건강")
                                .participantCount(8)
                                .matchedParticipantCount(7)
                                .unmatchedParticipantCount(1)
                                .createdAt("2026-05-15T09:30:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();

        given(guardianPortalService.listPrograms(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(String.class),
                nullable(String.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/guardian/portal/programs")
                        .param("facilityId", "10")
                        .param("from", "2026-05-01")
                        .param("to", "2026-05-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.programs[0].programId").value(201))
                .andExpect(jsonPath("$.data.programs[0].programName").value("실버 체조"));
    }

    @Test
    @DisplayName("보호자 어르신 사진 모아보기 조회")
    void getResidentPhotos_success() throws Exception {
        GuardianPortalPhotoPageResponse response = GuardianPortalPhotoPageResponse.builder()
                .detailId(null)
                .page(0)
                .size(20)
                .totalElements(1L)
                .totalPages(1)
                .hasNext(false)
                .photos(List.of(
                        GuardianPortalPhotoItemResponse.builder()
                                .photoId(901L)
                                .programId(201L)
                                .targetDate("2026-05-15")
                                .photoUrl("https://example.com/photo.jpg")
                                .thumbnailUrl("https://example.com/photo-thumb.jpg")
                                .uploadedAt("2026-05-16T10:00:00+09:00")
                                .build()
                ))
                .build();

        given(guardianPortalService.getResidentPhotos(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(Long.class),
                nullable(Integer.class),
                nullable(Integer.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/guardian/portal/residents/101/photos")
                        .param("facilityId", "10")
                        .param("page", "0")
                        .param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.photos[0].photoId").value(901))
                .andExpect(jsonPath("$.data.photos[0].targetDate").value("2026-05-15"))
                .andExpect(jsonPath("$.data.photos[0].photoUrl").value("https://example.com/photo.jpg"))
                .andExpect(jsonPath("$.data.photos[0].thumbnailUrl").value("https://example.com/photo-thumb.jpg"));
    }

    @Test
    @DisplayName("보호자 상세 사진 원본 URL 조회")
    void getResidentDetailPhotoUrl_success() throws Exception {
        PhotoAccessUrlResponse response = PhotoAccessUrlResponse.builder()
                .photoId(901L)
                .photoUrl("https://example.com/photo.jpg")
                .build();

        given(guardianPortalService.getResidentDetailPhotoUrl(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(Long.class),
                nullable(Long.class),
                nullable(Long.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/guardian/portal/residents/101/details/3001/photos/901/url")
                        .param("facilityId", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.photoId").value(901))
                .andExpect(jsonPath("$.data.photoUrl").value("https://example.com/photo.jpg"));
    }

}
