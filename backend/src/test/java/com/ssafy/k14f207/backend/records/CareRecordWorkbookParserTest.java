package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.service.CareRecordParsedSheet;
import com.ssafy.k14f207.backend.records.service.CareRecordWorkbookParser;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CareRecordWorkbookParserTest {

    private final CareRecordWorkbookParser parser = new CareRecordWorkbookParser();

    @Test
    @DisplayName("parser keeps all section keys even when values are blank")
    void parse_keepsAllSectionKeys() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "health-test.xls",
                "application/vnd.ms-excel",
                buildWorkbookBytes()
        );

        List<CareRecordParsedSheet> result = parser.parse(file);

        assertThat(result).hasSize(1);
        Map<String, Object> rawData = result.get(0).rawData();
        Map<String, Object> sections = castMap(rawData.get("sections"));

        Map<String, Object> physical = castMap(sections.get("physicalSupport"));
        assertThat(physical).containsKeys(
                "hygieneSupport",
                "bathingSupport",
                "breakfastMealAmount",
                "lunchMealAmount",
                "dinnerMealAmount",
                "mealAmount",
                "repositioning",
                "toiletSupport",
                "mobilitySupport",
                "walkCompanion",
                "outingCompanion",
                "specialNote",
                "writer"
        );
        assertThat(physical.get("hygieneSupport")).isEqualTo(true);
        assertThat(physical.get("bathingSupport")).isEqualTo(false);
        assertThat(physical.get("lunchMealAmount")).isEqualTo("");
        assertThat(physical.get("walkCompanion")).isEqualTo(true);
        assertThat(physical.get("outingCompanion")).isEqualTo(false);

        Map<String, Object> cognitive = castMap(sections.get("cognitiveCommunication"));
        assertThat(cognitive).containsKeys(
                "cognitiveSupport",
                "communicationSupport",
                "communicationMemo",
                "specialNote",
                "writer"
        );
        assertThat(cognitive.get("cognitiveSupport")).isEqualTo(true);
        assertThat(cognitive.get("communicationSupport")).isEqualTo(false);
        assertThat(cognitive.get("communicationMemo")).isEqualTo("");

        Map<String, Object> health = castMap(sections.get("healthNursing"));
        assertThat(health).containsKeys(
                "bloodPressureTemperature",
                "healthManagement",
                "nursingManagement",
                "emergencyService",
                "specialNote",
                "writer"
        );
        assertThat(health.get("bloodPressureTemperature")).isEqualTo("120/78 / 36.4");
        assertThat(health.get("healthManagement")).isEqualTo(true);
        assertThat(health.get("nursingManagement")).isEqualTo(false);
        assertThat(health.get("emergencyService")).isNull();

        Map<String, Object> functional = castMap(sections.get("functionalRecovery"));
        assertThat(functional).containsKeys(
                "programParticipation",
                "adlTraining",
                "cognitiveTraining",
                "physicalTherapy",
                "activityNote",
                "specialNote",
                "writer"
        );
        assertThat(functional.get("programParticipation")).isEqualTo("관절운동 20분");
        assertThat(functional.get("adlTraining")).isEqualTo(true);
        assertThat(functional.get("cognitiveTraining")).isEqualTo(false);
        assertThat(functional.get("physicalTherapy")).isEqualTo(true);
        assertThat(functional.get("activityNote")).isEqualTo("");
    }

    private byte[] buildWorkbookBytes() throws Exception {
        try (Workbook workbook = new HSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("report1");

            setCell(sheet, 3, 3, "홍길동");
            setCell(sheet, 3, 9, "1950.01.01");
            setCell(sheet, 3, 17, "3등급");
            setCell(sheet, 3, 24, "L123456789");
            setCell(sheet, 3, 31, "101호");
            setCell(sheet, 4, 6, "테스트요양원");
            setCell(sheet, 4, 28, "12345678901");

            setCell(sheet, 6, 4, "■ 자립 □ 준와상 □ 와상");
            setCell(sheet, 6, 15, "■ 치매 □ 중풍 □ 고혈압");
            setCell(sheet, 7, 4, "■ 틀니 □ 기저귀");

            setCell(sheet, 9, 0, "(2026)");
            setCell(sheet, 9, 18, "4/30");

            setCell(sheet, 10, 18, "■");
            setCell(sheet, 11, 18, "□");
            setCell(sheet, 12, 18, "아침죽 2/3");
            setCell(sheet, 13, 18, "");
            setCell(sheet, 14, 18, "저녁밥 1/2");
            setCell(sheet, 15, 18, "■");
            setCell(sheet, 16, 18, "대변 1회, 소변 4회");
            setCell(sheet, 17, 18, "□");
            setCell(sheet, 18, 18, "■산책 / □외출");
            setCell(sheet, 19, 18, "신체 특이사항");
            setCell(sheet, 20, 18, "요양보호사A");

            setCell(sheet, 21, 18, "■");
            setCell(sheet, 22, 18, "□");
            setCell(sheet, 23, 18, "인지 특이사항");
            setCell(sheet, 24, 18, "요양보호사B");

            setCell(sheet, 25, 18, "120/78 / 36.4");
            setCell(sheet, 26, 18, "■");
            setCell(sheet, 27, 18, "□");
            setCell(sheet, 28, 18, "");
            setCell(sheet, 29, 18, "건강 특이사항");
            setCell(sheet, 30, 18, "간호사C");

            setCell(sheet, 31, 18, "관절운동 20분");
            setCell(sheet, 32, 18, "■");
            setCell(sheet, 33, 18, "□");
            setCell(sheet, 34, 18, "■");
            setCell(sheet, 35, 18, "기능 특이사항");
            setCell(sheet, 36, 18, "치료사D");

            setCell(sheet, 37, 18, "외출 없음");

            workbook.write(output);
            return output.toByteArray();
        }
    }

    private void setCell(Sheet sheet, int rowIndex, int colIndex, String value) {
        Row row = sheet.getRow(rowIndex);
        if (row == null) {
            row = sheet.createRow(rowIndex);
        }
        row.createCell(colIndex).setCellValue(value);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(Object value) {
        return (Map<String, Object>) value;
    }
}
