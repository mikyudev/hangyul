package com.ssafy.k14f207.backend.notif.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.notif.dto.request.NotifDeliveryMode;
import com.ssafy.k14f207.backend.notif.dto.request.NotifSendRequest;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessage;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessageResult;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiSendManyResponse;
import com.ssafy.k14f207.backend.notif.service.NotifSendService.DispatchPreparation;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotifSendOrchestrator {

    private final NotifSendService notifSendService;
    private final SolapiClient solapiClient;

    public NotifSendResponse send(UserPrincipal userPrincipal, NotifSendRequest request) {
        boolean scheduled = request.getDeliveryMode() == NotifDeliveryMode.SCHEDULED;
        OffsetDateTime scheduledAt = scheduled ? resolveScheduledAt(request.getSendTime()) : null;

        Long facilityId = notifSendService.resolveFacilityId(userPrincipal);
        DispatchPreparation preparation = notifSendService.prepareDispatch(facilityId, request.getRefinedRecordIds());

        if (preparation.plans().isEmpty()) {
            return scheduled
                    ? notifSendService.persistScheduledAndAudit(
                            preparation,
                            Set.of(),
                            Map.of(),
                            Map.of(),
                            null,
                            scheduledAt,
                            userPrincipal
                    )
                    : notifSendService.persistAndAudit(preparation, Set.of(), Map.of(), Map.of(), null, userPrincipal);
        }

        List<SolapiMessage> messages = preparation.plans().stream()
                .map(NotifSendService.DispatchPlan::message)
                .toList();

        SolapiSendManyResponse response;
        try {
            response = scheduled ? solapiClient.sendMany(messages, scheduledAt) : solapiClient.sendMany(messages);
        } catch (BusinessException e) {
            log.warn("Solapi call failed entirely: {}", e.getMessage());
            return notifSendService.markAllFailedAndAudit(preparation, e.getMessage(), userPrincipal);
        }

        FailureSummary failureSummary = resolveFailures(response);
        Map<String, String> messageIdByTo = resolveMessageIds(response);
        String groupId = response.getGroupInfo() == null ? null : response.getGroupInfo().getGroupId();

        return scheduled
                ? notifSendService.persistScheduledAndAudit(
                        preparation,
                        failureSummary.failedTos(),
                        failureSummary.reasonByTo(),
                        messageIdByTo,
                        groupId,
                        scheduledAt,
                        userPrincipal
                )
                : notifSendService.persistAndAudit(
                        preparation,
                        failureSummary.failedTos(),
                        failureSummary.reasonByTo(),
                        messageIdByTo,
                        groupId,
                        userPrincipal
                );
    }

    private OffsetDateTime resolveScheduledAt(String sendTime) {
        if (sendTime == null || sendTime.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "예약 발송 시간은 필수입니다.");
        }
        try {
            return KoreaTime.nextOccurrence(LocalTime.parse(sendTime));
        } catch (DateTimeParseException e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "예약 발송 시간 형식은 HH:mm 이어야 합니다.");
        }
    }

    private FailureSummary resolveFailures(SolapiSendManyResponse response) {
        List<SolapiMessageResult> failedMessages = response.getFailedMessageList();
        if (failedMessages == null || failedMessages.isEmpty()) {
            return new FailureSummary(Set.of(), Map.of());
        }
        Set<String> failedTos = new HashSet<>(failedMessages.size());
        Map<String, String> reasonByTo = new HashMap<>(failedMessages.size());

        for (SolapiMessageResult failed : failedMessages) {
            if (failed.getTo() == null) {
                continue;
            }
            failedTos.add(failed.getTo());
            String reason = failed.getStatusCode() != null
                    ? failed.getStatusCode() + ":" + (failed.getStatusMessage() == null ? "" : failed.getStatusMessage())
                    : (failed.getReason() == null ? "SEND_FAILED" : failed.getReason());
            reasonByTo.put(failed.getTo(), reason);
        }
        return new FailureSummary(failedTos, reasonByTo);
    }

    private Map<String, String> resolveMessageIds(SolapiSendManyResponse response) {
        List<SolapiMessageResult> messageResults = response.getMessageList();
        if (messageResults == null || messageResults.isEmpty()) {
            return Map.of();
        }
        Map<String, String> messageIdByTo = new HashMap<>(messageResults.size());
        for (SolapiMessageResult result : messageResults) {
            if (result.getTo() != null && result.getMessageId() != null) {
                messageIdByTo.put(result.getTo(), result.getMessageId());
            }
        }
        return messageIdByTo;
    }

    private record FailureSummary(Set<String> failedTos, Map<String, String> reasonByTo) {
    }
}
