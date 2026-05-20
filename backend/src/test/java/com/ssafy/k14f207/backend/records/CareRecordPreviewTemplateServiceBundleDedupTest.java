package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordPreviewTemplateServiceBundleDedupTest {

    private final CareRecordPreviewTemplateService service =
            new CareRecordPreviewTemplateService(new ObjectMapper());

    @Test
    @DisplayName("preview special-note output deduplicates identical bundled sentences")
    void buildPreviewMessage_deduplicatesIdenticalBundledSpecialNotes() {
        String json = """
                {
                  "sections": {
                    "healthNursing": {
                      "specialNote": "same bundled note"
                    },
                    "cognitiveCommunication": {
                      "specialNote": "same bundled note"
                    },
                    "physicalSupport": {
                      "specialNote": ""
                    },
                    "functionalRecovery": {
                      "specialNote": ""
                    }
                  }
                }
                """;

        String message = service.buildPreviewMessage(json, "Resident A", "Guardian A", "Facility A");

        assertThat(countOccurrences(message, "same bundled note.")).isEqualTo(1);
    }

    private int countOccurrences(String source, String target) {
        if (source == null || target == null || target.isBlank()) {
            return 0;
        }
        int count = 0;
        int index = 0;
        while ((index = source.indexOf(target, index)) >= 0) {
            count++;
            index += target.length();
        }
        return count;
    }
}
