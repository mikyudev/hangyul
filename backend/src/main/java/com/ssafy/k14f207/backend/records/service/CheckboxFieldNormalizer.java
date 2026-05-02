package com.ssafy.k14f207.backend.records.service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class CheckboxFieldNormalizer {

    private static final Set<Character> CHECKED_MARKERS = Set.of(
            '■', '☑', '✓', '✔', '●', '◆', '▣', '◼', 'V', 'v', 'O', 'o'
    );
    private static final Set<Character> UNCHECKED_MARKERS = Set.of('□', '☐');
    private static final String MARKER_PATTERN = "[■☑✓✔●◆▣◼VvOo□☐]";

    public Map<String, Boolean> normalizeStatus(String raw) {
        Map<String, String> keyToLabel = new LinkedHashMap<>();
        keyToLabel.put("independent", "자립");
        keyToLabel.put("semiBedridden", "준와상");
        keyToLabel.put("bedridden", "와상");
        return normalize(raw, keyToLabel);
    }

    public Map<String, Boolean> normalizeCondition(String raw) {
        Map<String, String> keyToLabel = new LinkedHashMap<>();
        keyToLabel.put("dementia", "치매");
        keyToLabel.put("stroke", "중풍");
        keyToLabel.put("hypertension", "고혈압");
        keyToLabel.put("diabetes", "당뇨");
        keyToLabel.put("arthritis", "관절염");
        keyToLabel.put("other", "기타");
        return normalize(raw, keyToLabel);
    }

    public Map<String, Boolean> normalizeAssistiveDevices(String raw) {
        Map<String, String> keyToLabel = new LinkedHashMap<>();
        keyToLabel.put("tracheostomyTube", "기관지절개관");
        keyToLabel.put("dentures", "틀니");
        keyToLabel.put("nasogastricTube", "비위관");
        keyToLabel.put("foleyCatheter", "유치도뇨관");
        keyToLabel.put("cystostomy", "방광루");
        keyToLabel.put("urostomy", "요루");
        keyToLabel.put("colostomy", "장루");
        keyToLabel.put("diaper", "기저귀");
        keyToLabel.put("pressureUlcer", "욕창");
        keyToLabel.put("pressureUlcerSupportDevice", "욕창방지 보조도구");
        return normalize(raw, keyToLabel);
    }

    private Map<String, Boolean> normalize(String raw, Map<String, String> keyToLabel) {
        Map<String, Boolean> normalized = new LinkedHashMap<>();
        String input = raw == null ? "" : raw;

        for (Map.Entry<String, String> entry : keyToLabel.entrySet()) {
            normalized.put(entry.getKey(), resolveState(input, entry.getValue()));
        }
        return normalized;
    }

    private Boolean resolveState(String raw, String label) {
        Pattern pattern = Pattern.compile("(" + MARKER_PATTERN + ")\\s*" + Pattern.quote(label));
        Matcher matcher = pattern.matcher(raw);
        if (!matcher.find()) {
            return null;
        }

        char marker = matcher.group(1).charAt(0);
        if (CHECKED_MARKERS.contains(marker)) {
            return true;
        }
        if (UNCHECKED_MARKERS.contains(marker)) {
            return false;
        }

        return null;
    }
}
