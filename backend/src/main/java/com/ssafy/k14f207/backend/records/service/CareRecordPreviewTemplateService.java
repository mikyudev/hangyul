package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CareRecordPreviewTemplateService {

    private static final Map<String, String> CONDITION_LABELS = Map.ofEntries(
            Map.entry("dementia", "치매"),
            Map.entry("stroke", "중풍"),
            Map.entry("hypertension", "고혈압"),
            Map.entry("diabetes", "당뇨"),
            Map.entry("arthritis", "관절염"),
            Map.entry("other", "기타")
    );

    private static final Map<String, String> ASSISTIVE_DEVICE_LABELS = Map.ofEntries(
            Map.entry("tracheostomyTube", "기관지 절개관"),
            Map.entry("dentures", "틀니"),
            Map.entry("nasogastricTube", "비위관"),
            Map.entry("foleyCatheter", "유치 도뇨관"),
            Map.entry("cystostomy", "방광루"),
            Map.entry("urostomy", "요루"),
            Map.entry("colostomy", "장루"),
            Map.entry("diaper", "기저귀"),
            Map.entry("pressureUlcer", "욕창"),
            Map.entry("pressureUlcerSupportDevice", "욕창 방지 보조기구")
    );
    private static final Set<String> HEALTH_ACTION_BOOLEAN_KEYS = Set.of(
            "healthManagement",
            "nursingManagement",
            "emergencyService",
            "cognitiveSupport",
            "communicationSupport"
    );
    private static final Set<String> MEAL_ACTION_BOOLEAN_KEYS = Set.of(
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

        String healthSummary = buildHealthSummary(resident, sections);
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

                %s드림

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

    private String buildHealthSummary(Map<String, Object> resident, Map<String, Object> sections) {
        List<String> conditions = extractTrueLabels(asMap(resident.get("condition")), CONDITION_LABELS);
        List<String> devices = extractTrueLabels(asMap(resident.get("assistiveDevices")), ASSISTIVE_DEVICE_LABELS);

        Map<String, Object> cognitive = asMap(sections.get("cognitiveCommunication"));
        Map<String, Object> healthNursing = asMap(sections.get("healthNursing"));

        List<String> sentences = new ArrayList<>();
        if (!conditions.isEmpty()) {
            sentences.add("건강 상태는 " + joinWithMiddleDot(conditions) + " 중심으로 살펴보며 케어했습니다.");
        }
        if (!devices.isEmpty()) {
            sentences.add("보조기기 사용은 " + joinWithMiddleDot(devices) + " 항목을 기준으로 관리했습니다.");
        }

        BloodPressureTemperature bpTemp = parseBloodPressureTemperature(getString(healthNursing, "bloodPressureTemperature"));
        if (!bpTemp.bloodPressure().isBlank()) {
            if (!bpTemp.bodyTemperature().isBlank()) {
                sentences.add("혈압은 " + bpTemp.bloodPressure() + ", 체온은 " + bpTemp.bodyTemperature() + "로 확인되었습니다.");
            } else {
                sentences.add("혈압은 " + bpTemp.bloodPressure() + "로 확인되었습니다.");
            }
        } else if (!bpTemp.bodyTemperature().isBlank()) {
            sentences.add("체온은 " + bpTemp.bodyTemperature() + "로 확인되었습니다.");
        }

        String communicationMemo = getString(cognitive, "communicationMemo");
        if (!communicationMemo.isBlank()) {
            sentences.add(ensureSentenceEnding("의사소통 관찰 내용은 " + communicationMemo));
        }

        appendBooleanActionSentences(sentences, healthNursing, HEALTH_ACTION_BOOLEAN_KEYS);
        appendBooleanActionSentences(sentences, cognitive, HEALTH_ACTION_BOOLEAN_KEYS);

        if (sentences.isEmpty()) {
            return "건강·간호 영역은 전반적으로 안정적으로 관찰되었습니다.";
        }

        return String.join(" ", sentences);
    }

    private String buildHealthSpecial(Map<String, Object> sections) {
        List<String> notes = extractSpecialNotes(
                asMap(sections.get("healthNursing")),
                asMap(sections.get("cognitiveCommunication"))
        );
        if (notes.isEmpty()) {
            return "확인되지 않았습니다.";
        }
        return String.join(" ", notes);
    }

    private String buildMealSummary(Map<String, Object> root, Map<String, Object> sections) {
        Map<String, Object> physicalSupport = asMap(sections.get("physicalSupport"));
        Map<String, Object> functionalRecovery = asMap(sections.get("functionalRecovery"));

        List<String> sentences = new ArrayList<>();
        String inOuting = normalizeDetailValue("inOuting", root.get("inOuting"));
        if (!inOuting.isBlank()) {
            sentences.add("외출·외박은 " + inOuting + "으로 확인되었습니다.");
        }

        String mealAmount = getString(physicalSupport, "mealAmount");
        if (!mealAmount.isBlank()) {
            sentences.add("식사량은 " + mealAmount + "로 확인되었습니다.");
        } else {
            addMealPerTimeSentence(sentences, "breakfastMealAmount", "아침 식사는 ", physicalSupport);
            addMealPerTimeSentence(sentences, "lunchMealAmount", "점심 식사는 ", physicalSupport);
            addMealPerTimeSentence(sentences, "dinnerMealAmount", "저녁 식사는 ", physicalSupport);
        }

        String toiletSupport = getString(physicalSupport, "toiletSupport");
        if (!toiletSupport.isBlank()) {
            sentences.add("화장실 이용은 " + toiletSupport + "로 확인되었습니다.");
        }

        String programParticipation = getString(functionalRecovery, "programParticipation");
        if (!programParticipation.isBlank()) {
            sentences.add("신체·인지 향상 프로그램은 " + programParticipation + "로 진행했습니다.");
        }

        String activityNote = getString(functionalRecovery, "activityNote");
        if (!activityNote.isBlank()) {
            sentences.add(ensureSentenceEnding("활동 내용은 " + activityNote));
        }

        appendBooleanActionSentences(sentences, physicalSupport, MEAL_ACTION_BOOLEAN_KEYS);
        appendBooleanActionSentences(sentences, functionalRecovery, MEAL_ACTION_BOOLEAN_KEYS);

        if (sentences.isEmpty()) {
            return "식사·신체활동은 당일 상태에 맞춰 안정적으로 진행했습니다.";
        }
        return String.join(" ", sentences);
    }

    private String buildMealSpecial(Map<String, Object> sections) {
        List<String> notes = extractSpecialNotes(
                asMap(sections.get("physicalSupport")),
                asMap(sections.get("functionalRecovery"))
        );
        if (notes.isEmpty()) {
            return "확인되지 않았습니다.";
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

    private String normalizeDetailValue(String key, Object rawValue) {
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

    private void appendBooleanActionSentences(List<String> sentences, Map<String, Object> section, Set<String> allowedKeys) {
        for (String key : allowedKeys) {
            Object value = section.get(key);
            if (!(value instanceof Boolean bool) || !bool) {
                continue;
            }
            sentences.add(booleanActionSentence(key));
        }
    }

    private String booleanActionSentence(String key) {
        return switch (key) {
            case "healthManagement" -> "건강관리를 진행했습니다.";
            case "nursingManagement" -> "간호관리를 진행했습니다.";
            case "emergencyService" -> "응급서비스를 진행했습니다.";
            case "cognitiveSupport" -> "인지관리 지원을 진행했습니다.";
            case "communicationSupport" -> "의사소통 도움을 진행했습니다.";
            case "hygieneSupport" -> "신체활동 지원을 도와드렸습니다.";
            case "bathingSupport" -> "목욕 지원을 도와드렸습니다.";
            case "repositioning" -> "체위변경을 진행했습니다.";
            case "mobilitySupport" -> "이동 도움을 진행했습니다.";
            case "walkCompanion" -> "산책 동행을 진행했습니다.";
            case "outingCompanion" -> "외출 동행을 진행했습니다.";
            case "adlTraining" -> "일상생활동작훈련을 진행했습니다.";
            case "cognitiveTraining" -> "인지기능향상훈련을 진행했습니다.";
            case "physicalTherapy" -> "물리(작업)치료를 진행했습니다.";
            default -> key + "를 진행했습니다.";
        };
    }

    private void addMealPerTimeSentence(List<String> sentences, String key, String prefix, Map<String, Object> physicalSupport) {
        String value = getString(physicalSupport, key);
        if (value.isBlank()) {
            return;
        }
        sentences.add(prefix + value + "로 확인되었습니다.");
    }

    private String joinWithMiddleDot(List<String> values) {
        return String.join("·", values);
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

    private List<String> extractTrueLabels(Map<String, Object> data, Map<String, String> labels) {
        List<String> result = new ArrayList<>();
        for (Map.Entry<String, String> entry : labels.entrySet()) {
            if (isTrue(data.get(entry.getKey()))) {
                result.add(entry.getValue());
            }
        }
        return result;
    }

    private boolean isTrue(Object value) {
        if (value instanceof Boolean bool) {
            return bool;
        }
        if (value instanceof String text) {
            return "true".equalsIgnoreCase(text.trim());
        }
        return false;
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
        return value == null ? "" : value.toString().trim();
    }
}
