package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MonthlyProgramService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private final FacilityRepository facilityRepository;
    private final MonthlyProgramRepository monthlyProgramRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public MonthlyProgramDetailResponse getMonthlyProgram(UserPrincipal userPrincipal, String month) {
        Facility facility = extractFacility(userPrincipal);
        LocalDate monthStartDate = parseMonth(month);
        MonthlyProgram monthlyProgram = monthlyProgramRepository.findByFacility_IdAndMonthStartDate(
                        facility.getId(),
                        monthStartDate
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "월간 프로그램 일정을 찾을 수 없습니다."));
        return toResponse(monthlyProgram);
    }

    @Transactional
    public MonthlyProgramDetailResponse updateMonthlyProgram(
            UserPrincipal userPrincipal,
            Long monthlyProgramId,
            JsonNode rawData
    ) {
        Facility facility = extractFacility(userPrincipal);
        if (rawData == null || rawData.isNull()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "rawData 값이 필요합니다.");
        }

        MonthlyProgram monthlyProgram = monthlyProgramRepository.findByIdAndFacility_Id(monthlyProgramId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "월간 프로그램 일정을 찾을 수 없습니다."));

        monthlyProgram.replaceRawData(toJson(rawData));
        monthlyProgramRepository.save(monthlyProgram);
        return toResponse(monthlyProgram);
    }

    @Transactional
    public void deleteMonthlyProgram(UserPrincipal userPrincipal, Long monthlyProgramId) {
        Facility facility = extractFacility(userPrincipal);
        MonthlyProgram monthlyProgram = monthlyProgramRepository.findByIdAndFacility_Id(monthlyProgramId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "월간 프로그램 일정을 찾을 수 없습니다."));
        monthlyProgramRepository.delete(monthlyProgram);
    }

    private MonthlyProgramDetailResponse toResponse(MonthlyProgram monthlyProgram) {
        return MonthlyProgramDetailResponse.builder()
                .monthlyProgramId(monthlyProgram.getId())
                .monthStartDate(monthlyProgram.getMonthStartDate().toString())
                .rawData(toJsonNode(monthlyProgram.getRawData()))
                .updatedAt(formatDateTime(monthlyProgram.getUpdatedAt()))
                .build();
    }

    private String toJson(JsonNode rawData) {
        try {
            return objectMapper.writeValueAsString(rawData);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "rawData JSON 직렬화에 실패했습니다.");
        }
    }

    private JsonNode toJsonNode(String rawData) {
        try {
            return objectMapper.readTree(rawData);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "저장된 월간 프로그램 JSON 파싱에 실패했습니다.");
        }
    }

    private String formatDateTime(OffsetDateTime dateTime) {
        if (dateTime == null) {
            return null;
        }
        return DATE_TIME_FORMATTER.format(dateTime);
    }

    private LocalDate parseMonth(String month) {
        if (month == null || month.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "month 파라미터가 필요합니다. (YYYY-MM)");
        }
        try {
            return LocalDate.parse(month + "-01");
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "month 형식은 YYYY-MM 이어야 합니다.");
        }
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."));
    }
}
