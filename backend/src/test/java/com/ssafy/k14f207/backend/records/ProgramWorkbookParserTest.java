package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.service.ProgramWorkbookParser;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;

class ProgramWorkbookParserTest {

    private final ProgramWorkbookParser parser = new ProgramWorkbookParser();

    @Test
    @DisplayName("parse succeeds for single date workbook")
    void parse_success_singleDay() throws Exception {
        byte[] bytes = buildWorkbook(new String[]{"2026.04.01 (월) 14:00~15:00"});
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_a.xls",
                "application/vnd.ms-excel",
                bytes
        );

        ProgramWorkbookParser.ProgramParseResult result = parser.parse(file);

        assertThat(result.targetDate()).isEqualTo(LocalDate.of(2026, 4, 1));
        assertThat(result.targetPeriod()).isEqualTo("2026-04-01");
        assertThat(result.targetDates()).containsExactly(LocalDate.of(2026, 4, 1));
        assertThat(result.sheets()).hasSize(1);
    }

    @Test
    @DisplayName("parse succeeds for multi date workbook")
    void parse_success_multipleDays() throws Exception {
        byte[] bytes = buildWorkbook(new String[]{"2026.04.01 (월) 14:00~15:00", "2026.04.02 (화) 14:00~15:00"});
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_a.xls",
                "application/vnd.ms-excel",
                bytes
        );

        ProgramWorkbookParser.ProgramParseResult result = parser.parse(file);

        assertThat(result.sheets()).hasSize(2);
        assertThat(result.targetDates()).containsExactly(
                LocalDate.of(2026, 4, 1),
                LocalDate.of(2026, 4, 2)
        );
        assertThat(result.targetPeriod()).isEqualTo("2026-04-01~2026-04-02");
    }

    private byte[] buildWorkbook(String[] operateDateTimes) throws Exception {
        try (Workbook workbook = new HSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (int i = 0; i < operateDateTimes.length; i++) {
                Sheet sheet = workbook.createSheet("report" + (i + 1));
                sheet.createRow(2).createCell(0).setCellValue("프로그램 운영기록지");
                sheet.createRow(3).createCell(0).setCellValue("프로그램명");
                sheet.createRow(6).createCell(5).setCellValue("종이접기");
                sheet.getRow(6).createCell(21).setCellValue("인지A");
                sheet.createRow(7).createCell(5).setCellValue("[인지] 종이접기");
                sheet.createRow(8).createCell(5).setCellValue(operateDateTimes[i]);
                sheet.createRow(9).createCell(5).setCellValue("작성자");
                sheet.createRow(10).createCell(5).setCellValue("프로그램실");
                sheet.createRow(11).createCell(5).setCellValue("진행자");
                sheet.createRow(13).createCell(5).setCellValue("목표");
                sheet.createRow(14).createCell(5).setCellValue("진행");
                sheet.createRow(15).createCell(5).setCellValue("평가");
                sheet.createRow(26).createCell(1).setCellValue("성명");
                sheet.createRow(28).createCell(1).setCellValue("홍길동");
                sheet.getRow(28).createCell(3).setCellValue("O");
                sheet.getRow(28).createCell(4).setCellValue("O");
                sheet.getRow(28).createCell(8).setCellValue("O");
                sheet.getRow(28).createCell(12).setCellValue("O");
                sheet.getRow(28).createCell(17).setCellValue("특이사항");
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }
}
