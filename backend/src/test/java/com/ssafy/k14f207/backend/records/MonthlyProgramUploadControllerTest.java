package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.controller.MonthlyProgramUploadController;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramUploadResponse;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramUploadService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(MonthlyProgramUploadController.class)
@AutoConfigureMockMvc(addFilters = false)
class MonthlyProgramUploadControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private MonthlyProgramUploadService monthlyProgramUploadService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("월간 프로그램 일정 업로드 중복 경고")
    void uploadMonthlyProgram_duplicateWarning() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_month.xls",
                "application/vnd.ms-excel",
                "dummy".getBytes()
        );

        MonthlyProgramUploadResponse response = MonthlyProgramUploadResponse.builder()
                .uploadId(null)
                .pendingUploadId(901L)
                .targetPeriod("2026-04")
                .monthStartDate("2026-04-01")
                .duplicateDetected(true)
                .processed(false)
                .requiresDecision(true)
                .decisionStatus("PENDING")
                .pendingTtlSeconds(600L)
                .totalDays(30)
                .parsedProgramCount(12)
                .emptyDayCount(18)
                .monthlyProgramId(null)
                .build();

        given(monthlyProgramUploadService.uploadMonthlyProgram(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any()))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/monthly-programs").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.duplicateDetected").value(true))
                .andExpect(jsonPath("$.data.requiresDecision").value(true))
                .andExpect(jsonPath("$.data.pendingUploadId").value(901));
    }

    @Test
    @DisplayName("월간 프로그램 일정 업로드 성공")
    void uploadMonthlyProgram_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_month.xls",
                "application/vnd.ms-excel",
                "dummy".getBytes()
        );

        MonthlyProgramUploadResponse response = MonthlyProgramUploadResponse.builder()
                .uploadId(801L)
                .pendingUploadId(null)
                .targetPeriod("2026-04")
                .monthStartDate("2026-04-01")
                .duplicateDetected(false)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("NONE")
                .pendingTtlSeconds(null)
                .totalDays(30)
                .parsedProgramCount(12)
                .emptyDayCount(18)
                .monthlyProgramId(701L)
                .build();

        given(monthlyProgramUploadService.uploadMonthlyProgram(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any()))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/monthly-programs").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.processed").value(true))
                .andExpect(jsonPath("$.data.uploadId").value(801))
                .andExpect(jsonPath("$.data.monthlyProgramId").value(701));
    }

    @Test
    @DisplayName("월간 프로그램 중복 수락 처리 성공")
    void decideMonthlyProgramDuplicate_accept() throws Exception {
        MonthlyProgramUploadResponse response = MonthlyProgramUploadResponse.builder()
                .uploadId(901L)
                .pendingUploadId(null)
                .targetPeriod("2026-04")
                .monthStartDate("2026-04-01")
                .duplicateDetected(true)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("ACCEPTED")
                .pendingTtlSeconds(null)
                .totalDays(30)
                .parsedProgramCount(12)
                .emptyDayCount(18)
                .monthlyProgramId(701L)
                .build();

        given(monthlyProgramUploadService.decideMonthlyProgramDuplicate(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(String.class)
        )).willReturn(response);

        mockMvc.perform(post("/api/records/uploads/monthly-programs/901/decision")
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "decision": "ACCEPT"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.decisionStatus").value("ACCEPTED"))
                .andExpect(jsonPath("$.data.monthlyProgramId").value(701));
    }
}
