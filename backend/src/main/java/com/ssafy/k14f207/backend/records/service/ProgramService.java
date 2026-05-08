package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.dto.response.ProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramParticipantResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProgramService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
    private static final LocalDate DEFAULT_FROM = LocalDate.of(1900, 1, 1);
    private static final LocalDate DEFAULT_TO = LocalDate.of(2999, 12, 31);

    private final FacilityRepository facilityRepository;
    private final ProgramRepository programRepository;
    private final ProgramParticipantRepository programParticipantRepository;
    private final ResidentRepository residentRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public ProgramListResponse listPrograms(
            UserPrincipal userPrincipal,
            String from,
            String to,
            String keyword
    ) {
        Facility facility = extractFacility(userPrincipal);
        LocalDate fromDate = parseDateOrDefault(from, DEFAULT_FROM, "from");
        LocalDate toDate = parseDateOrDefault(to, DEFAULT_TO, "to");
        if (fromDate.isAfter(toDate)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "from 날짜는 to 날짜보다 늦을 수 없습니다.");
        }

        List<ProgramListItemResponse> items = programRepository
                .findByFacility_IdAndTargetDateBetweenOrderByTargetDateDescIdDesc(facility.getId(), fromDate, toDate)
                .stream()
                .map(program -> toListItem(program, keyword))
                .filter(item -> item != null)
                .toList();

        return ProgramListResponse.builder()
                .programs(items)
                .totalCount(items.size())
                .build();
    }

    @Transactional(readOnly = true)
    public ProgramDetailResponse getProgramDetail(UserPrincipal userPrincipal, Long programId) {
        Facility facility = extractFacility(userPrincipal);
        Program program = programRepository.findByIdAndFacility_Id(programId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "프로그램을 찾을 수 없습니다."));
        return toDetailResponse(program);
    }

    @Transactional
    public ProgramDetailResponse createProgram(
            UserPrincipal userPrincipal,
            String targetDate,
            JsonNode rawData
    ) {
        Facility facility = extractFacility(userPrincipal);
        LocalDate parsedTargetDate = parseRequiredDate(targetDate, "targetDate");
        if (rawData == null || rawData.isNull()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "rawData 값이 필요합니다.");
        }

        Program saved = programRepository.save(Program.createManual(
                facility,
                parsedTargetDate,
                toJson(rawData)
        ));
        return toDetailResponse(saved);
    }

    @Transactional
    public ProgramDetailResponse updateProgram(
            UserPrincipal userPrincipal,
            Long programId,
            JsonNode rawData
    ) {
        Facility facility = extractFacility(userPrincipal);
        if (rawData == null || rawData.isNull()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "rawData 값이 필요합니다.");
        }
        Program program = programRepository.findByIdAndFacility_Id(programId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "프로그램을 찾을 수 없습니다."));
        program.replaceRawData(toJson(rawData));
        programRepository.save(program);
        return toDetailResponse(program);
    }

    @Transactional
    public void deleteProgram(UserPrincipal userPrincipal, Long programId) {
        Facility facility = extractFacility(userPrincipal);
        Program program = programRepository.findByIdAndFacility_Id(programId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "프로그램을 찾을 수 없습니다."));
        programRepository.delete(program);
    }

    @Transactional
    public ProgramParticipantResponse updateParticipant(
            UserPrincipal userPrincipal,
            Long programId,
            Long participantId,
            Long residentId,
            Boolean attended,
            JsonNode rawData
    ) {
        Facility facility = extractFacility(userPrincipal);
        Program program = programRepository.findByIdAndFacility_Id(programId, facility.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "프로그램을 찾을 수 없습니다."));
        ProgramParticipant participant = programParticipantRepository.findByIdAndProgram_Id(participantId, program.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "프로그램 참여자를 찾을 수 없습니다."));

        Resident resolvedResident = null;
        if (residentId != null) {
            resolvedResident = residentRepository.findByIdAndFacilityId(residentId, facility.getId())
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESIDENT_NOT_FOUND, "어르신 정보를 찾을 수 없습니다."));
        }
        participant.updateResolvedResident(resolvedResident);
        participant.updateAttended(attended);
        if (rawData != null && !rawData.isNull()) {
            participant.replaceRawData(toJson(rawData));
        }
        programParticipantRepository.save(participant);
        return toParticipantResponse(participant);
    }

    private ProgramListItemResponse toListItem(Program program, String keyword) {
        JsonNode rawData = toJsonNode(program.getRawData());
        String programName = nullableText(rawData.path("programName").asText(null));
        String programGroup = nullableText(rawData.path("programGroup").asText(null));

        String normalizedKeyword = keyword == null ? null : keyword.trim().toLowerCase(Locale.ROOT);
        if (normalizedKeyword != null && !normalizedKeyword.isBlank()) {
            String candidate = ((programName == null ? "" : programName) + " " + (programGroup == null ? "" : programGroup))
                    .toLowerCase(Locale.ROOT);
            if (!candidate.contains(normalizedKeyword)) {
                return null;
            }
        }

        List<ProgramParticipant> participants = programParticipantRepository.findByProgram_IdOrderByIdAsc(program.getId());
        int matchedCount = (int) participants.stream().filter(participant -> participant.getResident() != null).count();
        int unmatchedCount = participants.size() - matchedCount;

        return ProgramListItemResponse.builder()
                .programId(program.getId())
                .targetDate(program.getTargetDate().toString())
                .programName(programName)
                .programGroup(programGroup)
                .participantCount(participants.size())
                .matchedParticipantCount(matchedCount)
                .unmatchedParticipantCount(unmatchedCount)
                .createdAt(formatDateTime(program.getCreatedAt()))
                .build();
    }

    private ProgramDetailResponse toDetailResponse(Program program) {
        List<ProgramParticipantResponse> participants = programParticipantRepository.findByProgram_IdOrderByIdAsc(program.getId())
                .stream()
                .map(this::toParticipantResponse)
                .toList();

        return ProgramDetailResponse.builder()
                .programId(program.getId())
                .targetDate(program.getTargetDate().toString())
                .rawData(toJsonNode(program.getRawData()))
                .createdAt(formatDateTime(program.getCreatedAt()))
                .participants(participants)
                .build();
    }

    private ProgramParticipantResponse toParticipantResponse(ProgramParticipant participant) {
        return ProgramParticipantResponse.builder()
                .participantId(participant.getId())
                .residentId(participant.getResident() == null ? null : participant.getResident().getId())
                .residentName(participant.getResident() == null ? null : participant.getResident().getName())
                .rawResidentName(participant.getRawResidentName())
                .attended(Boolean.TRUE.equals(participant.getAttended()))
                .matchStatus(participant.getMatchStatus().name())
                .rawData(toJsonNode(participant.getRawData()))
                .build();
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."));
    }

    private LocalDate parseRequiredDate(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, fieldName + " 값이 필요합니다. (YYYY-MM-DD)");
        }
        return parseDateOrDefault(value, null, fieldName);
    }

    private LocalDate parseDateOrDefault(String value, LocalDate defaultValue, String fieldName) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return LocalDate.parse(value);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, fieldName + " 형식은 YYYY-MM-DD 이어야 합니다.");
        }
    }

    private String toJson(JsonNode node) {
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "JSON 직렬화에 실패했습니다.");
        }
    }

    private JsonNode toJsonNode(String value) {
        try {
            return objectMapper.readTree(value == null ? "{}" : value);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "저장된 JSON 파싱에 실패했습니다.");
        }
    }

    private String formatDateTime(OffsetDateTime value) {
        if (value == null) {
            return null;
        }
        return DATE_TIME_FORMATTER.format(value);
    }

    private String nullableText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

