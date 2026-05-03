package com.ssafy.k14f207.backend.records.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

@Slf4j
@org.springframework.stereotype.Service
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "false", matchIfMissing = true)
public class NoOpRefineRequestPublisher implements RefineRequestPublisher {

    @Override
    public void publish(RefineRequestEnvelope envelope) {
        log.info(
                "Kafka disabled. Skip refine-request publish. request_id={}, item_count={}",
                envelope.request_id(),
                envelope.items().size()
        );
    }
}
