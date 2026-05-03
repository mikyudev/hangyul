package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.service.RefineResultEnvelope;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RefineResultEnvelopeContractTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("refine-result payload binds upload_id and special_notes")
    void refineResultPayload_bindsUploadIdAndSpecialNotes() throws Exception {
        String payload = """
                {
                  "request_id": "req-20260430-001",
                  "upload_id": 100,
                  "items": [
                    {
                      "raw_record_id": 200,
                      "status": "SUCCEEDED",
                      "special_notes": {
                        "physicalSupport": "식사 보조가 필요했습니다.",
                        "healthNursing": "수면 패턴 변화가 있었습니다."
                      },
                      "failure_reason": null,
                      "processed_at": "2026-04-30T10:00:00+09:00"
                    }
                  ]
                }
                """;

        RefineResultEnvelope envelope = objectMapper.readValue(payload, RefineResultEnvelope.class);

        assertThat(envelope.request_id()).isEqualTo("req-20260430-001");
        assertThat(envelope.upload_id()).isEqualTo(100L);
        assertThat(envelope.items()).hasSize(1);
        assertThat(envelope.items().get(0).raw_record_id()).isEqualTo(200L);
        assertThat(envelope.items().get(0).status().name()).isEqualTo("SUCCEEDED");
        assertThat(envelope.items().get(0).special_notes().physicalSupport()).isEqualTo("식사 보조가 필요했습니다.");
        assertThat(envelope.items().get(0).special_notes().healthNursing()).isEqualTo("수면 패턴 변화가 있었습니다.");
    }
}

