package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.controller.Controller;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.dto.response.SummaryResponse;
import com.ssafy.k14f207.backend.records.service.Service;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
    @DisplayName("초안 리스트를 조회한다")
    void listDrafts_success() throws Exception {
        ListResponse response = ListResponse.builder()
                .drafts(List.of(
                        SummaryResponse.builder()
                                .draftId(101L)
                                .residentId(11L)
                                .residentName("홍길동")
                                .previewText("미리보기")
                                .approvalStatus("DRAFT")
                                .updatedAt("2026-04-29T09:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();
        given(service.listDrafts()).willReturn(response);

        mockMvc.perform(get("/api/records/drafts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.message").value("초안 리스트 조회 성공"))
                .andExpect(jsonPath("$.data.drafts").isArray())
                .andExpect(jsonPath("$.data.totalCount").value(1));
    }

    @Test
    @DisplayName("인증되지 않으면 인증 실패를 반환한다")
    void listDrafts_unauthorized_whenUnauthenticated() throws Exception {
        given(service.listDrafts())
                .willThrow(new BusinessException(ErrorCode.UNAUTHORIZED));

        mockMvc.perform(get("/api/records/drafts"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("인증 정보가 올바르지 않습니다."));
    }
}




