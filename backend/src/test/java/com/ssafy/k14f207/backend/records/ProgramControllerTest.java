package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.k14f207.backend.records.controller.ProgramController;
import com.ssafy.k14f207.backend.records.dto.response.ProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.service.ProgramService;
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

@WebMvcTest(ProgramController.class)
@AutoConfigureMockMvc(addFilters = false)
class ProgramControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProgramService programService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("프로그램 목록 조회")
    void listPrograms_success() throws Exception {
        ProgramListResponse response = ProgramListResponse.builder()
                .programs(List.of(
                        ProgramListItemResponse.builder()
                                .programId(101L)
                                .targetDate("2026-04-01")
                                .programName("종이접기")
                                .programGroup("인지A")
                                .participantCount(12)
                                .matchedParticipantCount(10)
                                .unmatchedParticipantCount(2)
                                .createdAt("2026-04-01T15:00:00+09:00")
                                .build()
                ))
                .totalCount(1)
                .build();

        given(programService.listPrograms(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(String.class),
                nullable(String.class),
                nullable(String.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/programs")
                        .param("from", "2026-04-01")
                        .param("to", "2026-04-30")
                        .param("keyword", "종이"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.totalCount").value(1))
                .andExpect(jsonPath("$.data.programs[0].programId").value(101));
    }

    @Test
    @DisplayName("프로그램 상세 조회")
    void getProgramDetail_success() throws Exception {
        ObjectNode rawData = objectMapper.createObjectNode();
        rawData.put("programName", "종이접기");
        ProgramDetailResponse response = ProgramDetailResponse.builder()
                .programId(101L)
                .targetDate("2026-04-01")
                .rawData(rawData)
                .createdAt("2026-04-01T15:00:00+09:00")
                .participants(List.of())
                .build();

        given(programService.getProgramDetail(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/programs/101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.programId").value(101))
                .andExpect(jsonPath("$.data.rawData.programName").value("종이접기"));
    }
}

