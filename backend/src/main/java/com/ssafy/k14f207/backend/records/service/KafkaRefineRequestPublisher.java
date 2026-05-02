package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class KafkaRefineRequestPublisher implements RefineRequestPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.kafka.request-topic:refine-request}")
    private String requestTopic;

    @Override
    public void publish(RefineRequestEnvelope envelope) {
        try {
            String payload = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(requestTopic, envelope.request_id(), payload);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Kafka 발행에 실패했습니다.");
        }
    }
}
