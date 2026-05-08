package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.controller.MonthlyProgramController;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(MonthlyProgramController.class)
@AutoConfigureMockMvc(addFilters = false)
class MonthlyProgramControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MonthlyProgramService monthlyProgramService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("월간 프로그램 일정 조회 성공")
    void getMonthlyProgram_success() throws Exception {
        JsonNode rawData = objectMapper.readTree("""
                {
                  "year": 2026,
                  "month": 4,
                  "days": []
                }
                """);

        MonthlyProgramDetailResponse response = MonthlyProgramDetailResponse.builder()
                .monthlyProgramId(701L)
                .monthStartDate("2026-04-01")
                .rawData(rawData)
                .updatedAt("2026-05-07T10:20:00+09:00")
                .build();

        given(monthlyProgramService.getMonthlyProgram(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq("2026-04")))
                .willReturn(response);

        mockMvc.perform(get("/api/programs/monthly").param("month", "2026-04"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.monthlyProgramId").value(701))
                .andExpect(jsonPath("$.data.rawData.year").value(2026));
    }

    @Test
    @DisplayName("월간 프로그램 일정 수정 성공")
    void updateMonthlyProgram_success() throws Exception {
        JsonNode rawData = objectMapper.readTree("""
                {
                  "year": 2026,
                  "month": 4,
                  "days": [{"date":"2026-04-01","programs":[]}]
                }
                """);

        MonthlyProgramDetailResponse response = MonthlyProgramDetailResponse.builder()
                .monthlyProgramId(701L)
                .monthStartDate("2026-04-01")
                .rawData(rawData)
                .updatedAt("2026-05-07T10:30:00+09:00")
                .build();

        given(monthlyProgramService.updateMonthlyProgram(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                eq(701L),
                nullable(JsonNode.class)
        )).willReturn(response);

        mockMvc.perform(patch("/api/programs/monthly/701")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "rawData": {
                                    "year": 2026,
                                    "month": 4,
                                    "days": [{"date":"2026-04-01","programs":[]}]
                                  }
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.monthlyProgramId").value(701))
                .andExpect(jsonPath("$.data.rawData.month").value(4));
    }

    @Test
    @DisplayName("월간 프로그램 일정 삭제 성공")
    void deleteMonthlyProgram_success() throws Exception {
        mockMvc.perform(delete("/api/programs/monthly/701"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200));
    }
}
