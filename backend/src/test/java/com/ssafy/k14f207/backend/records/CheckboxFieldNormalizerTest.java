package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.service.CheckboxFieldNormalizer;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CheckboxFieldNormalizerTest {

    private final CheckboxFieldNormalizer normalizer = new CheckboxFieldNormalizer();

    @Test
    @DisplayName("status checkbox -> dense tri-state map")
    void normalizeStatus_denseTriState() {
        Map<String, Boolean> actual = normalizer.normalizeStatus("■ 자립   □ 준와상   □ 와상");

        assertThat(actual)
                .containsEntry("independent", true)
                .containsEntry("semiBedridden", false)
                .containsEntry("bedridden", false);
    }

    @Test
    @DisplayName("condition checkbox keeps null when marker missing")
    void normalizeCondition_supportsNull() {
        Map<String, Boolean> actual = normalizer.normalizeCondition("□ 치매   중풍   ■ 고혈압   □ 당뇨   □ 관절염");

        assertThat(actual)
                .containsEntry("dementia", false)
                .containsEntry("stroke", null)
                .containsEntry("hypertension", true)
                .containsEntry("diabetes", false)
                .containsEntry("arthritis", false)
                .containsEntry("other", null);
    }

    @Test
    @DisplayName("assistive devices blank -> all null")
    void normalizeAssistiveDevices_blank() {
        Map<String, Boolean> actual = normalizer.normalizeAssistiveDevices("");

        assertThat(actual).containsOnlyKeys(
                "tracheostomyTube",
                "dentures",
                "nasogastricTube",
                "foleyCatheter",
                "cystostomy",
                "urostomy",
                "colostomy",
                "diaper",
                "pressureUlcer",
                "pressureUlcerSupportDevice"
        );
        assertThat(actual.values()).allMatch(value -> value == null);
    }
}
