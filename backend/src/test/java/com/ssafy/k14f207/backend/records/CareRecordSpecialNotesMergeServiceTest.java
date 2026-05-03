package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.service.CareRecordSpecialNotesMergeService;
import com.ssafy.k14f207.backend.records.service.RefineResultSpecialNotes;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordSpecialNotesMergeServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final CareRecordSpecialNotesMergeService mergeService = new CareRecordSpecialNotesMergeService(objectMapper);

    @Test
    @DisplayName("특이사항 필드만 LLM 결과로 치환하고 나머지는 유지한다")
    void mergeSpecialNotes_replacesOnlySpecialNotes() throws Exception {
        String rawDataJson = """
                {
                  "sheetIndex": 0,
                  "sheetName": "Page 1",
                  "resident": {
                    "name": "홍길동",
                    "room": "301"
                  },
                  "sections": {
                    "physicalSupport": {
                      "specialNote": "기존 신체 특이사항",
                      "writer": "요양보호사A"
                    },
                    "cognitiveCommunication": {
                      "specialNote": "기존 인지 특이사항",
                      "writer": "요양보호사B"
                    },
                    "healthNursing": {
                      "specialNote": "기존 건강 특이사항",
                      "writer": "요양보호사C"
                    },
                    "functionalRecovery": {
                      "specialNote": "기존 기능 특이사항",
                      "writer": "요양보호사D"
                    }
                  },
                  "inOuting": "외출 없음"
                }
                """;

        RefineResultSpecialNotes specialNotes = new RefineResultSpecialNotes(
                "정제 신체 특이사항",
                null,
                "정제 건강 특이사항",
                "정제 기능 특이사항"
        );

        String mergedJson = mergeService.mergeSpecialNotes(rawDataJson, specialNotes);
        Map<String, Object> merged = objectMapper.readValue(mergedJson, new TypeReference<>() {
        });

        @SuppressWarnings("unchecked")
        Map<String, Object> sections = (Map<String, Object>) merged.get("sections");

        assertSpecialNote(sections, "physicalSupport", "정제 신체 특이사항");
        assertSpecialNote(sections, "cognitiveCommunication", "기존 인지 특이사항");
        assertSpecialNote(sections, "healthNursing", "정제 건강 특이사항");
        assertSpecialNote(sections, "functionalRecovery", "정제 기능 특이사항");

        @SuppressWarnings("unchecked")
        Map<String, Object> resident = (Map<String, Object>) merged.get("resident");
        assertThat(resident.get("name")).isEqualTo("홍길동");
        assertThat(resident.get("room")).isEqualTo("301");
        assertThat(merged.get("inOuting")).isEqualTo("외출 없음");

        assertWriter(sections, "physicalSupport", "요양보호사A");
        assertWriter(sections, "cognitiveCommunication", "요양보호사B");
        assertWriter(sections, "healthNursing", "요양보호사C");
        assertWriter(sections, "functionalRecovery", "요양보호사D");
    }

    @Test
    @DisplayName("specialNotes가 null이면 원본 JSON을 그대로 반환한다")
    void mergeSpecialNotes_returnsOriginalWhenSpecialNotesNull() {
        String rawDataJson = "{\"sections\":{\"physicalSupport\":{\"specialNote\":\"원본\"}}}";

        String mergedJson = mergeService.mergeSpecialNotes(rawDataJson, null);

        assertThat(mergedJson).isEqualTo(rawDataJson);
    }

    @SuppressWarnings("unchecked")
    private void assertSpecialNote(Map<String, Object> sections, String sectionKey, String expectedSpecialNote) {
        Map<String, Object> section = (Map<String, Object>) sections.get(sectionKey);
        assertThat(section.get("specialNote")).isEqualTo(expectedSpecialNote);
    }

    @SuppressWarnings("unchecked")
    private void assertWriter(Map<String, Object> sections, String sectionKey, String expectedWriter) {
        Map<String, Object> section = (Map<String, Object>) sections.get(sectionKey);
        assertThat(section.get("writer")).isEqualTo(expectedWriter);
    }
}

