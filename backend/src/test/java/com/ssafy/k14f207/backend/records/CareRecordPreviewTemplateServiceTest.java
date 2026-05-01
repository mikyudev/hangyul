package com.ssafy.k14f207.backend.records;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordPreviewTemplateServiceTest {

    private final CareRecordPreviewTemplateService service =
            new CareRecordPreviewTemplateService(new ObjectMapper());

    @Test
    @DisplayName("preview message excludes resident status fields and keeps respectful connected tone")
    void buildPreviewMessage_formatsTemplate() {
        String json = """
                {
                  "resident": {
                    "name": "홍길동",
                    "facilityName": "시트시설명",
                    "status": {
                      "independent": false,
                      "semiBedridden": true
                    },
                    "condition": {
                      "dementia": true,
                      "stroke": false,
                      "hypertension": null
                    },
                    "assistiveDevices": {
                      "diaper": true,
                      "dentures": false
                    }
                  },
                  "sections": {
                    "physicalSupport": {
                      "specialNote": "식사 보조가 필요했습니다.",
                      "mealAmount": "점심 3/4 섭취",
                      "toiletSupport": "화장실 유도 2회",
                      "writer": "요양보호사A"
                    },
                    "cognitiveCommunication": {
                      "specialNote": "의사소통 반응이 평소보다 느렸습니다.",
                      "communicationMemo": "질문에 천천히 답변했습니다.",
                      "writer": "요양보호사B"
                    },
                    "healthNursing": {
                      "specialNote": "수면 패턴 변화가 있었습니다.",
                      "bloodPressureTemperature": "132/82 / 36.6",
                      "writer": "요양보호사C"
                    },
                    "functionalRecovery": {
                      "specialNote": "오후에는 스트레칭 20분에 참여했습니다.",
                      "activityNote": "보행 훈련 10분 완료",
                      "writer": "요양보호사D"
                    }
                  },
                  "inOuting": "외출 없음"
                }
                """;

        String message = service.buildPreviewMessage(json, "홍길동", "김보호자", "행복요양원");

        assertThat(message).contains("김보호자님, 오늘 홍길동 어르신의 케어 내용입니다.");
        assertThat(message).doesNotContain("자립");
        assertThat(message).doesNotContain("준와상");
        assertThat(message).doesNotContain("와상");
        assertThat(message).doesNotContain("치매");
        assertThat(message).doesNotContain("중풍");
        assertThat(message).doesNotContain("고혈압");
        assertThat(message).doesNotContain("당뇨");
        assertThat(message).doesNotContain("관절염");
        assertThat(message).doesNotContain("기타");
        assertThat(message).doesNotContain("기관지 절개관");
        assertThat(message).doesNotContain("틀니");
        assertThat(message).doesNotContain("비위관");
        assertThat(message).doesNotContain("유치 도뇨관");
        assertThat(message).doesNotContain("방광루");
        assertThat(message).doesNotContain("요루");
        assertThat(message).doesNotContain("장루");
        assertThat(message).doesNotContain("기저귀");
        assertThat(message).doesNotContain("욕창");
        assertThat(message).doesNotContain("욕창 방지 보조기구");
        assertThat(message).doesNotContain("요양보호사");
        assertThat(message).contains("수면 패턴 변화가 있었습니다. 의사소통 반응이 평소보다 느렸습니다.");
        assertThat(message).contains("식사 보조가 필요했습니다. 오후에는 스트레칭 20분에 참여했습니다.");
        assertThat(message).contains("혈압은 132/82");
        assertThat(message).contains("체온은 36.6");
        assertThat(message).doesNotContain("132/82 / 36.6");
        assertThat(message).contains("질문에 천천히 답변했습니다.");
        assertThat(message).contains("점심 3/4 섭취");
        assertThat(message).contains("화장실 유도 2회");
        assertThat(message).contains("보행 훈련 10분 완료");
        assertThat(message).contains("\n\n행복요양원\n\n※ 본 메시지는 보호자님께서 수신 동의하신 어르신의 일일 케어 알림으로, 매일 1회 발송됩니다.");
        assertThat(message).doesNotContain("드림");
        assertThat(message).doesNotContain("기록했습니다");
        assertThat(message).doesNotContain("이동 도움");
        assertThat(message).contains("요약:");
        assertThat(message).contains("특이사항:");
    }

    @Test
    @DisplayName("slash-only blood pressure/temperature is treated as empty")
    void buildPreviewMessage_ignoresSlashOnlyBloodPressureTemperature() {
        String json = """
                {
                  "resident": {
                    "name": "홍길동",
                    "condition": {},
                    "assistiveDevices": {}
                  },
                  "sections": {
                    "healthNursing": {
                      "specialNote": "",
                      "bloodPressureTemperature": " / "
                    },
                    "cognitiveCommunication": {
                      "specialNote": ""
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

        String message = service.buildPreviewMessage(json, "홍길동", null, null);

        assertThat(message).doesNotContain(" / ");
        assertThat(message).contains("요약: 건강·간호 영역은 오늘 전반적으로 안정적으로 지내셨습니다.");
        assertThat(message).contains("특이사항: 오늘 특이하게 전달드릴 내용은 없었습니다.");
    }

    @Test
    @DisplayName("blood pressure/temperature uses the last slash as delimiter")
    void buildPreviewMessage_splitsBloodPressureTemperatureByLastSlash() {
        String json = """
                {
                  "resident": {
                    "name": "홍길동",
                    "condition": {},
                    "assistiveDevices": {}
                  },
                  "sections": {
                    "healthNursing": {
                      "specialNote": "",
                      "bloodPressureTemperature": "120/78 / 36.4"
                    },
                    "cognitiveCommunication": {
                      "specialNote": ""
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

        String message = service.buildPreviewMessage(json, "홍길동", null, null);

        assertThat(message).contains("혈압은 120/78");
        assertThat(message).contains("체온은 36.4");
    }

    @Test
    @DisplayName("preview message falls back to neutral text when optional data is missing")
    void buildPreviewMessage_usesFallbackSentences() {
        String json = """
                {
                  "resident": {
                    "name": "홍길동",
                    "condition": {},
                    "assistiveDevices": {}
                  },
                  "sections": {
                    "physicalSupport": {
                      "specialNote": ""
                    },
                    "cognitiveCommunication": {
                      "specialNote": ""
                    },
                    "healthNursing": {
                      "specialNote": ""
                    },
                    "functionalRecovery": {
                      "specialNote": ""
                    }
                  }
                }
                """;

        String message = service.buildPreviewMessage(json, "홍길동", null, null);

        assertThat(message).contains("보호자님, 오늘 홍길동 어르신의 케어 내용입니다.");
        assertThat(message).contains("요약: 건강·간호 영역은 오늘 전반적으로 안정적으로 지내셨습니다.");
        assertThat(message).contains("요약: 식사·신체활동은 당일 상태에 맞춰 무리 없이 진행해드렸습니다.");
        assertThat(message).contains("특이사항: 오늘 특이하게 전달드릴 내용은 없었습니다.");
        assertThat(message).contains("\n\n시설\n\n※ 본 메시지는 보호자님께서 수신 동의하신 어르신의 일일 케어 알림으로, 매일 1회 발송됩니다.");
    }

    @Test
    @DisplayName("non json current text is returned as-is")
    void buildPreviewMessage_returnsRawTextWhenNotJson() {
        String message = service.buildPreviewMessage("  manual text  ", "홍길동", "김보호자", "행복요양원");
        assertThat(message).isEqualTo("manual text");
    }
}
