package com.ssafy.k14f207.backend.management.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianListResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianResidentSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsRecordResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsResidentResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsSendHistoryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ManagementCareDetailsSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkItemResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianLinkListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryGuardianResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResidentGuardianResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResidentResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentManagementSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentSummaryResponse;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.ProgramParticipant;
import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalDetailListResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalPhotoPageResponse;
import com.ssafy.k14f207.backend.records.dto.response.GuardianPortalProgramItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.PhotoAccessUrlResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.ManagementCareDetailSummaryProjection;
import com.ssafy.k14f207.backend.records.repository.NotifResidentSummaryProjection;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ManagementQueryService {

    private static final LocalDate DEFAULT_FROM = LocalDate.of(1900, 1, 1);
    private static final LocalDate DEFAULT_TO = LocalDate.of(2999, 12, 31);
    private static final int DEFAULT_PHOTO_PAGE_SIZE = 20;
    private static final int MAX_PHOTO_PAGE_SIZE = 50;
    private static final int DEFAULT_LIST_PAGE_SIZE = 20;
    private static final int MAX_LIST_PAGE_SIZE = 200;

    private final FacilityRepository facilityRepository;
    private final ResidentRepository residentRepository;
    private final GuardianRepository guardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final Repository refinedRecordRepository;
    private final RawRecordRepository rawRecordRepository;
    private final ProgramParticipantRepository programParticipantRepository;
    private final ProgramPhotoRepository programPhotoRepository;
    private final AppNotificationRepository appNotificationRepository;
    private final ObjectStorageService objectStorageService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public FacilityDetailResponse getFacilityDetail(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        Facility facility = facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "Facility account not found."));
        return FacilityDetailResponse.from(facility);
    }

    @Transactional(readOnly = true)
    public ResidentListResponse listResidents(
            UserPrincipal userPrincipal,
            String keyword,
            Integer page,
            Integer size,
            String sort
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        String normalizedKeyword = normalizeKeyword(keyword);

        List<Resident> residents;
        Page<Resident> residentPage = null;
        if (page == null && size == null) {
            residents = residentRepository.searchByFacilityId(facilityId, normalizedKeyword);
        } else {
            int resolvedPage = page == null ? 0 : page;
            int resolvedSize = size == null ? DEFAULT_LIST_PAGE_SIZE : size;
            validateListPagination(resolvedPage, resolvedSize);
            PageRequest pageable = PageRequest.of(resolvedPage, resolvedSize, resolveResidentSort(sort));
            residentPage = residentRepository.searchPageByFacilityId(facilityId, normalizedKeyword, pageable);
            residents = residentPage.getContent();
        }

        List<Long> residentIds = residents.stream().map(Resident::getId).toList();
        Map<Long, Integer> guardianCountByResidentId = countGuardiansByResidentIds(residentIds);

        List<ResidentSummaryResponse> items = residents.stream()
                .map(resident -> ResidentSummaryResponse.from(
                        resident,
                        guardianCountByResidentId.getOrDefault(resident.getId(), 0)
                ))
                .toList();
        if (residentPage != null) {
            return ResidentListResponse.fromPage(
                    items,
                    residentPage.getTotalElements(),
                    residentPage.getNumber(),
                    residentPage.getSize(),
                    residentPage.getTotalPages(),
                    residentPage.hasNext()
            );
        }
        return ResidentListResponse.from(items);
    }

    @Transactional(readOnly = true)
    public ResidentGuardianLinkListResponse listResidentGuardianLinks(UserPrincipal userPrincipal) {
        Long facilityId = resolveFacilityId(userPrincipal);

        List<ResidentGuardianLinkItemResponse> links = residentGuardianRepository
                .findResidentGuardianLinksByFacilityId(facilityId)
                .stream()
                .map(ResidentGuardianLinkItemResponse::from)
                .toList();

        return ResidentGuardianLinkListResponse.from(links);
    }

    @Transactional(readOnly = true)
    public ResidentDetailResponse getResidentDetail(UserPrincipal userPrincipal, Long residentId) {
        Long facilityId = resolveFacilityId(userPrincipal);

        Resident resident = residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.RESIDENT_NOT_FOUND,
                        "Resident not found. residentId=" + residentId
                ));

        List<ResidentGuardian> residentGuardians = residentGuardianRepository.findByResidentId(resident.getId());
        List<Long> guardianIds = residentGuardians.stream().map(ResidentGuardian::getGuardianId).toList();
        Map<Long, Guardian> guardianById = guardianIds.isEmpty()
                ? Collections.emptyMap()
                : guardianRepository.findAllById(guardianIds).stream()
                        .collect(Collectors.toMap(Guardian::getId, Function.identity()));

        List<ResidentGuardianSummaryResponse> guardians = residentGuardians.stream()
                .map(link -> toResidentGuardianSummary(link, guardianById))
                .filter(java.util.Objects::nonNull)
                .sorted(java.util.Comparator.comparing(ResidentGuardianSummaryResponse::getGuardianId))
                .toList();

        return ResidentDetailResponse.from(resident, guardians);
    }

    @Transactional(readOnly = true)
    public GuardianListResponse listGuardians(
            UserPrincipal userPrincipal,
            String keyword,
            Integer page,
            Integer size,
            String sort
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        String normalizedKeyword = normalizeKeyword(keyword);

        List<Guardian> guardians;
        Page<Guardian> guardianPage = null;
        if (page == null && size == null) {
            guardians = guardianRepository.searchByFacilityId(facilityId, normalizedKeyword);
        } else {
            int resolvedPage = page == null ? 0 : page;
            int resolvedSize = size == null ? DEFAULT_LIST_PAGE_SIZE : size;
            validateListPagination(resolvedPage, resolvedSize);
            PageRequest pageable = PageRequest.of(resolvedPage, resolvedSize, resolveGuardianSort(sort));
            guardianPage = guardianRepository.searchPageByFacilityId(facilityId, normalizedKeyword, pageable);
            guardians = guardianPage.getContent();
        }

        List<Long> guardianIds = guardians.stream().map(Guardian::getId).toList();
        Map<Long, Integer> residentCountByGuardianId = countResidentsByGuardianIds(guardianIds, facilityId);

        List<GuardianSummaryResponse> items = guardians.stream()
                .map(guardian -> GuardianSummaryResponse.from(
                        guardian,
                        residentCountByGuardianId.getOrDefault(guardian.getId(), 0)
                ))
                .toList();

        if (guardianPage != null) {
            return GuardianListResponse.fromPage(
                    items,
                    guardianPage.getTotalElements(),
                    guardianPage.getNumber(),
                    guardianPage.getSize(),
                    guardianPage.getTotalPages(),
                    guardianPage.hasNext()
            );
        }
        return GuardianListResponse.from(items);
    }

    @Transactional(readOnly = true)
    public ResidentManagementSummaryResponse listResidentManagementSummary(
            UserPrincipal userPrincipal,
            Integer page,
            Integer size,
            String keyword,
            String sort
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        String normalizedKeyword = normalizeKeyword(keyword);
        int resolvedPage = page == null ? 0 : page;
        int resolvedSize = size == null ? DEFAULT_LIST_PAGE_SIZE : size;
        validateListPagination(resolvedPage, resolvedSize);

        PageRequest pageable = PageRequest.of(resolvedPage, resolvedSize, resolveResidentSort(sort));
        Page<Resident> residentPage = residentRepository.searchPageByFacilityId(facilityId, normalizedKeyword, pageable);
        List<Resident> residents = residentPage.getContent();
        List<Long> residentIds = residents.stream().map(Resident::getId).toList();

        Map<Long, List<ResidentGuardian>> linksByResidentId = residentIds.isEmpty()
                ? Collections.emptyMap()
                : residentGuardianRepository.findByResidentIdIn(residentIds).stream()
                        .collect(Collectors.groupingBy(ResidentGuardian::getResidentId));
        List<Long> linkedGuardianIds = linksByResidentId.values().stream()
                .flatMap(List::stream)
                .map(ResidentGuardian::getGuardianId)
                .distinct()
                .toList();
        Map<Long, Guardian> guardianById = linkedGuardianIds.isEmpty()
                ? Collections.emptyMap()
                : guardianRepository.findAllById(linkedGuardianIds).stream()
                        .collect(Collectors.toMap(Guardian::getId, Function.identity()));

        List<ResidentManagementSummaryResidentResponse> residentRows = residents.stream()
                .map(resident -> {
                    List<ResidentManagementSummaryResidentGuardianResponse> guardians = linksByResidentId
                            .getOrDefault(resident.getId(), List.of())
                            .stream()
                            .map(link -> toResidentManagementGuardian(link, guardianById))
                            .filter(Objects::nonNull)
                            .sorted(Comparator.comparing(ResidentManagementSummaryResidentGuardianResponse::getGuardianId))
                            .toList();
                    return ResidentManagementSummaryResidentResponse.from(resident, guardians);
                })
                .toList();

        List<ResidentManagementSummaryGuardianResponse> guardianRows = buildResidentManagementGuardianRows(
                facilityId,
                normalizedKeyword
        );

        return ResidentManagementSummaryResponse.of(
                residentRows,
                guardianRows,
                residentPage.getTotalElements(),
                residentPage.getNumber(),
                residentPage.getSize(),
                residentPage.getTotalPages(),
                residentPage.hasNext()
        );
    }

    @Transactional(readOnly = true)
    public ManagementCareDetailsSummaryResponse getCareDetailsSummary(UserPrincipal userPrincipal) {
        Long facilityId = resolveFacilityId(userPrincipal);

        List<Resident> residents = residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId);
        Map<Long, List<ManagementCareDetailsRecordResponse>> detailsByResidentId = new LinkedHashMap<>();
        for (ManagementCareDetailSummaryProjection projection
                : refinedRecordRepository.findApprovedDetailSummariesByFacilityId(facilityId)) {
            List<ManagementCareDetailsRecordResponse> records = detailsByResidentId.computeIfAbsent(
                    projection.getResidentId(),
                    ignored -> new ArrayList<>()
            );
            records.add(ManagementCareDetailsRecordResponse.builder()
                    .detailId(projection.getDetailId())
                    .recordDate(projection.getRecordDate())
                    .updatedAt(projection.getUpdatedAt())
                    .status("ready")
                    .build());
        }

        List<ManagementCareDetailsResidentResponse> residentRows = residents.stream()
                .map(resident -> ManagementCareDetailsResidentResponse.builder()
                        .residentId(resident.getId())
                        .name(resident.getName())
                        .room(resident.getRoom())
                        .details(detailsByResidentId.getOrDefault(resident.getId(), List.of()))
                        .build())
                .toList();

        List<ManagementCareDetailsSendHistoryResponse> sendHistories = appNotificationRepository
                .findResidentSummariesByFacilityIdAndTargetDateRange(facilityId, null, null)
                .stream()
                .map(this::toCareDetailsSendHistory)
                .toList();

        return ManagementCareDetailsSummaryResponse.of(residentRows, sendHistories);
    }

    @Transactional(readOnly = true)
    public GuardianDetailResponse getGuardianDetail(UserPrincipal userPrincipal, Long guardianId) {
        Long facilityId = resolveFacilityId(userPrincipal);

        Guardian guardian = guardianRepository.findByIdAndFacilityId(guardianId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.GUARDIAN_NOT_FOUND,
                        "Guardian not found. guardianId=" + guardianId
                ));

        List<ResidentGuardian> guardianLinks = residentGuardianRepository.findByGuardianId(guardianId);
        List<Long> residentIds = guardianLinks.stream().map(ResidentGuardian::getResidentId).toList();

        Map<Long, Resident> residentById = residentIds.isEmpty()
                ? Collections.emptyMap()
                : residentRepository.findAllById(residentIds).stream()
                        .filter(resident -> resident.getFacilityId().equals(facilityId))
                        .collect(Collectors.toMap(Resident::getId, Function.identity()));

        List<GuardianResidentSummaryResponse> residents = guardianLinks.stream()
                .map(link -> toGuardianResidentSummary(link, residentById))
                .filter(java.util.Objects::nonNull)
                .sorted(java.util.Comparator.comparing(GuardianResidentSummaryResponse::getResidentId))
                .toList();

        return GuardianDetailResponse.from(guardian, residents);
    }

    @Transactional(readOnly = true)
    public GuardianPortalDetailListResponse listResidentRecordDetails(
            UserPrincipal userPrincipal,
            Long residentId,
            String from,
            String to
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        Resident resident = residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.RESIDENT_NOT_FOUND,
                        "Resident not found. residentId=" + residentId
                ));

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

        List<GuardianPortalDetailListItemResponse> details = records.stream()
                .map(record -> GuardianPortalDetailListItemResponse.builder()
                        .detailId(record.getId())
                        .residentId(resident.getId())
                        .residentName(resident.getName())
                        .recordDate(record.getRecordDate().toString())
                        .updatedAt(record.getUpdatedAt() == null ? null : record.getUpdatedAt().toString())
                        .build())
                .toList();

        return GuardianPortalDetailListResponse.builder()
                .details(details)
                .totalCount(details.size())
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalDetailResponse getResidentRecordDetail(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId
    ) {
        Facility facility = resolveFacility(userPrincipal);
        Long facilityId = facility.getId();
        residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.RESIDENT_NOT_FOUND,
                        "Resident not found. residentId=" + residentId
                ));

        RefinedRecord detail = resolveApprovedResidentRecordDetail(facilityId, residentId, detailId);
        JsonNode rawData = rawRecordRepository.findById(detail.getRawRecordId())
                .map(rawRecord -> toJsonNode(rawRecord.getRawData()))
                .orElseGet(() -> toJsonNode("{}"));

        return GuardianPortalDetailResponse.builder()
                .detailId(detail.getId())
                .residentId(residentId)
                .residentName(detail.getResident().getName())
                .recordDate(detail.getRecordDate().toString())
                .facilityName(facility.getName())
                .facilityContactPhone(facility.getContactPhone())
                .currentText(toJsonNode(detail.getCurrentText()))
                .rawData(rawData)
                .programs(buildProgramItems(residentId, detail.getRecordDate()))
                .build();
    }

    @Transactional(readOnly = true)
    public GuardianPortalPhotoPageResponse getResidentRecordDetailPhotos(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId,
            Integer page,
            Integer size
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.RESIDENT_NOT_FOUND,
                        "Resident not found. residentId=" + residentId
                ));
        RefinedRecord detail = resolveApprovedResidentRecordDetail(facilityId, residentId, detailId);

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
                        .thumbnailUrl(objectStorageService.createProgramPhotoThumbnailAccessUrl(photo.getPhotoUrl()))
                        .uploadedAt(photo.getUploadedAt() == null ? null : photo.getUploadedAt().toString())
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
    public PhotoAccessUrlResponse getResidentRecordDetailPhotoUrl(
            UserPrincipal userPrincipal,
            Long residentId,
            Long detailId,
            Long photoId
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.RESIDENT_NOT_FOUND,
                        "Resident not found. residentId=" + residentId
                ));
        RefinedRecord detail = resolveApprovedResidentRecordDetail(facilityId, residentId, detailId);
        List<Long> programIds = findAttendedProgramIds(residentId, detail.getRecordDate());
        ProgramPhoto photo = findPhotoInPrograms(photoId, programIds);

        return PhotoAccessUrlResponse.builder()
                .photoId(photo.getId())
                .photoUrl(objectStorageService.createProgramPhotoAccessUrl(photo.getPhotoUrl()))
                .build();
    }

    private Long resolveFacilityId(UserPrincipal userPrincipal) {
        return resolveFacility(userPrincipal).getId();
    }

    private Facility resolveFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."));
    }

    private Map<Long, Integer> countGuardiansByResidentIds(List<Long> residentIds) {
        if (residentIds.isEmpty()) {
            return Collections.emptyMap();
        }

        return residentGuardianRepository.findByResidentIdIn(residentIds).stream()
                .collect(Collectors.groupingBy(
                        ResidentGuardian::getResidentId,
                        Collectors.collectingAndThen(Collectors.counting(), Long::intValue)
                ));
    }

    private Map<Long, Integer> countResidentsByGuardianIds(List<Long> guardianIds, Long facilityId) {
        if (guardianIds.isEmpty()) {
            return Collections.emptyMap();
        }

        Set<Long> residentIdSet = residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId).stream()
                .map(Resident::getId)
                .collect(Collectors.toSet());

        if (residentIdSet.isEmpty()) {
            return Collections.emptyMap();
        }

        return residentGuardianRepository.findByGuardianIdIn(guardianIds).stream()
                .filter(link -> residentIdSet.contains(link.getResidentId()))
                .collect(Collectors.groupingBy(
                        ResidentGuardian::getGuardianId,
                        Collectors.collectingAndThen(Collectors.counting(), Long::intValue)
                ));
    }

    private Sort resolveResidentSort(String sort) {
        String[] tokens = sort == null ? new String[0] : sort.split(",", 2);
        String property = tokens.length > 0 ? tokens[0].trim() : "";
        String direction = tokens.length > 1 ? tokens[1].trim() : "";

        String mappedProperty = switch (property) {
            case "name" -> "name";
            case "id" -> "id";
            case "admittedAt" -> "admittedAt";
            default -> "admittedAt";
        };
        Sort.Direction mappedDirection = "asc".equalsIgnoreCase(direction)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(new Sort.Order(mappedDirection, mappedProperty), new Sort.Order(Sort.Direction.DESC, "id"));
    }

    private Sort resolveGuardianSort(String sort) {
        String[] tokens = sort == null ? new String[0] : sort.split(",", 2);
        String property = tokens.length > 0 ? tokens[0].trim() : "";
        String direction = tokens.length > 1 ? tokens[1].trim() : "";

        String mappedProperty = switch (property) {
            case "phone" -> "phone";
            case "id" -> "id";
            case "name" -> "name";
            default -> "name";
        };
        Sort.Direction mappedDirection = "desc".equalsIgnoreCase(direction)
                ? Sort.Direction.DESC
                : Sort.Direction.ASC;
        return Sort.by(new Sort.Order(mappedDirection, mappedProperty), new Sort.Order(Sort.Direction.DESC, "id"));
    }

    private void validateListPagination(int page, int size) {
        if (page < 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "page must be zero or greater.");
        }
        if (size <= 0 || size > MAX_LIST_PAGE_SIZE) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "size must be between 1 and " + MAX_LIST_PAGE_SIZE + "."
            );
        }
    }

    private ResidentManagementSummaryResidentGuardianResponse toResidentManagementGuardian(
            ResidentGuardian link,
            Map<Long, Guardian> guardianById
    ) {
        Guardian guardian = guardianById.get(link.getGuardianId());
        if (guardian == null) {
            return null;
        }
        return ResidentManagementSummaryResidentGuardianResponse.from(guardian, link);
    }

    private List<ResidentManagementSummaryGuardianResponse> buildResidentManagementGuardianRows(
            Long facilityId,
            String keyword
    ) {
        List<Guardian> guardians = guardianRepository.searchByFacilityId(facilityId, keyword);
        if (guardians.isEmpty()) {
            return List.of();
        }

        List<Long> guardianIds = guardians.stream().map(Guardian::getId).toList();
        Map<Long, List<ResidentGuardian>> linksByGuardianId = residentGuardianRepository.findByGuardianIdIn(guardianIds)
                .stream()
                .collect(Collectors.groupingBy(ResidentGuardian::getGuardianId));

        Set<Long> linkedResidentIds = linksByGuardianId.values().stream()
                .flatMap(List::stream)
                .map(ResidentGuardian::getResidentId)
                .collect(Collectors.toSet());
        Map<Long, Resident> residentById = linkedResidentIds.isEmpty()
                ? Collections.emptyMap()
                : residentRepository.findAllById(linkedResidentIds).stream()
                        .filter(resident -> resident.getFacilityId().equals(facilityId))
                        .collect(Collectors.toMap(Resident::getId, Function.identity()));

        List<ResidentManagementSummaryGuardianResponse> rows = new ArrayList<>();
        for (Guardian guardian : guardians) {
            List<ResidentGuardian> links = linksByGuardianId.getOrDefault(guardian.getId(), List.of());
            ResidentGuardian selectedLink = links.stream()
                    .filter(link -> residentById.containsKey(link.getResidentId()))
                    .sorted(Comparator.comparing(ResidentGuardian::getResidentId))
                    .findFirst()
                    .orElse(null);
            if (selectedLink == null) {
                rows.add(ResidentManagementSummaryGuardianResponse.unmatchedFrom(guardian));
                continue;
            }

            Resident resident = residentById.get(selectedLink.getResidentId());
            rows.add(ResidentManagementSummaryGuardianResponse.builder()
                    .guardianId(guardian.getId())
                    .name(guardian.getName())
                    .birthDate(guardian.getBirthDate())
                    .phone(guardian.getPhone())
                    .residentId(resident.getId())
                    .residentName(resident.getName())
                    .residentRoom(resident.getRoom())
                    .relationship(selectedLink.getRelationship())
                    .consentStatus(selectedLink.getConsentStatus() == null ? null : selectedLink.getConsentStatus().name())
                    .build());
        }

        return rows.stream()
                .sorted(Comparator.comparing(ResidentManagementSummaryGuardianResponse::getGuardianId))
                .toList();
    }

    private ManagementCareDetailsSendHistoryResponse toCareDetailsSendHistory(NotifResidentSummaryProjection projection) {
        return ManagementCareDetailsSendHistoryResponse.builder()
                .notificationId(projection.getNotificationId())
                .uploadId(projection.getUploadId())
                .refinedRecordId(projection.getRefinedRecordId())
                .residentId(projection.getResidentId())
                .residentName(projection.getResidentName())
                .guardianName(projection.getGuardianName())
                .templateCode(projection.getTemplateCode())
                .targetDate(projection.getTargetDate())
                .status(projection.getStatus().name())
                .sentAt(projection.getSentAt())
                .createdAt(projection.getCreatedAt())
                .failReason(projection.getFailReason())
                .build();
    }

    private ResidentGuardianSummaryResponse toResidentGuardianSummary(
            ResidentGuardian link,
            Map<Long, Guardian> guardianById
    ) {
        Guardian guardian = guardianById.get(link.getGuardianId());
        if (guardian == null) {
            return null;
        }
        return ResidentGuardianSummaryResponse.from(guardian, link);
    }

    private GuardianResidentSummaryResponse toGuardianResidentSummary(
            ResidentGuardian link,
            Map<Long, Resident> residentById
    ) {
        Resident resident = residentById.get(link.getResidentId());
        if (resident == null) {
            return null;
        }
        return GuardianResidentSummaryResponse.from(resident, link);
    }

    private String normalizeKeyword(String keyword) {
        if (keyword == null) {
            return null;
        }
        String trimmed = keyword.trim();
        return trimmed.isEmpty() ? null : trimmed;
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

    private RefinedRecord resolveApprovedResidentRecordDetail(Long facilityId, Long residentId, Long detailId) {
        RefinedRecord detail = refinedRecordRepository.findByIdAndFacilityId(detailId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "Detail record not found."));
        if (!detail.getResident().getId().equals(residentId) || detail.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "Detail record not found.");
        }
        return detail;
    }

    private List<GuardianPortalProgramItemResponse> buildProgramItems(Long residentId, LocalDate targetDate) {
        Map<Long, ProgramParticipant> byProgramId = new LinkedHashMap<>();
        for (ProgramParticipant participant : programParticipantRepository
                .findAttendedWithProgramByResidentIdAndTargetDate(residentId, targetDate)) {
            byProgramId.putIfAbsent(participant.getProgram().getId(), participant);
        }

        return byProgramId.values().stream()
                .map(participant -> GuardianPortalProgramItemResponse.builder()
                        .programId(participant.getProgram().getId())
                        .targetDate(participant.getProgram().getTargetDate().toString())
                        .attended(Boolean.TRUE.equals(participant.getAttended()))
                        .programRawData(toJsonNode(participant.getProgram().getRawData()))
                        .participantRawData(toJsonNode(participant.getRawData()))
                        .build())
                .toList();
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

    private JsonNode toJsonNode(String value) {
        try {
            return objectMapper.readTree(value == null ? "{}" : value);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to parse JSON payload.");
        }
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
}
