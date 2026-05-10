package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.service.MonthlyProgramWorkbookParser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;

class MonthlyProgramWorkbookParserTest {

    private final MonthlyProgramWorkbookParser parser = new MonthlyProgramWorkbookParser();

    @Test
    @DisplayName("월간 프로그램 엑셀 파싱 성공")
    void parse_success() throws Exception {
        byte[] bytes = java.nio.file.Files.readAllBytes(
                java.nio.file.Paths.get("C:\\Users\\SSAFY\\Desktop\\F207\\S14P31F207\\docs\\program_month.xls")
        );
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "program_month.xls",
                "application/vnd.ms-excel",
                bytes
        );

        MonthlyProgramWorkbookParser.MonthlyProgramParseResult result = parser.parse(file);

        assertThat(result.monthStartDate()).isEqualTo(java.time.LocalDate.of(2026, 4, 1));
        assertThat(result.targetPeriod()).isEqualTo("2026-04");
        assertThat(result.totalDays()).isEqualTo(30);
        assertThat(result.parsedProgramCount()).isGreaterThan(0);
        assertThat(result.rawData()).contains("\"days\"");
    }
}

