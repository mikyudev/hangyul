package com.ssafy.k14f207.backend.notif.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessage;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessageResult;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiSendManyResponse;
import com.ssafy.k14f207.backend.notif.service.NotifSendService.DispatchPreparation;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 트랜잭션 외부에서 솔라피를 호출하기 위한 오케스트레이터.
 * Tx-A(prepareDispatch) → Solapi 호출(외부) → Tx-B(persistAndAudit) 흐름을 조립한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotifSendOrchestrator {

    private final NotifSendService notifSendService;
    private final SolapiClient solapiClient;

    public NotifSendResponse send(UserPrincipal userPrincipal, List<Long> refinedRecordIds) {
        Long facilityId = notifSendService.resolveFacilityId(userPrincipal);
        DispatchPreparation preparation = notifSendService.prepareDispatch(facilityId, refinedRecordIds);

        if (preparation.plans().isEmpty()) {
            return notifSendService.persistAndAudit(preparation, Set.of(), Map.of(), userPrincipal);
        }

        List<SolapiMessage> messages = preparation.plans().stream()
                .map(plan -> plan.message())
                .toList();

        SolapiSendManyResponse response;
        try {
            response = solapiClient.sendMany(messages);
        } catch (BusinessException e) {
            log.warn("Solapi call failed entirely: {}", e.getMessage());
            return notifSendService.markAllFailedAndAudit(preparation, e.getMessage(), userPrincipal);
        }

        Set<String> failedTos = new HashSet<>();
        Map<String, String> reasonByTo = new HashMap<>();
        if (response.getFailedMessageList() != null) {
            for (SolapiMessageResult failed : response.getFailedMessageList()) {
                if (failed.getTo() != null) {
                    failedTos.add(failed.getTo());
                    String reason = failed.getStatusCode() != null
                            ? failed.getStatusCode() + ":" + (failed.getStatusMessage() == null ? "" : failed.getStatusMessage())
                            : (failed.getReason() == null ? "발송 실패" : failed.getReason());
                    reasonByTo.put(failed.getTo(), reason);
                }
            }
        }

        return notifSendService.persistAndAudit(preparation, failedTos, reasonByTo, userPrincipal);
    }
}
