package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CareRecordPreviewTemplateService {

    private static final List<String> HEALTH_ACTION_BOOLEAN_KEYS = List.of(
            "healthManagement",
            "nursingManagement",
            "emergencyService",
            "cognitiveSupport",
            "communicationSupport"
    );

    private static final List<String> MEAL_ACTION_BOOLEAN_KEYS = List.of(
            "hygieneSupport",
            "bathingSupport",
            "repositioning",
            "mobilitySupport",
            "walkCompanion",
            "outingCompanion",
            "adlTraining",
            "cognitiveTraining",
            "physicalTherapy"
    );

    private static final Map<String, String> ACTION_LABELS = Map.ofEntries(
            Map.entry("healthManagement", "건강 관리"),
            Map.entry("nursingManagement", "간호 관리"),
            Map.entry("emergencyService", "응급 서비스"),
            Map.entry("cognitiveSupport", "인지 지원"),
            Map.entry("communicationSupport", "의사소통 지원"),
            Map.entry("hygieneSupport", "신체활동 지원"),
            Map.entry("bathingSupport", "목욕 지원"),
            Map.entry("repositioning", "체위 변경"),
            Map.entry("mobilitySupport", "이동 지원"),
            Map.entry("walkCompanion", "산책 동행"),
            Map.entry("outingCompanion", "외출 동행"),
            Map.entry("adlTraining", "일상생활동작훈련"),
            Map.entry("cognitiveTraining", "인지기능향상훈련"),
            Map.entry("physicalTherapy", "물리(작업)치료")
    );

    private final ObjectMapper objectMapper;

    public String buildPreviewMessage(
            String currentTextJson,
            String residentName,
            String guardianName,
            String facilityName
    ) {
        String raw = sanitize(currentTextJson);
        if (raw.isBlank()) {
            return raw;
        }

        Map<String, Object> root = parseRoot(raw);
        if (root.isEmpty()) {
            return raw;
        }

        Map<String, Object> resident = asMap(root.get("resident"));
        Map<String, Object> sections = asMap(root.get("sections"));

        String resolvedResidentName = firstNonBlank(residentName, getString(resident, "name"), "어르신");
        String resolvedGuardian = resolveGuardianSalutation(guardianName);
        String resolvedFacilityName = firstNonBlank(facilityName, getString(resident, "facilityName"), "시설");

        String healthSummary = buildHealthSummary(sections);
        String healthSpecial = buildHealthSpecial(sections);
        String mealSummary = buildMealSummary(root, sections);
        String mealSpecial = buildMealSpecial(sections);

        return """
                %s, 오늘 %s 어르신의 케어 내용입니다.

                ▸ 건강·간호
                요약: %s
                특이사항: %s

                ▸ 식사·신체활동
                요약: %s
                특이사항: %s

                %s

                ※ 본 메시지는 보호자님께서 수신 동의하신 어르신의 일일 케어 알림으로, 매일 1회 발송됩니다.
                """.formatted(
                resolvedGuardian,
                resolvedResidentName,
                healthSummary,
                healthSpecial,
                mealSummary,
                mealSpecial,
                resolvedFacilityName
        ).trim();
    }

    private Map<String, Object> parseRoot(String raw) {
        try {
            Map<String, Object> parsed = objectMapper.readValue(raw, new TypeReference<>() {
            });
            return parsed == null ? Map.of() : parsed;
        } catch (Exception e) {
            return Map.of();
        }
    }

    private String buildHealthSummary(Map<String, Object> sections) {
        List<String> observations = new ArrayList<>();
        Map<String, Object> cognitive = asMap(sections.get("cognitiveCommunication"));
        Map<String, Object> healthNursing = asMap(sections.get("healthNursing"));

        BloodPressureTemperature bpTemp = parseBloodPressureTemperature(getString(healthNursing, "bloodPressureTemperature"));
        if (!bpTemp.bloodPressure().isBlank()) {
            if (!bpTemp.bodyTemperature().isBlank()) {
                observations.add("혈압은 " + bpTemp.bloodPressure() + "이고 체온은 " + bpTemp.bodyTemperature() + "이었습니다");
            } else {
                observations.add("혈압은 " + bpTemp.bloodPressure() + "이었습니다");
            }
        } else if (!bpTemp.bodyTemperature().isBlank()) {
            observations.add("체온은 " + bpTemp.bodyTemperature() + "이었습니다");
        }

        String communicationMemo = getString(cognitive, "communicationMemo");
        if (!communicationMemo.isBlank()) {
            observations.add(communicationMemo);
        }

        List<String> actionLabels = collectActionLabels(healthNursing, HEALTH_ACTION_BOOLEAN_KEYS);
        actionLabels.addAll(collectActionLabels(cognitive, HEALTH_ACTION_BOOLEAN_KEYS));

        String valuesSentence = combineSentences(observations);
        String actionsSentence = toActionSentence(actionLabels);

        if (valuesSentence.isBlank() && actionsSentence.isBlank()) {
            return "건강·간호 영역은 오늘 전반적으로 안정적으로 지내셨습니다.";
        }
        if (valuesSentence.isBlank()) {
            return actionsSentence;
        }
        if (actionsSentence.isBlank()) {
            return valuesSentence;
        }
        return valuesSentence + " " + actionsSentence;
    }

    private String buildHealthSpecial(Map<String, Object> sections) {
        List<String> notes = extractSpecialNotes(
                asMap(sections.get("healthNursing")),
                asMap(sections.get("cognitiveCommunication"))
        );
        if (notes.isEmpty()) {
            return "오늘 특이하게 전달드릴 내용은 없었습니다.";
        }
        return String.join(" ", notes);
    }

    private String buildMealSummary(Map<String, Object> root, Map<String, Object> sections) {
        List<String> observations = new ArrayList<>();
        Map<String, Object> physicalSupport = asMap(sections.get("physicalSupport"));
        Map<String, Object> functionalRecovery = asMap(sections.get("functionalRecovery"));

        String inOuting = normalizeDetailValue(root.get("inOuting"));
        if (!inOuting.isBlank()) {
            observations.add("외출·외박은 " + inOuting + "이었습니다");
        }

        String mealAmount = getString(physicalSupport, "mealAmount");
        if (!mealAmount.isBlank()) {
            observations.add("식사는 " + mealAmount + "으로 드셨습니다");
        } else {
            addMealPerTimeClause(observations, "breakfastMealAmount", "아침 식사는 ", physicalSupport);
            addMealPerTimeClause(observations, "lunchMealAmount", "점심 식사는 ", physicalSupport);
            addMealPerTimeClause(observations, "dinnerMealAmount", "저녁 식사는 ", physicalSupport);
        }

        String toiletSupport = getString(physicalSupport, "toiletSupport");
        if (!toiletSupport.isBlank()) {
            observations.add("화장실 이용은 " + toiletSupport + "이었습니다");
        }

        String programParticipation = getString(functionalRecovery, "programParticipation");
        if (!programParticipation.isBlank()) {
            observations.add("신체·인지 향상 프로그램은 " + programParticipation + "으로 진행했습니다");
        }

        String activityNote = getString(functionalRecovery, "activityNote");
        if (!activityNote.isBlank()) {
            observations.add(activityNote);
        }

        List<String> actionLabels = collectActionLabels(physicalSupport, MEAL_ACTION_BOOLEAN_KEYS);
        actionLabels.addAll(collectActionLabels(functionalRecovery, MEAL_ACTION_BOOLEAN_KEYS));

        String valuesSentence = combineSentences(observations);
        String actionsSentence = toActionSentence(actionLabels);

        if (valuesSentence.isBlank() && actionsSentence.isBlank()) {
            return "식사·신체활동은 당일 상태에 맞춰 무리 없이 진행해드렸습니다.";
        }
        if (valuesSentence.isBlank()) {
            return actionsSentence;
        }
        if (actionsSentence.isBlank()) {
            return valuesSentence;
        }
        return valuesSentence + " " + actionsSentence;
    }

    private String buildMealSpecial(Map<String, Object> sections) {
        List<String> notes = extractSpecialNotes(
                asMap(sections.get("physicalSupport")),
                asMap(sections.get("functionalRecovery"))
        );
        if (notes.isEmpty()) {
            return "오늘 특이하게 전달드릴 내용은 없었습니다.";
        }
        return String.join(" ", notes);
    }

    @SafeVarargs
    private List<String> extractSpecialNotes(Map<String, Object>... sectionMaps) {
        List<String> notes = new ArrayList<>();
        for (Map<String, Object> section : sectionMaps) {
            String specialNote = ensureSentenceEnding(getString(section, "specialNote"));
            if (!specialNote.isBlank()) {
                notes.add(specialNote);
            }
        }
        return notes;
    }

    private String normalizeDetailValue(Object rawValue) {
        String normalized = sanitize(rawValue);
        return normalized.isBlank() ? "" : normalized;
    }

    private String ensureSentenceEnding(String note) {
        String text = sanitize(note);
        if (text.isBlank()) {
            return "";
        }
        if (text.endsWith(".") || text.endsWith("!") || text.endsWith("?")) {
            return text;
        }
        return text + ".";
    }

    private List<String> collectActionLabels(Map<String, Object> section, List<String> orderedKeys) {
        LinkedHashSet<String> labels = new LinkedHashSet<>();
        for (String key : orderedKeys) {
            Object value = section.get(key);
            if (!(value instanceof Boolean bool) || !bool) {
                continue;
            }
            String label = ACTION_LABELS.get(key);
            if (label != null && !label.isBlank()) {
                labels.add(label);
            }
        }
        return new ArrayList<>(labels);
    }

    private String toActionSentence(List<String> labels) {
        if (labels.isEmpty()) {
            return "";
        }

        LinkedHashSet<String> deduplicated = new LinkedHashSet<>(labels);
        if (deduplicated.isEmpty()) {
            return "";
        }

        return "관련 케어는 " + joinWithKoreanAnd(new ArrayList<>(deduplicated)) + " 중심으로 진행해드렸습니다.";
    }

    private String combineSentences(List<String> sentences) {
        if (sentences.isEmpty()) {
            return "";
        }

        List<String> normalized = new ArrayList<>();
        for (String sentence : sentences) {
            String trimmed = sanitize(sentence);
            if (!trimmed.isBlank()) {
                normalized.add(ensureSentenceEnding(trimmed));
            }
        }
        if (normalized.isEmpty()) {
            return "";
        }
        if (normalized.size() == 1) {
            return normalized.get(0);
        }

        StringBuilder builder = new StringBuilder();
        for (int i = 0; i < normalized.size(); i++) {
            String sentence = stripSentenceEnding(normalized.get(i));
            if (sentence.isBlank()) {
                continue;
            }
            if (i == normalized.size() - 1) {
                builder.append(sentence).append('.');
            } else {
                builder.append(toConjunctiveEnding(sentence)).append(' ');
            }
        }
        return builder.toString().trim();
    }

    private String toConjunctiveEnding(String sentence) {
        if (sentence.endsWith("이었습니다")) {
            return sentence.substring(0, sentence.length() - "이었습니다".length()) + "이었고";
        }
        if (sentence.endsWith("였습니다")) {
            return sentence.substring(0, sentence.length() - "였습니다".length()) + "였고";
        }
        if (sentence.endsWith("했습니다")) {
            return sentence.substring(0, sentence.length() - "했습니다".length()) + "했고";
        }
        if (sentence.endsWith("하셨습니다")) {
            return sentence.substring(0, sentence.length() - "하셨습니다".length()) + "하셨고";
        }
        if (sentence.endsWith("드렸습니다")) {
            return sentence.substring(0, sentence.length() - "드렸습니다".length()) + "드렸고";
        }
        if (sentence.endsWith("습니다")) {
            return sentence.substring(0, sentence.length() - "습니다".length()) + "고";
        }
        if (sentence.endsWith("다")) {
            return sentence.substring(0, sentence.length() - 1) + "고";
        }
        return sentence + " 그리고";
    }

    private String joinWithKoreanAnd(List<String> values) {
        if (values.isEmpty()) {
            return "";
        }
        if (values.size() == 1) {
            return values.get(0);
        }
        if (values.size() == 2) {
            return values.get(0) + "와 " + values.get(1);
        }
        List<String> head = values.subList(0, values.size() - 1);
        String tail = values.get(values.size() - 1);
        return String.join(", ", head) + " 및 " + tail;
    }

    private String stripSentenceEnding(String text) {
        String normalized = sanitize(text);
        while (normalized.endsWith(".") || normalized.endsWith("!") || normalized.endsWith("?")) {
            normalized = normalized.substring(0, normalized.length() - 1).trim();
        }
        return normalized;
    }

    private void addMealPerTimeClause(List<String> clauses, String key, String prefix, Map<String, Object> physicalSupport) {
        String value = getString(physicalSupport, key);
        if (value.isBlank()) {
            return;
        }
        clauses.add(prefix + value + "으로 드셨습니다");
    }

    private BloodPressureTemperature parseBloodPressureTemperature(String raw) {
        String normalized = sanitize(raw);
        if (normalized.isBlank()) {
            return BloodPressureTemperature.empty();
        }

        int index = normalized.lastIndexOf('/');
        if (index < 0) {
            return BloodPressureTemperature.empty();
        }

        String left = sanitize(normalized.substring(0, index));
        String right = sanitize(normalized.substring(index + 1));
        if (left.isBlank() || right.isBlank()) {
            return BloodPressureTemperature.empty();
        }
        return new BloodPressureTemperature(left, right);
    }

    private record BloodPressureTemperature(String bloodPressure, String bodyTemperature) {
        private static BloodPressureTemperature empty() {
            return new BloodPressureTemperature("", "");
        }
    }

    private Map<String, Object> asMap(Object value) {
        if (value instanceof Map<?, ?> rawMap) {
            Map<String, Object> converted = new LinkedHashMap<>();
            rawMap.forEach((key, mapValue) -> converted.put(Objects.toString(key, ""), mapValue));
            return converted;
        }
        return Map.of();
    }

    private String getString(Map<String, Object> map, String key) {
        return sanitize(map.get(key));
    }

    private String resolveGuardianSalutation(String guardianName) {
        String sanitized = sanitize(guardianName);
        if (sanitized.isBlank()) {
            return "보호자님";
        }
        if (sanitized.endsWith("님")) {
            return sanitized;
        }
        return sanitized + "님";
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            String sanitized = sanitize(value);
            if (!sanitized.isBlank()) {
                return sanitized;
            }
        }
        return "";
    }

    private String sanitize(Object value) {
        if (value == null) {
            return "";
        }
        String text = value.toString().trim();
        if (text.isBlank()) {
            return "";
        }
        text = text.replaceAll("[\\p{Cntrl}&&[^\\r\\n\\t]]", "");
        return recoverMojibake(text);
    }

    private String recoverMojibake(String text) {
        String decoded = new String(text.getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8).trim();
        if (decoded.isBlank()) {
            return text;
        }
        int originalHangul = countHangul(text);
        int decodedHangul = countHangul(decoded);
        if (decodedHangul > originalHangul) {
            return decoded;
        }
        return text;
    }

    private int countHangul(String text) {
        int count = 0;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            if (ch >= '\uAC00' && ch <= '\uD7A3') {
                count++;
            }
        }
        return count;
    }
}
