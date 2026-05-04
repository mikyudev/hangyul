package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ApprovalPendingDecisionStore {

    private static final Duration PENDING_TTL = Duration.ofMinutes(10);
    private static final String KEY_PREFIX = "approval:pending:";
    private static final String SEQUENCE_KEY = "approval:pending:sequence";

    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;

    public long pendingTtlSeconds() {
        return PENDING_TTL.toSeconds();
    }

    public Long save(Object payload) {
        Long pendingApprovalId = redisTemplate.opsForValue().increment(SEQUENCE_KEY);
        if (pendingApprovalId == null) {
            throw new IllegalStateException("Failed to allocate pending approval id");
        }
        redisTemplate.opsForValue().set(buildKey(pendingApprovalId), payload, PENDING_TTL);
        return pendingApprovalId;
    }

    public <T> Optional<T> get(Long pendingApprovalId, Class<T> type) {
        Object value = redisTemplate.opsForValue().get(buildKey(pendingApprovalId));
        if (value == null) {
            return Optional.empty();
        }
        if (type.isInstance(value)) {
            return Optional.of(type.cast(value));
        }
        return Optional.of(objectMapper.convertValue(value, type));
    }

    public void delete(Long pendingApprovalId) {
        redisTemplate.delete(buildKey(pendingApprovalId));
    }

    private String buildKey(Long pendingApprovalId) {
        return KEY_PREFIX + pendingApprovalId;
    }
}
