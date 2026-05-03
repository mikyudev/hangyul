package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CareRecordSpecialNotesMergeService {

    private static final String SECTIONS_KEY = "sections";
    private static final String SPECIAL_NOTE_KEY = "specialNote";

    private final ObjectMapper objectMapper;

    public String mergeSpecialNotes(String rawDataJson, RefineResultSpecialNotes specialNotes) {
        if (specialNotes == null) {
            return rawDataJson;
        }

        Map<String, Object> root = readJson(rawDataJson);
        Map<String, Object> sections = extractSections(root);

        replaceSpecialNote(sections, "physicalSupport", specialNotes.physicalSupport());
        replaceSpecialNote(sections, "cognitiveCommunication", specialNotes.cognitiveCommunication());
        replaceSpecialNote(sections, "healthNursing", specialNotes.healthNursing());
        replaceSpecialNote(sections, "functionalRecovery", specialNotes.functionalRecovery());

        return writeJson(root);
    }

    private Map<String, Object> readJson(String rawDataJson) {
        try {
            return objectMapper.readValue(rawDataJson, new TypeReference<>() {
            });
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "건강기록 원본 JSON 파싱에 실패했습니다.");
        }
    }

    private Map<String, Object> extractSections(Map<String, Object> root) {
        Object sectionsObj = root.get(SECTIONS_KEY);
        if (sectionsObj instanceof Map<?, ?> sectionsMap) {
            @SuppressWarnings("unchecked")
            Map<String, Object> sections = (Map<String, Object>) sectionsMap;
            return sections;
        }

        Map<String, Object> sections = new LinkedHashMap<>();
        root.put(SECTIONS_KEY, sections);
        return sections;
    }

    private void replaceSpecialNote(Map<String, Object> sections, String sectionKey, String specialNote) {
        if (specialNote == null) {
            return;
        }

        Map<String, Object> section = extractOrCreateSection(sections, sectionKey);
        section.put(SPECIAL_NOTE_KEY, specialNote.trim());
        sections.put(sectionKey, section);
    }

    private Map<String, Object> extractOrCreateSection(Map<String, Object> sections, String sectionKey) {
        Object sectionObj = sections.get(sectionKey);
        if (sectionObj instanceof Map<?, ?> sectionMap) {
            @SuppressWarnings("unchecked")
            Map<String, Object> section = (Map<String, Object>) sectionMap;
            return section;
        }
        return new LinkedHashMap<>();
    }

    private String writeJson(Map<String, Object> root) {
        try {
            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "건강기록 병합 JSON 직렬화에 실패했습니다.");
        }
    }
}
