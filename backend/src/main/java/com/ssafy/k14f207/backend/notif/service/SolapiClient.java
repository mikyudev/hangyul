package com.ssafy.k14f207.backend.notif.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.notif.config.SolapiProperties;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessage;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiSendManyRequest;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiSendManyResponse;
import java.time.OffsetDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 솔라피 send-many/detail 호출 래퍼.
 *
 * <p>주의: 이 메서드는 {@code @Transactional} 메서드 안에서 호출 금지 (백엔드 규칙 §5).
 * DB 트랜잭션과 외부 API 호출은 분리해서 다룬다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SolapiClient {

    private final RestClient solapiRestClient;
    private final SolapiProperties properties;
    private final SolapiAuthHeaderBuilder authHeaderBuilder;
    private final ObjectMapper objectMapper;

    public SolapiSendManyResponse sendMany(List<SolapiMessage> messages) {
        return sendMany(messages, null);
    }

    public SolapiSendManyResponse sendMany(List<SolapiMessage> messages, OffsetDateTime scheduledAt) {
        SolapiSendManyRequest body = SolapiSendManyRequest.builder()
                .messages(messages)
                .strict(false)
                .scheduledDate(KoreaTime.format(scheduledAt))
                .build();

        try {
            String rawResponse = solapiRestClient.post()
                    .uri(properties.getEndpoint())
                    .header("Authorization", authHeaderBuilder.build())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);
            log.debug("Solapi raw response: {}", rawResponse);
            SolapiSendManyResponse parsed = objectMapper.readValue(rawResponse, SolapiSendManyResponse.class);
            logSendSummary(messages.size(), parsed);
            return parsed;
        } catch (RestClientException e) {
            log.error("Solapi send-many call failed: {}", e.getMessage());
            throw new BusinessException(ErrorCode.NOTIF_PROVIDER_ERROR, "솔라피 호출 실패");
        } catch (Exception e) {
            log.error("Solapi response parse failed: {}", e.getMessage(), e);
            throw new BusinessException(ErrorCode.NOTIF_PROVIDER_ERROR, "솔라피 응답 파싱 실패");
        }
    }

    private void logSendSummary(int requested, SolapiSendManyResponse response) {
        String groupId = response.getGroupInfo() != null ? response.getGroupInfo().getGroupId() : null;
        String status = response.getGroupInfo() != null ? response.getGroupInfo().getStatus() : null;
        int registeredSuccess = response.getGroupInfo() != null && response.getGroupInfo().getCount() != null
                ? response.getGroupInfo().getCount().getRegisteredSuccess()
                : 0;
        int failedCount = response.getFailedMessageList() == null ? 0 : response.getFailedMessageList().size();
        log.info("Solapi send result: requested={}, registeredSuccess={}, failed={}, groupId={}, status={}",
                requested, registeredSuccess, failedCount, groupId, status);
    }
}
