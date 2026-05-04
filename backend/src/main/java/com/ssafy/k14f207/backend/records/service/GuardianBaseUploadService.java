package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.FacilityGuardian;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityGuardianRepository;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.domain.UploadKind;
import com.ssafy.k14f207.backend.records.dto.response.GuardianBaseUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ResidentRepository;
import com.ssafy.k14f207.backend.records.repository.UploadHistoryRepository;
import java.util.HashSet;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class GuardianBaseUploadService {

    private static final ZoneId SEOUL_ZONE = ZoneId.of("Asia/Seoul");

    private final FacilityRepository facilityRepository;
    private final UploadHistoryRepository uploadHistoryRepository;
    private final ResidentRepository residentRepository;
    private final GuardianRepository guardianRepository;
    private final FacilityGuardianRepository facilityGuardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final GuardianBaseWorkbookParser guardianBaseWorkbookParser;

    @Transactional
    public GuardianBaseUploadResponse uploadGuardianBase(
            UserPrincipal userPrincipal,
            MultipartFile file,
            boolean approveDuplicate
    ) {
        Facility facility = extractFacility(userPrincipal);
        validateFile(file);

        GuardianBaseWorkbookParser.GuardianBaseParseResult parseResult = guardianBaseWorkbookParser.parse(file);
        String targetPeriod = LocalDate.now(SEOUL_ZONE).toString();
        boolean duplicateDetected = uploadHistoryRepository.existsByFacilityIdAndKindAndTargetPeriod(
                facility.getId(),
                UploadKind.GUARDIAN_BASE,
                targetPeriod
        );

        if (duplicateDetected && !approveDuplicate) {
            return GuardianBaseUploadResponse.builder()
                    .uploadId(null)
                    .targetPeriod(targetPeriod)
                    .duplicateDetected(true)
                    .approvedDuplicate(false)
                    .processed(false)
                    .totalRows(parseResult.rows().size())
                    .totalGuardianSlots(parseResult.totalGuardianSlots())
                    .createdGuardianCount(0)
                    .existingGuardianCount(0)
                    .linkedFacilityGuardianCount(0)
                    .linkedResidentGuardianCount(0)
                    .unmatchedResidentCount(0)
                    .skippedGuardianSlotCount(parseResult.skippedGuardianSlotCount())
                    .build();
        }

        UploadHistory uploadHistory = uploadHistoryRepository.save(UploadHistory.startUpload(
                facility.getId(),
                UploadKind.GUARDIAN_BASE,
                file.getOriginalFilename(),
                targetPeriod
        ));

        Set<Long> createdGuardianIds = new HashSet<>();
        Set<Long> existingGuardianIds = new HashSet<>();
        int linkedFacilityGuardianCount = 0;
        int linkedResidentGuardianCount = 0;
        int unmatchedResidentCount = 0;

        try {
            for (GuardianBaseWorkbookParser.GuardianBaseParsedRow row : parseResult.rows()) {
                Optional<Resident> residentOptional = residentRepository.findByFacilityIdAndNameAndBirthDate(
                        facility.getId(),
                        row.residentName(),
                        row.residentBirthDate()
                );

                for (GuardianBaseWorkbookParser.GuardianSlot slot : row.slots()) {
                    Optional<Guardian> existingGuardian = guardianRepository.findByFacilityIdAndPhone(facility.getId(), slot.phone());
                    Guardian guardian;
                    if (existingGuardian.isPresent()) {
                        guardian = existingGuardian.get();
                        if (!createdGuardianIds.contains(guardian.getId())) {
                            existingGuardianIds.add(guardian.getId());
                        }
                    } else {
                        guardian = guardianRepository.save(Guardian.createForBaseUpload(
                                slot.guardianName(),
                                null,
                                slot.phone()
                        ));
                        createdGuardianIds.add(guardian.getId());
                    }

                    boolean facilityLinkExists = facilityGuardianRepository.existsByFacility_IdAndGuardian_Id(
                            facility.getId(),
                            guardian.getId()
                    );
                    if (!facilityLinkExists) {
                        facilityGuardianRepository.save(FacilityGuardian.link(facility, guardian));
                        linkedFacilityGuardianCount++;
                    }

                    if (residentOptional.isEmpty()) {
                        unmatchedResidentCount++;
                        continue;
                    }

                    Resident resident = residentOptional.get();
                    boolean residentGuardianExists = residentGuardianRepository.existsByResidentIdAndGuardianId(
                            resident.getId(),
                            guardian.getId()
                    );
                    if (!residentGuardianExists) {
                        residentGuardianRepository.save(ResidentGuardian.createPending(
                                resident.getId(),
                                guardian.getId(),
                                slot.relationship()
                        ));
                        linkedResidentGuardianCount++;
                    }
                }
            }

            uploadHistory.markDone(parseResult.rows().size());
            uploadHistoryRepository.save(uploadHistory);
        } catch (BusinessException e) {
            uploadHistory.markFailed(e.getMessage());
            uploadHistoryRepository.save(uploadHistory);
            throw e;
        } catch (Exception e) {
            uploadHistory.markFailed("보호자 기본정보 업로드 처리에 실패했습니다.");
            uploadHistoryRepository.save(uploadHistory);
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "보호자 기본정보 업로드 처리에 실패했습니다.");
        }

        return GuardianBaseUploadResponse.builder()
                .uploadId(uploadHistory.getId())
                .targetPeriod(targetPeriod)
                .duplicateDetected(duplicateDetected)
                .approvedDuplicate(approveDuplicate)
                .processed(true)
                .totalRows(parseResult.rows().size())
                .totalGuardianSlots(parseResult.totalGuardianSlots())
                .createdGuardianCount(createdGuardianIds.size())
                .existingGuardianCount(existingGuardianIds.size())
                .linkedFacilityGuardianCount(linkedFacilityGuardianCount)
                .linkedResidentGuardianCount(linkedResidentGuardianCount)
                .unmatchedResidentCount(unmatchedResidentCount)
                .skippedGuardianSlotCount(parseResult.skippedGuardianSlotCount())
                .build();
    }

    private Facility extractFacility(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "시설 계정 정보를 확인할 수 없습니다.");
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."));
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 파일이 비어 있습니다.");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "파일명을 확인할 수 없습니다.");
        }

        String lowerCaseName = originalFilename.toLowerCase();
        if (!lowerCaseName.endsWith(".xls") && !lowerCaseName.endsWith(".xlsx")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "엑셀 파일만 업로드할 수 있습니다.");
        }
    }
}
