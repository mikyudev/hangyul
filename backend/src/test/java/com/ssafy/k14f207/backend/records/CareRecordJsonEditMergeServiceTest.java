package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.records.service.CareRecordJsonEditMergeService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CareRecordJsonEditMergeServiceTest {

    private final CareRecordJsonEditMergeService mergeService = new CareRecordJsonEditMergeService(new ObjectMapper());

    @Test
    @DisplayName("merge updates only provided keys and keeps object shape")
    void mergeObjectPatch_updatesOnlyProvidedKeys() {
        String current = """
                {
                  "sections": {
                    "healthNursing": {
                      "specialNote": "before",
                      "writer": "nurse"
                    }
                  },
                  "mealSupport": {
                    "specialNote": "unchanged"
                  }
                }
                """;
        String patch = """
                {
                  "sections": {
                    "healthNursing": {
                      "specialNote": "after"
                    }
                  }
                }
                """;

        String merged = mergeService.mergeObjectPatch(current, patch);

        assertThat(merged).contains("\"specialNote\":\"after\"");
        assertThat(merged).contains("\"writer\":\"nurse\"");
        assertThat(merged).contains("\"mealSupport\":{\"specialNote\":\"unchanged\"}");
    }

    @Test
    @DisplayName("merge rejects unknown keys")
    void mergeObjectPatch_rejectsUnknownKey() {
        String current = "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}";
        String patch = "{\"unknown\":\"value\"}";

        assertThatThrownBy(() -> mergeService.mergeObjectPatch(current, patch))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("merge rejects structure change")
    void mergeObjectPatch_rejectsStructureChange() {
        String current = "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}";
        String patch = "{\"sections\":\"changed\"}";

        assertThatThrownBy(() -> mergeService.mergeObjectPatch(current, patch))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("merge rejects non-object patch payload")
    void mergeObjectPatch_rejectsNonObjectPatch() {
        String current = "{\"sections\":{\"healthNursing\":{\"specialNote\":\"before\"}}}";
        String patch = "\"plain string\"";

        assertThatThrownBy(() -> mergeService.mergeObjectPatch(current, patch))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }
}
