package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UploadPendingDecisionStore {

    private static final Duration PENDING_TTL = Duration.ofMinutes(10);
    private static final String KEY_PREFIX = "upload:pending:";

    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;

    public long pendingTtlSeconds() {
        return PENDING_TTL.toSeconds();
    }

    public void save(Long uploadId, Object payload) {
        redisTemplate.opsForValue().set(buildKey(uploadId), payload, PENDING_TTL);
    }

    public <T> Optional<T> get(Long uploadId, Class<T> type) {
        Object value = redisTemplate.opsForValue().get(buildKey(uploadId));
        if (value == null) {
            return Optional.empty();
        }
        if (type.isInstance(value)) {
            return Optional.of(type.cast(value));
        }
        return Optional.of(objectMapper.convertValue(value, type));
    }

    public void delete(Long uploadId) {
        redisTemplate.delete(buildKey(uploadId));
    }

    private String buildKey(Long uploadId) {
        return KEY_PREFIX + uploadId;
    }
}
