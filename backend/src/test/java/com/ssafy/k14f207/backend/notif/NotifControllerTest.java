package com.ssafy.k14f207.backend.notif;

import com.ssafy.k14f207.backend.notif.controller.NotifController;
import com.ssafy.k14f207.backend.notif.dto.response.NotifItemDetailResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryItemResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadSummaryResponse;
import com.ssafy.k14f207.backend.notif.service.NotifHistoryQueryService;
import com.ssafy.k14f207.backend.notif.service.NotifSendOrchestrator;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NotifController.class)
@AutoConfigureMockMvc(addFilters = false)
class NotifControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private NotifSendOrchestrator notifSendOrchestrator;

    @MockBean
    private NotifHistoryQueryService notifHistoryQueryService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("발송 업로드 단위 리스트 조회")
    void listUploads_success() throws Exception {
        NotifUploadListResponse response = NotifUploadListResponse.from(List.of(
                NotifUploadSummaryResponse.builder()
                        .uploadId(801L)
                        .fileName("care-record-2026-05-05.xls")
                        .targetPeriod("2026-05-05")
                        .uploadedAt("2026-05-05T09:00:00+09:00")
                        .totalCount(12)
                        .sentCount(10)
                        .failedCount(1)
                        .queuedCount(1)
                        .lastSentAt("2026-05-05T18:00:02+09:00")
                        .build()
        ));
        given(notifHistoryQueryService.listUploads(any(), any(), any())).willReturn(response);

        mockMvc.perform(get("/api/notif/uploads"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.uploads[0].uploadId").value(801))
                .andExpect(jsonPath("$.data.uploads[0].totalCount").value(12))
                .andExpect(jsonPath("$.data.uploads[0].sentCount").value(10));
    }

    @Test
    @DisplayName("발송 업로드 리스트 조회 - 날짜 범위")
    void listUploads_withDateRange_success() throws Exception {
        NotifUploadListResponse response = NotifUploadListResponse.from(List.of());
        given(notifHistoryQueryService.listUploads(any(), any(), any())).willReturn(response);

        mockMvc.perform(get("/api/notif/uploads")
                        .param("startDate", "2026-05-01")
                        .param("endDate", "2026-05-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(0));

        verify(notifHistoryQueryService).listUploads(
                any(),
                eq(LocalDate.parse("2026-05-01")),
                eq(LocalDate.parse("2026-05-31"))
        );
    }

    @Test
    @DisplayName("resident send summary endpoint works")
    void listResidentSummaries_success() throws Exception {
        NotifResidentSummaryListResponse response = NotifResidentSummaryListResponse.from(List.of(
                NotifResidentSummaryItemResponse.builder()
                        .notificationId(9001L)
                        .uploadId(801L)
                        .refinedRecordId(101L)
                        .residentId(11L)
                        .residentName("Kim Resident")
                        .residentRoom("101")
                        .guardianId(21L)
                        .guardianName("Guardian A")
                        .templateCode("TPL-A")
                        .targetDate("2026-05-05")
                        .status("SENT")
                        .sentAt("2026-05-05T18:00:00+09:00")
                        .createdAt("2026-05-05T17:59:59+09:00")
                        .failReason(null)
                        .build()
        ));

        given(notifHistoryQueryService.listResidentSummaries(any(), any(), any())).willReturn(response);

        mockMvc.perform(get("/api/notif/residents/summary")
                        .param("startDate", "2026-05-01")
                        .param("endDate", "2026-05-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.items[0].residentRoom").value("101"));

        verify(notifHistoryQueryService).listResidentSummaries(
                any(),
                eq(LocalDate.parse("2026-05-01")),
                eq(LocalDate.parse("2026-05-31"))
        );
    }

    @Test
    @DisplayName("업로드별 발송 건 리스트 조회")
    void listUploadItems_success() throws Exception {
        NotifUploadItemListResponse response = NotifUploadItemListResponse.from(
                801L,
                List.of(
                        NotifUploadItemResponse.builder()
                                .notificationId(9001L)
                                .refinedRecordId(101L)
                                .residentId(11L)
                                .residentName("홍길동")
                                .guardianId(21L)
                                .guardianName("김보호")
                                .templateCode("TPL-B")
                                .targetDate("2026-05-05")
                                .status("SENT")
                                .sentAt("2026-05-05T18:00:00+09:00")
                                .createdAt("2026-05-05T17:59:59+09:00")
                                .failReason(null)
                                .build()
                )
        );
        given(notifHistoryQueryService.listUploadItems(any(), any())).willReturn(response);

        mockMvc.perform(get("/api/notif/uploads/801/items"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.uploadId").value(801))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.items[0].notificationId").value(9001))
                .andExpect(jsonPath("$.data.items[0].status").value("SENT"));
    }

    @Test
    @DisplayName("발송 건 상세 조회")
    void getItemDetail_success() throws Exception {
        NotifItemDetailResponse response = NotifItemDetailResponse.builder()
                .notificationId(9001L)
                .uploadId(801L)
                .uploadFileName("care-record-2026-05-05.xls")
                .refinedRecordId(101L)
                .residentId(11L)
                .residentName("홍길동")
                .guardianId(21L)
                .guardianName("김보호")
                .templateCode("TPL-B")
                .targetDate("2026-05-05")
                .status("SENT")
                .sentAt("2026-05-05T18:00:00+09:00")
                .createdAt("2026-05-05T17:59:59+09:00")
                .failReason(null)
                .sentTextSnapshot("테스트 본문")
                .build();
        given(notifHistoryQueryService.getItemDetail(any(), any())).willReturn(response);

        mockMvc.perform(get("/api/notif/items/9001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.notificationId").value(9001))
                .andExpect(jsonPath("$.data.uploadId").value(801))
                .andExpect(jsonPath("$.data.sentTextSnapshot").value("테스트 본문"));
    }
}
