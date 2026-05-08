package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import com.ssafy.k14f207.backend.records.service.MonthlyProgramService;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class MonthlyProgramServiceTest {

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private MonthlyProgramRepository monthlyProgramRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void stubFacilityLookup() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
    }

    @Test
    @DisplayName("월간 일정 조회 성공")
    void getMonthlyProgram_success() {
        MonthlyProgram monthlyProgram = MonthlyProgram.create(
                createFacility(10L),
                LocalDate.of(2026, 4, 1),
                "{\"year\":2026,\"month\":4,\"days\":[]}"
        );
        ReflectionTestUtils.setField(monthlyProgram, "id", 701L);
        ReflectionTestUtils.setField(monthlyProgram, "updatedAt", OffsetDateTime.parse("2026-05-07T10:20:00+09:00"));

        given(monthlyProgramRepository.findByFacility_IdAndMonthStartDate(10L, LocalDate.of(2026, 4, 1)))
                .willReturn(Optional.of(monthlyProgram));

        MonthlyProgramService service = createService();
        MonthlyProgramDetailResponse response = service.getMonthlyProgram(UserPrincipal.create(10L), "2026-04");

        assertThat(response.getMonthlyProgramId()).isEqualTo(701L);
        assertThat(response.getMonthStartDate()).isEqualTo("2026-04-01");
        assertThat(response.getRawData().get("year").asInt()).isEqualTo(2026);
    }

    @Test
    @DisplayName("월간 일정 수정 성공")
    void updateMonthlyProgram_success() throws Exception {
        MonthlyProgram monthlyProgram = MonthlyProgram.create(
                createFacility(10L),
                LocalDate.of(2026, 4, 1),
                "{\"year\":2026,\"month\":4,\"days\":[]}"
        );
        ReflectionTestUtils.setField(monthlyProgram, "id", 701L);
        ReflectionTestUtils.setField(monthlyProgram, "updatedAt", OffsetDateTime.parse("2026-05-07T10:20:00+09:00"));

        given(monthlyProgramRepository.findByIdAndFacility_Id(701L, 10L))
                .willReturn(Optional.of(monthlyProgram));

        JsonNode newRawData = objectMapper.readTree("""
                {
                  "year": 2026,
                  "month": 4,
                  "days": [{"date":"2026-04-01","programs":[]}]
                }
                """);

        MonthlyProgramService service = createService();
        MonthlyProgramDetailResponse response = service.updateMonthlyProgram(UserPrincipal.create(10L), 701L, newRawData);

        assertThat(response.getMonthlyProgramId()).isEqualTo(701L);
        assertThat(response.getRawData().get("days").size()).isEqualTo(1);
    }

    @Test
    @DisplayName("월간 일정 삭제 성공")
    void deleteMonthlyProgram_success() {
        MonthlyProgram monthlyProgram = MonthlyProgram.create(
                createFacility(10L),
                LocalDate.of(2026, 4, 1),
                "{\"year\":2026,\"month\":4,\"days\":[]}"
        );
        ReflectionTestUtils.setField(monthlyProgram, "id", 701L);

        given(monthlyProgramRepository.findByIdAndFacility_Id(701L, 10L))
                .willReturn(Optional.of(monthlyProgram));

        MonthlyProgramService service = createService();
        service.deleteMonthlyProgram(UserPrincipal.create(10L), 701L);

        then(monthlyProgramRepository).should().delete(monthlyProgram);
    }

    private MonthlyProgramService createService() {
        return new MonthlyProgramService(
                facilityRepository,
                monthlyProgramRepository,
                objectMapper
        );
    }

    private Facility createFacility(Long id) {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", id);
        return facility;
    }
}

