package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordPreviewTemplatePrivacyTest {

    private final CareRecordPreviewTemplateService service =
            new CareRecordPreviewTemplateService(new ObjectMapper());

    @Test
    @DisplayName("preview message keeps meal details but excludes bowel/urine and toilet details")
    void buildPreviewMessage_excludesBowelUrineAndToiletDetails() {
        String json = """
                {
                  "resident": {
                    "name": "홍길동",
                    "facilityName": "행복센터"
                  },
                  "sections": {
                    "healthNursing": {
                      "specialNote": "혈압은 안정적이었습니다.",
                      "bloodPressureTemperature": "128/76 / 36.5"
                    },
                    "cognitiveCommunication": {
                      "specialNote": "의사소통은 원활했습니다.",
                      "communicationMemo": "질문에 또렷하게 응답했습니다."
                    },
                    "physicalSupport": {
                      "specialNote": "식사 상태 양호, 소변 2회 확인.",
                      "mealAmount": "점심 3/4 섭취",
                      "toiletSupport": "화장실 유도 2회"
                    },
                    "functionalRecovery": {
                      "specialNote": "대변 1회 확인.",
                      "programParticipation": "적극 참여",
                      "activityNote": "스트레칭 20분 진행"
                    }
                  },
                  "inOuting": "외출 없음"
                }
                """;

        String message = service.buildPreviewMessage(json, "홍길동", "김보호자", "행복센터");

        assertThat(message).contains("점심 3/4 섭취");
        assertThat(message).doesNotContain("화장실 유도 2회");
        assertThat(message).doesNotContain("식사 상태 양호");
        assertThat(message).doesNotContain("소변 2회");
        assertThat(message).doesNotContain("대변 1회");
        assertThat(message).contains("스트레칭 20분 진행");
    }
}
