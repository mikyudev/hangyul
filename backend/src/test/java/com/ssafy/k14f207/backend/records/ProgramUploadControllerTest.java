package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.controller.ProgramUploadController;
import com.ssafy.k14f207.backend.records.dto.response.ProgramUploadResponse;
import com.ssafy.k14f207.backend.records.service.ProgramUploadService;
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

@WebMvcTest(ProgramUploadController.class)
@AutoConfigureMockMvc(addFilters = false)
class ProgramUploadControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProgramUploadService programUploadService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("프로그램 운영기록 업로드 중복 경고")
    void uploadProgram_duplicateWarning() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_a.xls",
                "application/vnd.ms-excel",
                "dummy".getBytes()
        );

        ProgramUploadResponse response = ProgramUploadResponse.builder()
                .uploadId(null)
                .pendingUploadId(901L)
                .targetPeriod("2026-04-01")
                .duplicateDetected(true)
                .processed(false)
                .requiresDecision(true)
                .decisionStatus("PENDING")
                .pendingTtlSeconds(600L)
                .totalSheets(12)
                .createdProgramCount(12)
                .totalParticipantCount(320)
                .matchedParticipantCount(280)
                .unmatchedParticipantCount(40)
                .build();

        given(programUploadService.uploadPrograms(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any()))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/programs").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.duplicateDetected").value(true))
                .andExpect(jsonPath("$.data.requiresDecision").value(true))
                .andExpect(jsonPath("$.data.pendingUploadId").value(901));
    }

    @Test
    @DisplayName("프로그램 운영기록 업로드 중복 수락")
    void decideProgramDuplicate_accept() throws Exception {
        ProgramUploadResponse response = ProgramUploadResponse.builder()
                .uploadId(901L)
                .pendingUploadId(null)
                .targetPeriod("2026-04-01")
                .duplicateDetected(true)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("ACCEPTED")
                .pendingTtlSeconds(null)
                .totalSheets(12)
                .createdProgramCount(12)
                .totalParticipantCount(320)
                .matchedParticipantCount(300)
                .unmatchedParticipantCount(20)
                .build();

        given(programUploadService.decideProgramDuplicate(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(String.class)
        )).willReturn(response);

        mockMvc.perform(post("/api/records/uploads/programs/901/decision")
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "decision": "ACCEPT"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.decisionStatus").value("ACCEPTED"))
                .andExpect(jsonPath("$.data.uploadId").value(901));
    }
}

