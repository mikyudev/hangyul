package com.ssafy.k14f207.backend.management.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianListResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianResidentSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentGuardianSummaryResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentListResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentSummaryResponse;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ManagementQueryService {

    private final FacilityRepository facilityRepository;
    private final ResidentRepository residentRepository;
    private final GuardianRepository guardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;

    @Transactional(readOnly = true)
    public ResidentListResponse listResidents(UserPrincipal userPrincipal, String keyword) {
        Long facilityId = resolveFacilityId(userPrincipal);
        String normalizedKeyword = normalizeKeyword(keyword);

        List<Resident> residents = residentRepository.searchByFacilityId(facilityId, normalizedKeyword);
        List<Long> residentIds = residents.stream().map(Resident::getId).toList();

        Map<Long, Integer> guardianCountByResidentId = countGuardiansByResidentIds(residentIds);

        List<ResidentSummaryResponse> items = residents.stream()
                .map(resident -> ResidentSummaryResponse.from(
                        resident,
                        guardianCountByResidentId.getOrDefault(resident.getId(), 0)
                ))
                .toList();

        return ResidentListResponse.from(items);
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
    public GuardianListResponse listGuardians(UserPrincipal userPrincipal, String keyword) {
        Long facilityId = resolveFacilityId(userPrincipal);
        String normalizedKeyword = normalizeKeyword(keyword);

        List<Guardian> guardians = guardianRepository.searchByFacilityId(facilityId, normalizedKeyword);
        List<Long> guardianIds = guardians.stream().map(Guardian::getId).toList();
        Map<Long, Integer> residentCountByGuardianId = countResidentsByGuardianIds(guardianIds, facilityId);

        List<GuardianSummaryResponse> items = guardians.stream()
                .map(guardian -> GuardianSummaryResponse.from(
                        guardian,
                        residentCountByGuardianId.getOrDefault(guardian.getId(), 0)
                ))
                .toList();

        return GuardianListResponse.from(items);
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

    private Long resolveFacilityId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "?쒖꽕 怨꾩젙???꾨떃?덈떎."))
                .getId();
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
}
