package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.controller.CareRecordUploadController;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadHistoryListResponse;
import com.ssafy.k14f207.backend.records.dto.response.CareRecordUploadResponse;
import com.ssafy.k14f207.backend.records.service.CareRecordUploadService;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

    @Test
    @DisplayName("upload history detail")
    void getCareRecordUploadHistoryDetail_success() throws Exception {
        CareRecordUploadDetailResponse response = CareRecordUploadDetailResponse.builder()
                .fileName("care-record-2026-04-30.xls")
                .status("DONE")
                .targetPeriod("2026-04-30")
                .residentCount(4)
                .uploadedAt("2026-04-30T11:00:00+09:00")
                .build();

        given(careRecordUploadService.getCareRecordUploadHistoryDetail(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(801L)))
                .willReturn(response);

        mockMvc.perform(get("/api/records/uploads/care-records/801"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.fileName").value("care-record-2026-04-30.xls"))
                .andExpect(jsonPath("$.data.status").value("DONE"))
                .andExpect(jsonPath("$.data.targetPeriod").value("2026-04-30"))
                .andExpect(jsonPath("$.data.residentCount").value(4))
                .andExpect(jsonPath("$.data.uploadedAt").value("2026-04-30T11:00:00+09:00"));
    }

    @Test
    @DisplayName("upload history list")
    void listCareRecordUploadHistories_success() throws Exception {
        CareRecordUploadHistoryListResponse response = CareRecordUploadHistoryListResponse.builder()
                .uploads(List.of(
                        CareRecordUploadHistoryItemResponse.builder()
                                .fileName("care-record-2026-04-30.xls")
                                .status("DONE")
                                .targetPeriod("2026-04-30")
                                .residentCount(4)
                                .uploadedAt("2026-04-30T11:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();

        given(careRecordUploadService.listCareRecordUploadHistories(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class)))
                .willReturn(response);

        mockMvc.perform(get("/api/records/uploads/care-records"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.uploads[0].fileName").value("care-record-2026-04-30.xls"))
                .andExpect(jsonPath("$.data.uploads[0].status").value("DONE"))
                .andExpect(jsonPath("$.data.uploads[0].targetPeriod").value("2026-04-30"))
                .andExpect(jsonPath("$.data.uploads[0].residentCount").value(4))
                .andExpect(jsonPath("$.data.uploads[0].uploadedAt").value("2026-04-30T11:00:00+09:00"))
                .andExpect(jsonPath("$.data.uploads[0].uploadId").doesNotExist())
                .andExpect(jsonPath("$.data.uploads[0].errorMessage").doesNotExist())
                .andExpect(jsonPath("$.data.uploads[0].completedAt").doesNotExist());
    }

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
                .targetPeriod("2026-04-30")
                .duplicateDetected(true)
                .approvedDuplicate(false)
                .processed(false)
                .totalSheets(4)
                .matchedResidentCount(0)
                .unmatchedResidentCount(0)
                .createdRawRecordCount(0)
                .createdRefinedRecordCount(0)
                .publishedItemCount(0)
                .build();

        given(careRecordUploadService.uploadCareRecords(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any(), eq(false)))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/care-records")
                        .file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.processed").value(false))
                .andExpect(jsonPath("$.data.duplicateDetected").value(true));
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
                .duplicateDetected(true)
                .approvedDuplicate(true)
                .processed(true)
                .totalSheets(4)
                .matchedResidentCount(3)
                .unmatchedResidentCount(1)
                .createdRawRecordCount(4)
                .createdRefinedRecordCount(3)
                .publishedItemCount(3)
                .build();

        given(careRecordUploadService.uploadCareRecords(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), any(), eq(true)))
                .willReturn(response);

        mockMvc.perform(multipart("/api/records/uploads/care-records")
                        .file(file)
                        .param("approveDuplicate", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.processed").value(true))
                .andExpect(jsonPath("$.data.uploadId").value(101))
                .andExpect(jsonPath("$.data.createdRawRecordCount").value(4));
    }
}
