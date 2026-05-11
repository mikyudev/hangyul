package com.ssafy.k14f207.backend.management;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.controller.ManagementCommandController;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianSummaryResponse;
import com.ssafy.k14f207.backend.management.service.ManagementCommandService;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ManagementCommandController.class)
@AutoConfigureMockMvc(addFilters = false)
class ManagementCommandControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ManagementCommandService managementCommandService;

    @Test
    @DisplayName("create facility success")
    void createFacility_success() throws Exception {
        FacilityDetailResponse response = FacilityDetailResponse.builder()
                .facilityId(10L)
                .name("Test Facility")
                .contactPhone("01012341234")
                .contactEmail("facility@test.local")
                .contractStartedAt(OffsetDateTime.parse("2026-05-01T00:00:00+09:00"))
                .contractEndedAt(null)
                .sendTime(LocalTime.of(17, 30))
                .build();

        given(managementCommandService.createFacility(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(com.ssafy.k14f207.backend.management.dto.request.FacilityUpsertRequest.class)
        )).willReturn(response);

        mockMvc.perform(post("/api/management/facility")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Test Facility",
                                  "contactPhone": "01012341234",
                                  "contactEmail": "facility@test.local",
                                  "contractStartedAt": "2026-05-01T00:00:00+09:00",
                                  "sendTime": "17:30:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.facilityId").value(10))
                .andExpect(jsonPath("$.data.name").value("Test Facility"))
                .andExpect(jsonPath("$.data.sendTime").value("17:30:00"));
    }

    @Test
    @DisplayName("update facility success")
    void updateFacility_success() throws Exception {
        FacilityDetailResponse response = FacilityDetailResponse.builder()
                .facilityId(10L)
                .name("Updated Facility")
                .contactPhone("01055551234")
                .contactEmail("updated@test.local")
                .contractStartedAt(OffsetDateTime.parse("2026-05-01T00:00:00+09:00"))
                .contractEndedAt(OffsetDateTime.parse("2027-05-01T00:00:00+09:00"))
                .sendTime(LocalTime.of(16, 0))
                .build();

        given(managementCommandService.updateFacility(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(com.ssafy.k14f207.backend.management.dto.request.FacilityUpsertRequest.class)
        )).willReturn(response);

        mockMvc.perform(patch("/api/management/facility")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Updated Facility",
                                  "contactPhone": "01055551234",
                                  "contactEmail": "updated@test.local",
                                  "contractStartedAt": "2026-05-01T00:00:00+09:00",
                                  "contractEndedAt": "2027-05-01T00:00:00+09:00",
                                  "sendTime": "16:00:00"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.facilityId").value(10))
                .andExpect(jsonPath("$.data.name").value("Updated Facility"))
                .andExpect(jsonPath("$.data.sendTime").value("16:00:00"));
    }

    @Test
    @DisplayName("보호자 수신 상태 수정 성공")
    void updateGuardianConsent_success() throws Exception {
        ResidentDetailResponse response = ResidentDetailResponse.builder()
                .residentId(101L)
                .name("김어르신")
                .guardians(List.of(
                        ResidentGuardianSummaryResponse.builder()
                                .guardianId(201L)
                                .name("박규동")
                                .consentStatus("CONSENTED")
                                .build()
                ))
                .guardianCount(1)
                .build();

        given(managementCommandService.updateGuardianConsent(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq(201L),
                eq(com.ssafy.k14f207.backend.management.entity.ConsentStatus.CONSENTED)
        )).willReturn(response);

        mockMvc.perform(patch("/api/management/residents/101/guardians/201/consent")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "consentStatus": "CONSENTED"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.residentId").value(101))
                .andExpect(jsonPath("$.data.guardians[0].guardianId").value(201))
                .andExpect(jsonPath("$.data.guardians[0].consentStatus").value("CONSENTED"));
    }

    @Test
    @DisplayName("보호자 수신 상태 수정 실패 - 관계 없음")
    void updateGuardianConsent_badRequest_whenMappingMissing() throws Exception {
        given(managementCommandService.updateGuardianConsent(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(101L),
                eq(201L),
                eq(com.ssafy.k14f207.backend.management.entity.ConsentStatus.REVOKED)
        )).willThrow(new BusinessException(ErrorCode.INVALID_REQUEST, "해당 어르신과 보호자 연결 정보를 찾을 수 없습니다."));

        mockMvc.perform(patch("/api/management/residents/101/guardians/201/consent")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "consentStatus": "REVOKED"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("해당 어르신과 보호자 연결 정보를 찾을 수 없습니다."));
    }
}
