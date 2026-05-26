package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.MonthlyProgram;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalProgramItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalResidentItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalResidentListResponse;
import com.ssafy.k14f207.backend.records.dto.response.MonthlyProgramDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramListResponse;
import com.ssafy.k14f207.backend.records.repository.MonthlyProgramRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.repository.UserRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class GuardianPortalService {

    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
    private static final LocalDate DEFAULT_FROM = LocalDate.of(1900, 1, 1);
    private static final LocalDate DEFAULT_TO = LocalDate.of(2999, 12, 31);
    private static final int DEFAULT_PHOTO_PAGE_SIZE = 20;
    private static final int MAX_PHOTO_PAGE_SIZE = 50;

    private final GuardianRepository guardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final FacilityRepository facilityRepository;
    private final UserRepository userRepository;
    private final ResidentRepository residentRepository;
    private final Repository refinedRecordRepository;
    private final RawRecordRepository rawRecordRepository;
    private final MonthlyProgramRepository monthlyProgramRepository;
    private final ProgramRepository programRepository;
    private final ProgramParticipantRepository programParticipantRepository;
    private final ProgramPhotoRepository programPhotoRepository;
    private final ObjectStorageService objectStorageService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public GuardianPortalResidentListResponse listMyResidents(UserPrincipal userPrincipal) {
        List<Guardian> guardians = resolveGuardiansForUser(userPrincipal);
        List<Long> guardianIds = guardians.stream().map(Guardian::getId).toList();
        List<ResidentGuardian> links = residentGuardianRepository.findByGuardianIdInAndConsentStatus(
                guardianIds,
                ConsentStatus.CONSENTED
        );

        if (links.isEmpty()) {
            return GuardianPortalResidentListResponse.builder()
                    .residents(List.of())
                    .totalCount(0)
                    .build();
        }

        LinkedHashSet<Long> residentIds = new LinkedHashSet<>();
        for (ResidentGuardian link : links) {
            residentIds.add(link.getResidentId());
        }

        Map<Long, Resident> residentById = new LinkedHashMap<>();
        for (Resident resident : residentRepository.findAllById(residentIds)) {
            residentById.put(resident.getId(), resident);
        }

        LinkedHashSet<Long> facilityIds = new LinkedHashSet<>();
        for (Resident resident : residentById.values()) {
            facilityIds.add(resident.getFacilityId());
        }

        Map<Long, String> facilityNameById = new LinkedHashMap<>();
        for (Facility facility : facilityRepository.findAllById(facilityIds)) {
            facilityNameById.put(facility.getId(), facility.getName());
        }

        List<GuardianPortalResidentItemResponse> residents = new ArrayList<>();
        for (Long residentId : residentIds) {
            Resident resident = residentById.get(residentId);
            if (resident == null) {
                continue;
            }
            residents.add(GuardianPortalResidentItemResponse.builder()
                    .residentId(resident.getId())
                    .facilityId(resident.getFacilityId())
                    .residentName(resident.getName())
                    .facilityName(facilityNameById.get(resident.getFacilityId()))
                    .room(resident.getRoom())
                    .build());
        }

        return GuardianPortalResidentListResponse.builder()
                .residents(residents)
                .totalCount(residents.size())
                .build();
    }

    @Transactional(readOnly = true)
    public MonthlyProgramDetailResponse getMonthlyProgram(
            UserPrincipal userPrincipal,
            Long facilityId,
            String month
    ) {
        validateAccessToFacility(userPrincipal, facilityId);
        LocalDate monthStartDate = parseMonth(month);

        MonthlyProgram monthlyProgram = monthlyProgramRepository.findByFacility_IdAndMonthStartDate(
                        facilityId,
                        monthStartDate
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_NOT_FOUND, "Monthly program not found."));

        return MonthlyProgramDetailResponse.builder()
                .monthlyProgramId(monthlyProgram.getId())
                .monthStartDate(monthlyProgram.getMonthStartDate().toString())
                .rawData(toJsonNode(monthlyProgram.getRawData()))
                .updatedAt(formatDateTime(monthlyProgram.getUpdatedAt()))
                .build();
    }

    @Transactional(readOnly = true)
    public ProgramListResponse listPrograms(
            UserPrincipal userPrincipal,
            Long facilityId,
            String from,
            String to
    ) {
        validateAccessToFacility(userPrincipal, facilityId);

        LocalDate fromDate = parseDateOrDefault(from, DEFAULT_FROM, "from");
        LocalDate toDate = parseDateOrDefault(to, DEFAULT_TO, "to");
        if (fromDate.isAfter(toDate)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "from date must be on or before to date.");
        }

        List<ProgramListItemResponse> programs = programRepository
                .findByFacility_IdAndTargetDateBetweenOrderByTargetDateDescIdDesc(facilityId, fromDate, toDate)
                .stream()
                .map(this::toProgramListItem)
                .toList();

        return ProgramListResponse.builder()
                .programs(programs)
                .totalCount(programs.size())
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalDetailListResponse listResidentDetails(
            UserPrincipal userPrincipal,
            Long residentId,
            String from,
            String to
    ) {
        validateAccessByNameAndPhone(userPrincipal, residentId);

        LocalDate fromDate = parseDateOrDefault(from, DEFAULT_FROM, "from");
        LocalDate toDate = parseDateOrDefault(to, DEFAULT_TO, "to");
        if (fromDate.isAfter(toDate)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "from date must be on or before to date.");
        }

        List<RefinedRecord> records = refinedRecordRepository
                .findByResident_IdAndApprovalStatusAndRecordDateBetweenOrderByRecordDateDescIdDesc(
                        residentId,
                        ApprovalStatus.APPROVED,
                        fromDate,
                        toDate
                );

        List<GuardianPortalDetailListItemResponse> items = records.stream()
                .map(record -> GuardianPortalDetailListItemResponse.builder()
                        .detailId(record.getId())
                        .residentId(record.getResident().getId())
                        .residentName(record.getResident().getName())
                        .recordDate(record.getRecordDate().toString())
                        .updatedAt(formatDateTime(record.getUpdatedAt()))
                        .build())
                .toList();

        return GuardianPortalDetailListResponse.builder()
                .details(items)
                .totalCount(items.size())
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalDetailResponse getResidentDetail(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId,
            Long facilityId
    ) {
        validateResidentFacility(residentId, facilityId);
        validateAccessByNameAndPhone(userPrincipal, residentId);

        RefinedRecord detail = resolveApprovedDetail(residentId, detailId);
        JsonNode rawData = rawRecordRepository.findById(detail.getRawRecordId())
                .map(rawRecord -> toJsonNode(rawRecord.getRawData()))
                .orElseGet(() -> toJsonNode("{}"));

        List<GuardianPortalProgramItemResponse> programs = buildProgramItems(residentId, detail.getRecordDate());
        Facility facility = facilityRepository.findById(detail.getResident().getFacilityId()).orElse(null);

        return GuardianPortalDetailResponse.builder()
                .detailId(detail.getId())
                .residentId(detail.getResident().getId())
                .residentName(detail.getResident().getName())
                .recordDate(detail.getRecordDate().toString())
                .facilityName(facility == null ? null : facility.getName())
                .facilityContactPhone(facility == null ? null : facility.getContactPhone())
                .currentText(toJsonNode(detail.getCurrentText()))
                .rawData(rawData)
                .programs(programs)
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalPhotoPageResponse getResidentDetailPhotos(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId,
            Long facilityId,
            Integer page,
            Integer size
    ) {
        validateResidentFacility(residentId, facilityId);
        validateAccessByNameAndPhone(userPrincipal, residentId);
        RefinedRecord detail = resolveApprovedDetail(residentId, detailId);

        int resolvedPage = page == null ? 0 : page;
        int resolvedSize = size == null ? DEFAULT_PHOTO_PAGE_SIZE : size;
        validatePagination(resolvedPage, resolvedSize);

        LinkedHashSet<Long> programIds = new LinkedHashSet<>();
        for (ProgramParticipant participant : programParticipantRepository
                .findAttendedWithProgramByResidentIdAndTargetDate(residentId, detail.getRecordDate())) {
            programIds.add(participant.getProgram().getId());
        }

        if (programIds.isEmpty()) {
            return GuardianPortalPhotoPageResponse.builder()
                    .detailId(detailId)
                    .page(resolvedPage)
                    .size(resolvedSize)
                    .totalElements(0)
                    .totalPages(0)
                    .hasNext(false)
                    .photos(List.of())
                    .build();
        }

        PageRequest pageable = PageRequest.of(
                resolvedPage,
                resolvedSize,
                Sort.by(Sort.Order.desc("uploadedAt"), Sort.Order.desc("id"))
        );
        Page<ProgramPhoto> photoPage = programPhotoRepository.findPageByProgramIds(programIds, pageable);

        List<GuardianPortalPhotoItemResponse> photos = photoPage.getContent().stream()
                .map(photo -> GuardianPortalPhotoItemResponse.builder()
                        .photoId(photo.getId())
                        .programId(photo.getProgram().getId())
                        .targetDate(photo.getProgram().getTargetDate().toString())
                        .thumbnailUrl(objectStorageService.createProgramPhotoThumbnailAccessUrl(photo.getPhotoUrl()))
                        .uploadedAt(formatDateTime(photo.getUploadedAt()))
                        .build())
                .toList();

        return GuardianPortalPhotoPageResponse.builder()
                .detailId(detailId)
                .page(photoPage.getNumber())
                .size(photoPage.getSize())
                .totalElements(photoPage.getTotalElements())
                .totalPages(photoPage.getTotalPages())
                .hasNext(photoPage.hasNext())
                .photos(photos)
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalPhotoPageResponse getResidentPhotos(
            UserPrincipal userPrincipal,
            Long residentId,
            Long facilityId,
            Integer page,
            Integer size
    ) {
        validateResidentFacility(residentId, facilityId);
        validateAccessByNameAndPhone(userPrincipal, residentId);

        int resolvedPage = page == null ? 0 : page;
        int resolvedSize = size == null ? DEFAULT_PHOTO_PAGE_SIZE : size;
        validatePagination(resolvedPage, resolvedSize);

        PageRequest pageable = PageRequest.of(
                resolvedPage,
                resolvedSize,
                Sort.by(Sort.Order.desc("uploadedAt"), Sort.Order.desc("id"))
        );
        Page<ProgramPhoto> photoPage = programPhotoRepository.findPageByResidentIdAndFacilityId(
                residentId,
                facilityId,
                pageable
        );

        List<GuardianPortalPhotoItemResponse> photos = photoPage.getContent().stream()
                .map(photo -> GuardianPortalPhotoItemResponse.builder()
                        .photoId(photo.getId())
                        .programId(photo.getProgram().getId())
                        .targetDate(photo.getProgram().getTargetDate().toString())
                        .photoUrl(objectStorageService.createProgramPhotoAccessUrl(photo.getPhotoUrl()))
                        .thumbnailUrl(objectStorageService.createProgramPhotoThumbnailAccessUrl(photo.getPhotoUrl()))
                        .uploadedAt(formatDateTime(photo.getUploadedAt()))
                        .build())
                .toList();

        return GuardianPortalPhotoPageResponse.builder()
                .detailId(null)
                .page(photoPage.getNumber())
                .size(photoPage.getSize())
                .totalElements(photoPage.getTotalElements())
                .totalPages(photoPage.getTotalPages())
                .hasNext(photoPage.hasNext())
                .photos(photos)
                .build();
    }

    @Transactional(readOnly = true)
    public PhotoAccessUrlResponse getResidentDetailPhotoUrl(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId,
            Long facilityId,
            Long photoId
    ) {
        validateResidentFacility(residentId, facilityId);
        validateAccessByNameAndPhone(userPrincipal, residentId);
        RefinedRecord detail = resolveApprovedDetail(residentId, detailId);
        List<Long> programIds = findAttendedProgramIds(residentId, detail.getRecordDate());
        ProgramPhoto photo = findPhotoInPrograms(photoId, programIds);

        return PhotoAccessUrlResponse.builder()
                .photoId(photo.getId())
                .photoUrl(objectStorageService.createProgramPhotoAccessUrl(photo.getPhotoUrl()))
                .build();
    }

    private List<GuardianPortalProgramItemResponse> buildProgramItems(Long residentId, LocalDate targetDate) {
        Map<Long, ProgramParticipant> byProgramId = new LinkedHashMap<>();
        for (ProgramParticipant participant : programParticipantRepository
                .findAttendedWithProgramByResidentIdAndTargetDate(residentId, targetDate)) {
            byProgramId.putIfAbsent(participant.getProgram().getId(), participant);
        }

        List<GuardianPortalProgramItemResponse> items = new ArrayList<>();
        for (ProgramParticipant participant : byProgramId.values()) {
            items.add(GuardianPortalProgramItemResponse.builder()
                    .programId(participant.getProgram().getId())
                    .targetDate(participant.getProgram().getTargetDate().toString())
                    .attended(Boolean.TRUE.equals(participant.getAttended()))
                    .programRawData(toJsonNode(participant.getProgram().getRawData()))
                    .participantRawData(toJsonNode(participant.getRawData()))
                    .build());
        }
        return items;
    }

    private List<Long> findAttendedProgramIds(Long residentId, LocalDate targetDate) {
        return programParticipantRepository.findAttendedWithProgramByResidentIdAndTargetDate(residentId, targetDate)
                .stream()
                .map(participant -> participant.getProgram().getId())
                .distinct()
                .toList();
    }

    private ProgramPhoto findPhotoInPrograms(Long photoId, List<Long> programIds) {
        if (programIds.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "사진 정보를 찾을 수 없습니다.");
        }
        return programPhotoRepository.findByIdAndProgram_IdIn(photoId, programIds)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REQUEST, "사진 정보를 찾을 수 없습니다."));
    }

    private User loadAuthenticatedUser(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Guardian account information is missing.");
        }
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "User not found."));
        if (user.getName() == null || user.getName().isBlank()
                || user.getPhone() == null || user.getPhone().isBlank()) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "Guardian identity is incomplete. Re-login with Kakao required (phone consent).");
        }
        return user;
    }

    private List<Guardian> resolveGuardiansForUser(UserPrincipal userPrincipal) {
        User user = loadAuthenticatedUser(userPrincipal);
        String normalizedPhone = PhoneNumbers.normalizeKorean(user.getPhone());
        List<Guardian> matches = guardianRepository.findAllByNameAndPhone(user.getName(), normalizedPhone);
        if (matches.isEmpty()) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "No matching guardian for this account.");
        }
        return matches;
    }

    private void validateResidentFacility(Long residentId, Long facilityId) {
        if (facilityId == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "facilityId is required.");
        }
        Resident resident = residentRepository.findById(residentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "No access to this resident."));
        if (!facilityId.equals(resident.getFacilityId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "Resident does not belong to the given facility.");
        }
    }

    private Guardian validateAccessByNameAndPhone(UserPrincipal userPrincipal, Long residentId) {
        User user = loadAuthenticatedUser(userPrincipal);
        List<ResidentGuardian> links = residentGuardianRepository.findByResidentIdAndConsentStatus(
                residentId,
                ConsentStatus.CONSENTED
        );
        if (links.isEmpty()) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "No access to this resident.");
        }
        LinkedHashSet<Long> guardianIds = new LinkedHashSet<>();
        for (ResidentGuardian link : links) {
            guardianIds.add(link.getGuardianId());
        }
        String userPhone = PhoneNumbers.normalizeKorean(user.getPhone());
        return guardianRepository.findAllById(guardianIds).stream()
                .filter(g -> user.getName().equals(g.getName())
                        && userPhone != null
                        && userPhone.equals(PhoneNumbers.normalizeKorean(g.getPhone())))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "No access to this resident."));
    }

    private void validateAccessToFacility(UserPrincipal userPrincipal, Long facilityId) {
        if (facilityId == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "facilityId is required.");
        }
        List<Guardian> guardians = resolveGuardiansForUser(userPrincipal);
        List<Long> guardianIds = guardians.stream().map(Guardian::getId).toList();
        List<ResidentGuardian> links = residentGuardianRepository.findByGuardianIdInAndConsentStatus(
                guardianIds,
                ConsentStatus.CONSENTED
        );
        if (links.isEmpty()) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "No access to this facility.");
        }
        LinkedHashSet<Long> residentIds = new LinkedHashSet<>();
        for (ResidentGuardian link : links) {
            residentIds.add(link.getResidentId());
        }
        for (Resident resident : residentRepository.findAllById(residentIds)) {
            if (facilityId.equals(resident.getFacilityId())) {
                return;
            }
        }
        throw new BusinessException(ErrorCode.FORBIDDEN, "No access to this facility.");
    }

    private ProgramListItemResponse toProgramListItem(Program program) {
        JsonNode rawData = toJsonNode(program.getRawData());
        String programName = nullableText(rawData.path("programName").asText(null));
        String programGroup = nullableText(rawData.path("programGroup").asText(null));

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

    private RefinedRecord resolveApprovedDetail(Long residentId, Long detailId) {
        return refinedRecordRepository.findByIdAndResident_IdAndApprovalStatus(
                        detailId,
                        residentId,
                        ApprovalStatus.APPROVED
                )
                .orElseThrow(() -> new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "Detail record not found."));
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "page must be zero or greater.");
        }
        if (size <= 0 || size > MAX_PHOTO_PAGE_SIZE) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "size must be between 1 and " + MAX_PHOTO_PAGE_SIZE + "."
            );
        }
    }

    private LocalDate parseDateOrDefault(String value, LocalDate defaultValue, String fieldName) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return LocalDate.parse(value);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, fieldName + " format must be YYYY-MM-DD.");
        }
    }

    private LocalDate parseMonth(String month) {
        if (month == null || month.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "month parameter is required. (YYYY-MM)");
        }
        try {
            return LocalDate.parse(month + "-01");
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "month format must be YYYY-MM.");
        }
    }

    private JsonNode toJsonNode(String value) {
        try {
            return objectMapper.readTree(value == null ? "{}" : value);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to parse JSON payload.");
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
