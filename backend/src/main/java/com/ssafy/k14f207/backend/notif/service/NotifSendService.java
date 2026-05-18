package com.ssafy.k14f207.backend.notif.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.notif.config.SolapiProperties;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiKakaoOptions;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessage;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessageResult;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiSendManyResponse;
import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.AuditActorType;
import com.ssafy.k14f207.backend.records.domain.AuditLog;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.AuditLogRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 발송 준비/결과 반영 트랜잭션을 담당. 솔라피 호출은 {@link NotifSendOrchestrator}에서 트랜잭션 외부로 분리한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotifSendService {

    private final Repository refinedRecordRepository;
    private final FacilityRepository facilityRepository;
    private final GuardianRepository guardianRepository;
    private final ResidentGuardianRepository residentGuardianRepository;
    private final AppNotificationRepository appNotificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final RawRecordRepository rawRecordRepository;
    private final NotifTemplateVariableBuilder templateVariableBuilder;
    private final SolapiProperties solapiProperties;

    @Transactional
    public DispatchPreparation prepareDispatch(Long facilityId, List<Long> refinedRecordIds) {
        List<Long> uniqueIds = refinedRecordIds.stream().distinct().toList();
        List<RefinedRecord> records = refinedRecordRepository.findByIdInAndFacilityId(uniqueIds, facilityId);

        Map<Long, RefinedRecord> recordsById = new LinkedHashMap<>();
        for (RefinedRecord record : records) {
            recordsById.put(record.getId(), record);
        }

        List<Long> missing = uniqueIds.stream().filter(id -> !recordsById.containsKey(id)).toList();
        if (!missing.isEmpty()) {
            throw new BusinessException(ErrorCode.DRAFT_NOT_FOUND, "기록을 찾을 수 없습니다. missingIds=" + missing);
        }

        for (RefinedRecord record : recordsById.values()) {
            if (record.getApprovalStatus() != ApprovalStatus.APPROVED) {
                throw new BusinessException(
                        ErrorCode.REFINED_RECORD_NOT_APPROVED,
                        "승인된 기록만 발송할 수 있습니다. id=" + record.getId()
                );
            }
        }

        Map<Long, UploadHistory> uploadHistoryByRawRecordId = resolveUploadHistoryByRawRecordId(recordsById.values());

        Facility facility = facilityRepository.findById(facilityId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설을 찾을 수 없습니다."));

        List<DispatchPlan> plans = new ArrayList<>();
        Map<Long, Integer> dispatchedPerRecord = new LinkedHashMap<>();
        Map<Long, Integer> skippedPerRecord = new LinkedHashMap<>();
        Map<Long, List<ResidentGuardian>> consentedMappingsByResidentId = loadConsentedMappingsByResidentId(recordsById.values());
        Map<Long, Guardian> guardiansById = loadGuardiansById(consentedMappingsByResidentId);
        Map<Long, String> normalizedPhoneByGuardianId = new LinkedHashMap<>();
        String detailLinkHost = resolveValidatedDetailLinkHost();

        for (Long id : uniqueIds) {
            RefinedRecord record = recordsById.get(id);
            dispatchedPerRecord.put(id, 0);
            skippedPerRecord.put(id, 0);

            List<ResidentGuardian> mappings = consentedMappingsByResidentId.getOrDefault(
                    record.getResident().getId(),
                    List.of()
            );

            if (mappings.isEmpty()) {
                skippedPerRecord.put(id, 1);
                continue;
            }

            for (ResidentGuardian mapping : mappings) {
                Long guardianId = mapping.getGuardianId();
                Guardian guardian = guardiansById.get(guardianId);
                if (guardian == null) {
                    log.warn("Guardian id={} missing despite mapping for resident={}", guardianId, record.getResident().getId());
                    continue;
                }

                UploadHistory uploadHistory = uploadHistoryByRawRecordId.get(record.getRawRecordId());
                if (uploadHistory == null) {
                    throw new BusinessException(
                            ErrorCode.INVALID_REQUEST,
                            "원본 업로드 이력을 찾을 수 없습니다. rawRecordId=" + record.getRawRecordId()
                    );
                }

                AppNotification notification = AppNotification.createQueued(
                        facility,
                        guardian,
                        record,
                        uploadHistory,
                        solapiProperties.getTemplateCode(),
                        record.getRecordDate(),
                        templateVariableBuilder.buildPreviewMessage(record, record.getResident(), guardian, facility)
                );
                AppNotification saved = appNotificationRepository.save(notification);

                String detailLink = buildGuardianDetailLink(detailLinkHost, record);
                Map<String, String> variables = templateVariableBuilder.buildWithDetailLink(
                        record,
                        record.getResident(),
                        guardian,
                        facility,
                        detailLink
                );

                SolapiMessage message = SolapiMessage.builder()
                        .to(resolveNormalizedPhone(normalizedPhoneByGuardianId, guardian))
                        .from(solapiProperties.getSenderPhone())
                        .kakaoOptions(SolapiKakaoOptions.builder()
                                .pfId(solapiProperties.getPfId())
                                .templateId(solapiProperties.getTemplateId())
                                .variables(variables)
                                .disableSms(true)
                                .build())
                        .build();

                plans.add(new DispatchPlan(saved.getId(), record.getId(), message));
                dispatchedPerRecord.merge(id, 1, Integer::sum);
            }
        }

        return new DispatchPreparation(plans, uniqueIds, recordsById, facility.getId(), dispatchedPerRecord, skippedPerRecord);
    }

    private Map<Long, List<ResidentGuardian>> loadConsentedMappingsByResidentId(Collection<RefinedRecord> records) {
        List<Long> residentIds = records.stream()
                .map(record -> record.getResident().getId())
                .distinct()
                .toList();
        if (residentIds.isEmpty()) {
            return Map.of();
        }
        List<ResidentGuardian> mappings = residentGuardianRepository
                .findByResidentIdInAndConsentStatus(residentIds, ConsentStatus.CONSENTED);
        return mappings.stream().collect(Collectors.groupingBy(ResidentGuardian::getResidentId));
    }

    private Map<Long, Guardian> loadGuardiansById(Map<Long, List<ResidentGuardian>> mappingsByResidentId) {
        Set<Long> guardianIds = new HashSet<>();
        for (List<ResidentGuardian> mappings : mappingsByResidentId.values()) {
            for (ResidentGuardian mapping : mappings) {
                guardianIds.add(mapping.getGuardianId());
            }
        }
        return loadGuardiansById(guardianIds);
    }

    private Map<Long, Guardian> loadGuardiansById(Collection<Long> guardianIds) {
        if (guardianIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Guardian> guardiansById = new LinkedHashMap<>();
        for (Guardian guardian : guardianRepository.findAllById(guardianIds)) {
            guardiansById.put(guardian.getId(), guardian);
        }
        return guardiansById;
    }

    @Transactional
    public NotifSendResponse persistAndAudit(
            DispatchPreparation preparation,
            java.util.Set<String> failedTos,
            java.util.Map<String, String> failureReasonByTo,
            java.util.Map<String, String> messageIdByTo,
            String solapiGroupId,
            UserPrincipal userPrincipal
    ) {
        OffsetDateTime now = KoreaTime.now();
        Map<Long, Integer> failedPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, Integer> dispatchedPerRecord = new LinkedHashMap<>(preparation.dispatchedPerRecord());
        Map<Long, Integer> scheduledPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, AppNotification> notificationsById = loadNotificationsByPlans(preparation.plans());

        for (DispatchPlan plan : preparation.plans()) {
            AppNotification notification = requireNotification(
                    notificationsById,
                    plan.notificationId()
            );

            String to = plan.message().getTo();
            if (failedTos.contains(to)) {
                String reason = failureReasonByTo.getOrDefault(to, "발송 실패");
                notification.markFailed(reason);
                failedPerRecord.merge(plan.refinedRecordId(), 1, Integer::sum);
                dispatchedPerRecord.merge(plan.refinedRecordId(), -1, Integer::sum);
            } else {
                notification.markSent(now, solapiGroupId, messageIdByTo.get(to));
            }
        }

        return finalizeAndAudit(preparation, dispatchedPerRecord, scheduledPerRecord, failedPerRecord, null, userPrincipal);
    }

    private Map<Long, AppNotification> loadNotificationsByPlans(List<DispatchPlan> plans) {
        List<Long> notificationIds = plans.stream()
                .map(DispatchPlan::notificationId)
                .distinct()
                .toList();
        return loadNotificationsById(notificationIds);
    }

    private Map<Long, AppNotification> loadNotificationsById(Collection<Long> notificationIds) {
        if (notificationIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, AppNotification> notificationsById = new LinkedHashMap<>();
        for (AppNotification notification : appNotificationRepository.findAllById(notificationIds)) {
            notificationsById.put(notification.getId(), notification);
        }
        return notificationsById;
    }

    private AppNotification requireNotification(Map<Long, AppNotification> notificationsById, Long notificationId) {
        AppNotification notification = notificationsById.get(notificationId);
        if (notification == null) {
            throw new IllegalStateException("AppNotification not found id=" + notificationId);
        }
        return notification;
    }

    @Transactional
    public NotifSendResponse persistScheduledAndAudit(
            DispatchPreparation preparation,
            java.util.Set<String> failedTos,
            java.util.Map<String, String> failureReasonByTo,
            java.util.Map<String, String> messageIdByTo,
            String solapiGroupId,
            OffsetDateTime scheduledAt,
            UserPrincipal userPrincipal
    ) {
        Map<Long, Integer> dispatchedPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, Integer> scheduledPerRecord = new LinkedHashMap<>(preparation.dispatchedPerRecord());
        Map<Long, Integer> failedPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, AppNotification> notificationsById = loadNotificationsByPlans(preparation.plans());

        for (DispatchPlan plan : preparation.plans()) {
            AppNotification notification = requireNotification(
                    notificationsById,
                    plan.notificationId()
            );

            String to = plan.message().getTo();
            if (failedTos.contains(to)) {
                String reason = failureReasonByTo.getOrDefault(to, "발송 실패");
                notification.markFailed(reason);
                failedPerRecord.merge(plan.refinedRecordId(), 1, Integer::sum);
                scheduledPerRecord.merge(plan.refinedRecordId(), -1, Integer::sum);
            } else {
                notification.markScheduled(scheduledAt, solapiGroupId, messageIdByTo.get(to));
            }
        }

        return finalizeAndAudit(preparation, dispatchedPerRecord, scheduledPerRecord, failedPerRecord, scheduledAt, userPrincipal);
    }

    @Transactional
    public NotifSendResponse markAllFailedAndAudit(
            DispatchPreparation preparation,
            String reason,
            UserPrincipal userPrincipal
    ) {
        Map<Long, Integer> failedPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, Integer> dispatchedPerRecord = new LinkedHashMap<>(preparation.dispatchedPerRecord());
        Map<Long, Integer> scheduledPerRecord = initializedCounter(preparation.recordIds());
        Map<Long, AppNotification> notificationsById = loadNotificationsByPlans(preparation.plans());

        for (DispatchPlan plan : preparation.plans()) {
            AppNotification notification = requireNotification(
                    notificationsById,
                    plan.notificationId()
            );
            notification.markFailed(reason);
            failedPerRecord.merge(plan.refinedRecordId(), 1, Integer::sum);
            dispatchedPerRecord.merge(plan.refinedRecordId(), -1, Integer::sum);
        }

        return finalizeAndAudit(preparation, dispatchedPerRecord, scheduledPerRecord, failedPerRecord, null, userPrincipal);
    }

    private NotifSendResponse finalizeAndAudit(
            DispatchPreparation preparation,
            Map<Long, Integer> dispatchedPerRecord,
            Map<Long, Integer> scheduledPerRecord,
            Map<Long, Integer> failedPerRecord,
            OffsetDateTime scheduledAt,
            UserPrincipal userPrincipal
    ) {
        int totalDispatched = dispatchedPerRecord.values().stream().mapToInt(Integer::intValue).sum();
        int totalScheduled = scheduledPerRecord.values().stream().mapToInt(Integer::intValue).sum();
        int totalSkipped = preparation.skippedPerRecord().values().stream().mapToInt(Integer::intValue).sum();
        int totalFailed = failedPerRecord.values().stream().mapToInt(Integer::intValue).sum();

        List<NotifSendResponse.RecordResult> perRecord = new ArrayList<>();
        for (Long id : preparation.recordIds()) {
            RefinedRecord record = preparation.recordsById().get(id);
            perRecord.add(NotifSendResponse.RecordResult.builder()
                    .refinedRecordId(id)
                    .residentId(record.getResident().getId())
                    .dispatched(Math.max(0, dispatchedPerRecord.getOrDefault(id, 0)))
                    .scheduled(Math.max(0, scheduledPerRecord.getOrDefault(id, 0)))
                    .skipped(preparation.skippedPerRecord().getOrDefault(id, 0))
                    .failed(failedPerRecord.getOrDefault(id, 0))
                    .build());
        }

        Facility facilityRef = facilityRepository.findById(preparation.facilityId()).orElse(null);
        String scheduledAtJson = scheduledAt == null ? "null" : "\"" + KoreaTime.format(scheduledAt) + "\"";
        String afterValueJson = String.format(
                "{\"dispatched\":%d,\"scheduled\":%d,\"skipped\":%d,\"failed\":%d,\"scheduledAt\":%s,\"refinedRecordIds\":%s}",
                totalDispatched,
                totalScheduled,
                totalSkipped,
                totalFailed,
                scheduledAtJson,
                preparation.recordIds().toString()
        );
        auditLogRepository.save(AuditLog.forFacilityAction(
                facilityRef,
                AuditActorType.FACILITY,
                userPrincipal.getId(),
                "NOTIF_SEND",
                "REFINED_RECORD",
                preparation.recordIds().isEmpty() ? null : preparation.recordIds().get(0),
                afterValueJson
        ));

        return NotifSendResponse.builder()
                .dispatched(totalDispatched)
                .scheduled(totalScheduled)
                .skipped(totalSkipped)
                .failed(totalFailed)
                .scheduledAt(KoreaTime.format(scheduledAt))
                .perRecord(perRecord)
                .build();
    }

    public Long resolveFacilityId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."))
                .getId();
    }

    private Map<Long, Integer> initializedCounter(List<Long> ids) {
        Map<Long, Integer> map = new LinkedHashMap<>();
        for (Long id : ids) {
            map.put(id, 0);
        }
        return map;
    }

    private String normalizePhone(String phone) {
        return PhoneNumbers.normalizeKorean(phone);
    }

    private String resolveNormalizedPhone(Map<Long, String> normalizedPhoneByGuardianId, Guardian guardian) {
        return normalizedPhoneByGuardianId.computeIfAbsent(
                guardian.getId(),
                ignored -> normalizePhone(guardian.getPhone())
        );
    }

    private String buildGuardianDetailLink(RefinedRecord record) {
        return buildGuardianDetailLink(resolveValidatedDetailLinkHost(), record);
    }

    private String buildGuardianDetailLink(String detailLinkHost, RefinedRecord record) {
        return detailLinkHost
                + "/guardian/detail?residentId="
                + record.getResident().getId()
                + "&detailId="
                + record.getId()
                + "&facilityId="
                + record.getResident().getFacilityId();
    }

    private String resolveValidatedDetailLinkHost() {
        String detailLinkHost = normalizeDetailLinkHost(solapiProperties.getDetailLinkHost());
        if (detailLinkHost.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "SOLAPI_DETAIL_LINK_HOST is required.");
        }
        return detailLinkHost;
    }

    private String normalizeDetailLinkHost(String host) {
        if (host == null) {
            return "";
        }
        String normalized = host.trim().replaceFirst("^https?://", "");
        while (normalized.endsWith("/")) {
            normalized = normalized.substring(0, normalized.length() - 1);
        }
        return normalized;
    }

    private Map<Long, UploadHistory> resolveUploadHistoryByRawRecordId(java.util.Collection<RefinedRecord> records) {
        Set<Long> rawRecordIds = new HashSet<>();
        for (RefinedRecord record : records) {
            if (record.getRawRecordId() != null) {
                rawRecordIds.add(record.getRawRecordId());
            }
        }

        if (rawRecordIds.isEmpty()) {
            return Map.of();
        }

        List<RawRecord> rawRecords = rawRecordRepository.findWithUploadHistoryByIdIn(rawRecordIds);
        Map<Long, UploadHistory> uploadHistoryByRawRecordId = new LinkedHashMap<>();
        for (RawRecord rawRecord : rawRecords) {
            uploadHistoryByRawRecordId.put(rawRecord.getId(), rawRecord.getUploadHistory());
        }

        if (uploadHistoryByRawRecordId.size() != rawRecordIds.size()) {
            Set<Long> missing = new HashSet<>(rawRecordIds);
            missing.removeAll(uploadHistoryByRawRecordId.keySet());
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "원본 기록을 찾을 수 없습니다. missingRawRecordIds=" + missing
            );
        }
        return uploadHistoryByRawRecordId;
    }

    public record DispatchPlan(Long notificationId, Long refinedRecordId, SolapiMessage message) {}

    public record DispatchPreparation(
            List<DispatchPlan> plans,
            List<Long> recordIds,
            Map<Long, RefinedRecord> recordsById,
            Long facilityId,
            Map<Long, Integer> dispatchedPerRecord,
            Map<Long, Integer> skippedPerRecord
    ) {}
}
