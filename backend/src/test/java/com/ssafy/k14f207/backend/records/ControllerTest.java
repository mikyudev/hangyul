package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.controller.Controller;
import com.ssafy.k14f207.backend.records.dto.response.ApproveResponse;
import com.ssafy.k14f207.backend.records.dto.response.DetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.EditResponse;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.PreviewResponse;
import com.ssafy.k14f207.backend.records.dto.response.SummaryResponse;
import com.ssafy.k14f207.backend.records.service.Service;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.BDDMockito.given;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(Controller.class)
@AutoConfigureMockMvc(addFilters = false)
class ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private Service service;

    @Test
    @DisplayName("list drafts")
    void listDrafts_success() throws Exception {
        ListResponse response = ListResponse.builder()
                .drafts(List.of(
                        SummaryResponse.builder()
                                .draftId(101L)
                                .residentId(11L)
                                .residentName("Hong Gil Dong")
                                .previewText("preview text")
                                .approvalStatus("DRAFT")
                                .updatedAt("2026-04-29T09:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();
        given(service.listDrafts(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), isNull()))
                .willReturn(response);

        mockMvc.perform(get("/api/records/drafts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.drafts").isArray())
                .andExpect(jsonPath("$.data.totalCount").value(1));
    }

    @Test
    @DisplayName("list drafts by upload")
    void listDrafts_byUploadId_success() throws Exception {
        ListResponse response = ListResponse.builder()
                .drafts(List.of(
                        SummaryResponse.builder()
                                .draftId(101L)
                                .residentId(11L)
                                .residentName("Hong Gil Dong")
                                .previewText("preview text")
                                .approvalStatus("DRAFT")
                                .updatedAt("2026-04-29T09:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();
        given(service.listDrafts(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(9001L)))
                .willReturn(response);

        mockMvc.perform(get("/api/records/drafts").param("uploadId", "9001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.drafts[0].draftId").value(101))
                .andExpect(jsonPath("$.data.totalCount").value(1));
    }

    @Test
    @DisplayName("list drafts unauthorized")
    void listDrafts_unauthorized_whenUnauthenticated() throws Exception {
        given(service.listDrafts(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), isNull()))
                .willThrow(new BusinessException(ErrorCode.UNAUTHORIZED));

        mockMvc.perform(get("/api/records/drafts"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("get draft detail")
    void getDraftDetail_success() throws Exception {
        DetailResponse response = DetailResponse.builder()
                .draftId(101L)
                .residentId(11L)
                .residentName("Hong Gil Dong")
                .originalText("original draft")
                .refinedText("refined draft")
                .approvalStatus("DRAFT")
                .recordDate("2026-04-29")
                .updatedAt("2026-04-29T09:00:00+09:00")
                .build();
        given(service.getDraftDetail(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(101L))).willReturn(response);

        mockMvc.perform(get("/api/records/drafts/101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.draftId").value(101))
                .andExpect(jsonPath("$.data.originalText").value("original draft"))
                .andExpect(jsonPath("$.data.refinedText").value("refined draft"));
    }

    @Test
    @DisplayName("get draft detail not found")
    void getDraftDetail_notFound_whenDraftMissing() throws Exception {
        given(service.getDraftDetail(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(999L)))
                .willThrow(new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "\uCD08\uC548\uC744\u0020\uCC3E\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0039\u0039\u0039"));

        mockMvc.perform(get("/api/records/drafts/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("\uCD08\uC548\uC744\u0020\uCC3E\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0039\u0039\u0039"));
    }

    @Test
    @DisplayName("get draft preview")
    void getDraftPreview_success() throws Exception {
        PreviewResponse response = PreviewResponse.builder()
                .draftId(101L)
                .residentId(11L)
                .residentName("Hong Gil Dong")
                .sendText("send this draft")
                .approvalStatus("DRAFT")
                .updatedAt("2026-04-29T09:00:00+09:00")
                .build();
        given(service.getDraftPreview(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(101L))).willReturn(response);

        mockMvc.perform(get("/api/records/drafts/101/preview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.draftId").value(101))
                .andExpect(jsonPath("$.data.sendText").value("send this draft"))
                .andExpect(jsonPath("$.data.approvalStatus").value("DRAFT"));
    }

    @Test
    @DisplayName("get draft preview not found")
    void getDraftPreview_notFound_whenDraftMissing() throws Exception {
        given(service.getDraftPreview(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(999L)))
                .willThrow(new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "\uCD08\uC548\uC744\u0020\uCC3E\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0039\u0039\u0039"));

        mockMvc.perform(get("/api/records/drafts/999/preview"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("\uCD08\uC548\uC744\u0020\uCC3E\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0039\u0039\u0039"));
    }

    @Test
    @DisplayName("edit draft text")
    void editDraftText_success() throws Exception {
        EditResponse response = EditResponse.builder()
                .draftId(101L)
                .refinedText("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}")
                .approvalStatus("DRAFT")
                .build();
        given(service.editDraftText(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(101L), eq("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}")))
                .willReturn(response);

        mockMvc.perform(patch("/api/records/drafts/101/text")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refinedText": "{\\\"sections\\\":{\\\"healthNursing\\\":{\\\"specialNote\\\":\\\"after\\\"}}}"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.draftId").value(101))
                .andExpect(jsonPath("$.data.refinedText").value("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}"))
                .andExpect(jsonPath("$.data.approvalStatus").value("DRAFT"));
    }

    @Test
    @DisplayName("edit draft conflict")
    void editDraftText_conflict_whenNotDraftStatus() throws Exception {
        given(service.editDraftText(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(101L), eq("{\"sections\":{\"healthNursing\":{\"specialNote\":\"after\"}}}")))
                .willThrow(new BusinessException(ErrorCode.DRAFT_NOT_EDITABLE, "\uCD08\uC548\u0020\uC0C1\uD0DC\uC5D0\uC11C\uB9CC\u0020\uD3B8\uC9D1\uD560\u0020\uC218\u0020\uC788\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0031\u0030\u0031"));

        mockMvc.perform(patch("/api/records/drafts/101/text")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refinedText": "{\\\"sections\\\":{\\\"healthNursing\\\":{\\\"specialNote\\\":\\\"after\\\"}}}"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("\uCD08\uC548\u0020\uC0C1\uD0DC\uC5D0\uC11C\uB9CC\u0020\uD3B8\uC9D1\uD560\u0020\uC218\u0020\uC788\uC2B5\uB2C8\uB2E4\u002E\u0020\u0064\u0072\u0061\u0066\u0074\u0049\u0064\u003D\u0031\u0030\u0031"));
    }

    @Test
    @DisplayName("edit draft bad request when refinedText is object")
    void editDraftText_badRequest_whenRefinedTextIsObject() throws Exception {
        mockMvc.perform(patch("/api/records/drafts/101/text")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refinedText": {
                                    "sections": {}
                                  }
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("approve selected drafts")
    void approveDrafts_success() throws Exception {
        ApproveResponse response = ApproveResponse.builder()
                .approvedDraftIds(List.of(101L, 102L))
                .approvedCount(2)
                .approvalStatus("APPROVED")
                .build();
        given(service.approveDrafts(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), eq(List.of(101L, 102L)))).willReturn(response);

        mockMvc.perform(patch("/api/records/drafts/approve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "draftIds": [101, 102]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.approvedCount").value(2))
                .andExpect(jsonPath("$.data.approvalStatus").value("APPROVED"));
    }

    @Test
    @DisplayName("approve drafts bad request")
    void approveDrafts_badRequest_whenDraftIdsMissing() throws Exception {
        given(service.approveDrafts(nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class), isNull()))
                .willThrow(new BusinessException(ErrorCode.INVALID_REQUEST, "\uC2B9\uC778\uD560\u0020\uCD08\uC548\u0020\u0049\u0044\u0020\uBAA9\uB85D\uC740\u0020\uBE44\uC5B4\u0020\uC788\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E"));

        mockMvc.perform(patch("/api/records/drafts/approve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("\uC2B9\uC778\uD560\u0020\uCD08\uC548\u0020\u0049\u0044\u0020\uBAA9\uB85D\uC740\u0020\uBE44\uC5B4\u0020\uC788\uC744\u0020\uC218\u0020\uC5C6\uC2B5\uB2C8\uB2E4\u002E"));
    }
}

