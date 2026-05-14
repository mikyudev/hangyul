package com.ssafy.k14f207.backend.management.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.dto.request.FacilityUpsertRequest;
import com.ssafy.k14f207.backend.management.dto.request.GuardianCreateRequest;
import com.ssafy.k14f207.backend.management.dto.request.GuardianUpdateRequest;
import com.ssafy.k14f207.backend.management.dto.request.ResidentUpsertRequest;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.dto.response.FacilityDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.GuardianDetailResponse;
import com.ssafy.k14f207.backend.management.dto.response.ResidentDetailResponse;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityGuardianRepository;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.PersonalPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramParticipantRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import java.util.List;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ManagementCommandService {

    private static final Pattern GUARDIAN_PHONE_PATTERN = Pattern.compile("^0\\d{9,10}$");

    private final FacilityRepository facilityRepository;
    private final ResidentRepository residentRepository;
    private final GuardianRepository guardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final FacilityGuardianRepository facilityGuardianRepository;
    private final RawRecordRepository rawRecordRepository;
    private final Repository refinedRecordRepository;
    private final AppNotificationRepository appNotificationRepository;
    private final PersonalPhotoRepository personalPhotoRepository;
    private final ProgramParticipantRepository programParticipantRepository;
    private final ManagementQueryService managementQueryService;

    @Transactional
    public FacilityDetailResponse createFacility(UserPrincipal userPrincipal, FacilityUpsertRequest request) {
        Long userId = extractUserId(userPrincipal);
        if (facilityRepository.findByUserId(userId).isPresent()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "Facility profile already exists.");
        }
        validateContractPeriod(request.getContractStartedAt(), request.getContractEndedAt());

        Facility facility = facilityRepository.save(Facility.create(
                userId,
                request.getName().trim(),
                normalizeBlankToNull(request.getContactPhone()),
                normalizeBlankToNull(request.getContactEmail()),
                request.getContractStartedAt(),
                request.getContractEndedAt(),
                request.getSendTime()
        ));
        return FacilityDetailResponse.from(facility);
    }

    @Transactional
    public FacilityDetailResponse updateFacility(UserPrincipal userPrincipal, FacilityUpsertRequest request) {
        validateContractPeriod(request.getContractStartedAt(), request.getContractEndedAt());

        Facility facility = resolveFacility(userPrincipal);
        facility.updateProfile(
                request.getName().trim(),
                normalizeBlankToNull(request.getContactPhone()),
                normalizeBlankToNull(request.getContactEmail()),
                request.getContractStartedAt(),
                request.getContractEndedAt(),
                request.getSendTime()
        );
        return FacilityDetailResponse.from(facility);
    }

    @Transactional
    public ResidentDetailResponse createResident(UserPrincipal userPrincipal, ResidentUpsertRequest request) {
        Long facilityId = resolveFacilityId(userPrincipal);
        ensureResidentUnique(facilityId, request.getName(), request.getBirthDate(), null);

        Resident resident = residentRepository.save(Resident.createForBaseUpload(
                facilityId,
                request.getName().trim(),
                request.getBirthDate(),
                normalizeBlankToNull(request.getRoom()),
                request.getAdmittedAt(),
                request.getDischargedAt()
        ));
        return managementQueryService.getResidentDetail(userPrincipal, resident.getId());
    }

    @Transactional
    public ResidentDetailResponse updateResident(
            UserPrincipal userPrincipal,
            Long residentId,
            ResidentUpsertRequest request
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        Resident resident = residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESIDENT_NOT_FOUND));

        ensureResidentUnique(facilityId, request.getName(), request.getBirthDate(), residentId);
        resident.overwriteFromBaseUpload(
                request.getName().trim(),
                request.getBirthDate(),
                normalizeBlankToNull(request.getRoom()),
                request.getAdmittedAt(),
                request.getDischargedAt()
        );
        return managementQueryService.getResidentDetail(userPrincipal, residentId);
    }

    @Transactional
    public void deleteResident(UserPrincipal userPrincipal, Long residentId) {
        Long facilityId = resolveFacilityId(userPrincipal);
        residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESIDENT_NOT_FOUND));
        deleteResidentsWithDependencies(List.of(residentId));
    }

    @Transactional
    public GuardianDetailResponse createGuardian(UserPrincipal userPrincipal, GuardianCreateRequest request) {
        Facility facility = resolveFacility(userPrincipal);
        String normalizedPhone = normalizeGuardianPhone(request.getPhone());
        guardianRepository.findByFacilityIdAndNormalizedPhone(facility.getId(), normalizedPhone)
                .ifPresent(existing -> {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 등록된 보호자입니다.");
                });

        Guardian guardian = guardianRepository.save(Guardian.createForBaseUpload(
                request.getName().trim(),
                request.getBirthDate(),
                normalizedPhone
        ));
        facilityGuardianRepository.save(FacilityGuardian.link(facility, guardian));

        if (request.getResidentId() != null) {
            Resident resident = residentRepository.findByIdAndFacilityId(request.getResidentId(), facility.getId())
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESIDENT_NOT_FOUND));
            boolean linked = residentGuardianRepository.existsByResidentIdAndGuardianId(resident.getId(), guardian.getId());
            if (!linked) {
                residentGuardianRepository.save(ResidentGuardian.createPending(
                        resident.getId(),
                        guardian.getId(),
                        normalizeBlankToNull(request.getRelationship())
                ));
            }
        }
        return managementQueryService.getGuardianDetail(userPrincipal, guardian.getId());
    }

    @Transactional
    public GuardianDetailResponse updateGuardian(
            UserPrincipal userPrincipal,
            Long guardianId,
            GuardianUpdateRequest request
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        Guardian guardian = guardianRepository.findByIdAndFacilityId(guardianId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.GUARDIAN_NOT_FOUND));

        String normalizedPhone = normalizeGuardianPhone(request.getPhone());
        guardianRepository.findByFacilityIdAndNormalizedPhone(facilityId, normalizedPhone)
                .ifPresent(existing -> {
                    if (!existing.getId().equals(guardianId)) {
                        throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 등록된 보호자입니다.");
                    }
                });

        guardian.updateProfile(
                request.getName().trim(),
                request.getBirthDate(),
                normalizedPhone
        );
        return managementQueryService.getGuardianDetail(userPrincipal, guardianId);
    }

    @Transactional
    public ResidentDetailResponse updateGuardianConsent(
            UserPrincipal userPrincipal,
            Long residentId,
            Long guardianId,
            ConsentStatus consentStatus
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        if (consentStatus == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수신 상태는 필수입니다.");
        }
        if (consentStatus != ConsentStatus.CONSENTED && consentStatus != ConsentStatus.REVOKED) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "수신 상태는 CONSENTED 또는 REVOKED만 설정할 수 있습니다."
            );
        }

        residentRepository.findByIdAndFacilityId(residentId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESIDENT_NOT_FOUND));

        guardianRepository.findByIdAndFacilityId(guardianId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.GUARDIAN_NOT_FOUND));

        ResidentGuardian residentGuardian = residentGuardianRepository.findByResidentIdAndGuardianId(residentId, guardianId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.INVALID_REQUEST,
                        "해당 어르신과 보호자의 연결 정보를 찾을 수 없습니다."
                ));

        residentGuardian.updateConsent(
                consentStatus,
                consentStatus == ConsentStatus.CONSENTED ? java.time.OffsetDateTime.now() : null
        );

        return managementQueryService.getResidentDetail(userPrincipal, residentId);
    }

    @Transactional
    public void deleteGuardian(UserPrincipal userPrincipal, Long guardianId) {
        Long facilityId = resolveFacilityId(userPrincipal);
        guardianRepository.findByIdAndFacilityId(guardianId, facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.GUARDIAN_NOT_FOUND));

        List<Long> facilityResidentIds = residentRepository.findByFacilityIdOrderByAdmittedAtDescIdDesc(facilityId).stream()
                .map(Resident::getId)
                .toList();
        if (!facilityResidentIds.isEmpty()) {
            residentGuardianRepository.deleteByResidentIdInAndGuardianIdIn(facilityResidentIds, List.of(guardianId));
        }

        facilityGuardianRepository.deleteByFacility_IdAndGuardian_Id(facilityId, guardianId);
        if (facilityGuardianRepository.countByGuardian_Id(guardianId) == 0) {
            appNotificationRepository.deleteByGuardian_Id(guardianId);
            residentGuardianRepository.deleteByGuardianId(guardianId);
            guardianRepository.deleteById(guardianId);
        }
    }

    private void ensureResidentUnique(Long facilityId, String name, java.time.LocalDate birthDate, Long currentResidentId) {
        residentRepository.findByFacilityIdAndNameAndBirthDate(facilityId, name.trim(), birthDate)
                .ifPresent(existing -> {
                    if (currentResidentId == null || !existing.getId().equals(currentResidentId)) {
                        throw new BusinessException(ErrorCode.INVALID_REQUEST, "이미 등록된 어르신입니다.");
                    }
                });
    }

    private void deleteResidentsWithDependencies(List<Long> residentIds) {
        if (residentIds.isEmpty()) {
            return;
        }

        List<RefinedRecord> refinedRecords = refinedRecordRepository.findByResidentIdIn(residentIds);
        List<Long> refinedIds = refinedRecords.stream().map(RefinedRecord::getId).toList();
        if (!refinedIds.isEmpty()) {
            appNotificationRepository.deleteByRefinedRecord_IdIn(refinedIds);
        }

        programParticipantRepository.deleteByResidentIds(residentIds);
        personalPhotoRepository.deleteByResidentIds(residentIds);
        refinedRecordRepository.deleteByResidentIdIn(residentIds);
        rawRecordRepository.deleteByResident_IdIn(residentIds);
        residentGuardianRepository.deleteByResidentIdIn(residentIds);
        residentRepository.deleteAllByIdInBatch(residentIds);
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeGuardianPhoneLegacy(String phone) {
        return normalizeGuardianPhone(phone);
        /*
        String normalized = PhoneNumbers.normalizeKorean(phone);
        if (normalized == null || !GUARDIAN_PHONE_PATTERN.matcher(normalized).matches()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "?꾪솕踰덊샇 ?뺤떇???щ컮瑜댁? ?딆뒿?덈떎.");
        }
        return normalized;
        */
    }

    private String normalizeGuardianPhone(String phone) {
        String normalized = PhoneNumbers.normalizeKorean(phone);
        if (normalized == null || !GUARDIAN_PHONE_PATTERN.matcher(normalized).matches()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "Invalid guardian phone format.");
        }
        return normalized;
    }

    private Long resolveFacilityId(UserPrincipal userPrincipal) {
        return resolveFacility(userPrincipal).getId();
    }

    private Long extractUserId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return userPrincipal.getId();
    }

    private void validateContractPeriod(java.time.OffsetDateTime startedAt, java.time.OffsetDateTime endedAt) {
        if (startedAt == null) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "contractStartedAt is required.");
        }
        if (endedAt != null && endedAt.isBefore(startedAt)) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "contractEndedAt must be greater than or equal to contractStartedAt."
            );
        }
    }

    private Facility resolveFacility(UserPrincipal userPrincipal) {
        Long userId = extractUserId(userPrincipal);
        return facilityRepository.findByUserId(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정만 요청할 수 있습니다."));
    }
}


