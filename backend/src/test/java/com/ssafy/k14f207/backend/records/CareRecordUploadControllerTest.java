package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.controller.CareRecordUploadController;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CareRecordUploadController.class)
@AutoConfigureMockMvc(addFilters = false)
class CareRecordUploadControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CareRecordUploadService careRecordUploadService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("duplicate warning")
    void uploadCareRecords_duplicateWarning() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "care-record.xls",
                "application/vnd.ms-excel",
                "dummy".getBytes()
        );

        CareRecordUploadResponse response = CareRecordUploadResponse.builder()
                .uploadId(null)
                .pendingUploadId(201L)
                .targetPeriod("2026-04-30")
                .duplicateDetected(true)
                .processed(false)
                .requiresDecision(true)
                .decisionStatus("PENDING")
                .pendingTtlSeconds(600L)
                .totalSheets(4)
                .matchedResidentCount(0)
                .unmatchedResidentCount(0)
                .createdRawRecordCount(0)
                .createdRefinedRecordCount(0)
                .publishedItemCount(0)
                .build();

        given(careRecordUploadService.uploadCareRecords(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any()))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/care-records")
                        .file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.processed").value(false))
                .andExpect(jsonPath("$.data.duplicateDetected").value(true))
                .andExpect(jsonPath("$.data.requiresDecision").value(true))
                .andExpect(jsonPath("$.data.pendingUploadId").value(201));
    }

    @Test
    @DisplayName("upload success")
    void uploadCareRecords_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "care-record.xls",
                "application/vnd.ms-excel",
                "dummy".getBytes()
        );

        CareRecordUploadResponse response = CareRecordUploadResponse.builder()
                .uploadId(101L)
                .targetPeriod("2026-04-30")
                .duplicateDetected(false)
                .processed(true)
                .requiresDecision(false)
                .decisionStatus("NONE")
                .totalSheets(4)
                .matchedResidentCount(3)
                .unmatchedResidentCount(1)
                .createdRawRecordCount(4)
                .createdRefinedRecordCount(3)
                .publishedItemCount(3)
                .build();

        given(careRecordUploadService.uploadCareRecords(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any()))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/care-records")
                        .file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.processed").value(true))
                .andExpect(jsonPath("$.data.uploadId").value(101))
                .andExpect(jsonPath("$.data.createdRawRecordCount").value(4));
    }
}
