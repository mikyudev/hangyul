package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ApprovalPendingDecisionStoreTest {

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    @Mock
    private ObjectMapper objectMapper;

    @InjectMocks
    private ApprovalPendingDecisionStore store;

    @BeforeEach
    void setUp() {
        given(redisTemplate.opsForValue()).willReturn(valueOperations);
    }

    @Test
    @DisplayName("save stores payload as json string")
    void save_storesPayloadAsJsonString() throws Exception {
        PendingApprovalPayload payload = new PendingApprovalPayload(10L, List.of(1001L), List.of());
        given(valueOperations.increment("approval:pending:sequence")).willReturn(3L);
        given(objectMapper.writeValueAsString(payload)).willReturn("{\"facilityId\":10}");

        Long pendingApprovalId = store.save(payload);

        assertThat(pendingApprovalId).isEqualTo(3L);
        then(valueOperations).should().set("approval:pending:3", "{\"facilityId\":10}", Duration.ofMinutes(10));
    }

    @Test
    @DisplayName("save throws when serialization fails")
    void save_throwsWhenSerializationFails() throws Exception {
        PendingApprovalPayload payload = new PendingApprovalPayload(10L, List.of(1001L), List.of());
        given(valueOperations.increment("approval:pending:sequence")).willReturn(4L);
        given(objectMapper.writeValueAsString(payload)).willThrow(new IllegalStateException("boom"));

        assertThatThrownBy(() -> store.save(payload))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Failed to store pending approval payload");

        then(redisTemplate).should().delete("approval:pending:4");
    }

    @Test
    @DisplayName("get reads payload from stored json string")
    void get_readsPayloadFromJsonString() throws Exception {
        PendingApprovalPayload payload = new PendingApprovalPayload(10L, List.of(1001L), List.of());
        given(valueOperations.get("approval:pending:55")).willReturn("{\"facilityId\":10}");
        given(objectMapper.readValue("{\"facilityId\":10}", PendingApprovalPayload.class)).willReturn(payload);

        Optional<PendingApprovalPayload> result = store.get(55L, PendingApprovalPayload.class);

        assertThat(result).contains(payload);
    }
}
