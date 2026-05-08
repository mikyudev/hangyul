package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

@Component
public class MonthlyProgramWorkbookParser {

    private static final Pattern HEADER_MONTH_PATTERN = Pattern.compile("(\\d{4})\\s*년\\s*(\\d{1,2})\\s*월");
    private static final Pattern DAY_PREFIX_PATTERN = Pattern.compile("^\\s*(\\d{1,2})(?:\\s+|$)(.*)$");
    private static final Pattern PROGRAM_HEADER_PATTERN = Pattern.compile("^([^()\\s]+)\\(([^)]*)\\)\\s*(.*)$");
    private static final Pattern PROGRAM_TIME_PATTERN =
            Pattern.compile("^(\\d{1,2}:\\d{2})\\s*~\\s*(\\d{1,2}:\\d{2})\\s*\\((\\d+)분\\)(.*)$");

    private static final int WEEKDAY_ROW = 5;
    private static final int CALENDAR_START_ROW = 6;
    private static final int CALENDAR_END_ROW = 11;
    private static final int CALENDAR_COL_START = 0;
    private static final int CALENDAR_COL_END = 6;

    private final DataFormatter dataFormatter = new DataFormatter();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public MonthlyProgramParseResult parse(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getNumberOfSheets() > 0 ? workbook.getSheetAt(0) : null;
            if (sheet == null) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "월간 프로그램 업로드 파일에 시트가 없습니다.");
            }

            LocalDate monthStartDate = resolveMonthStartDate(sheet);
            String targetPeriod = String.format("%04d-%02d", monthStartDate.getYear(), monthStartDate.getMonthValue());
            String facilityName = normalize(cellText(sheet, 2, 0));

            Map<Integer, DayCell> dayCells = parseDayCells(sheet, monthStartDate);
            int totalDays = monthStartDate.lengthOfMonth();

            ArrayNode daysNode = objectMapper.createArrayNode();
            int parsedProgramCount = 0;
            int emptyDayCount = 0;

            for (int day = 1; day <= totalDays; day++) {
                LocalDate date = monthStartDate.withDayOfMonth(day);
                DayCell dayCell = dayCells.get(day);

                ObjectNode dayNode = objectMapper.createObjectNode();
                dayNode.put("date", date.toString());
                dayNode.put("dayOfWeek", date.getDayOfWeek().name());

                ArrayNode programsNode = objectMapper.createArrayNode();
                if (dayCell != null) {
                    for (ProgramEntry entry : dayCell.programs()) {
                        ObjectNode programNode = objectMapper.createObjectNode();
                        putNullableText(programNode, "category", entry.category());
                        putNullableText(programNode, "groupName", entry.groupName());
                        putNullableText(programNode, "title", entry.title());
                        putNullableText(programNode, "startTime", entry.startTime());
                        putNullableText(programNode, "endTime", entry.endTime());
                        if (entry.durationMinutes() != null) {
                            programNode.put("durationMinutes", entry.durationMinutes());
                        } else {
                            programNode.putNull("durationMinutes");
                        }
                        programNode.put("externalInstructor", entry.externalInstructor());
                        programNode.put("volunteer", entry.volunteer());
                        putNullableText(programNode, "rawText", entry.rawText());
                        programsNode.add(programNode);
                    }
                    dayNode.put("rawCellText", dayCell.rawCellText());
                } else {
                    dayNode.putNull("rawCellText");
                }

                if (programsNode.isEmpty()) {
                    emptyDayCount++;
                } else {
                    parsedProgramCount += programsNode.size();
                }

                dayNode.set("programs", programsNode);
                daysNode.add(dayNode);
            }

            ObjectNode rawDataNode = objectMapper.createObjectNode();
            rawDataNode.put("year", monthStartDate.getYear());
            rawDataNode.put("month", monthStartDate.getMonthValue());
            rawDataNode.put("monthStartDate", monthStartDate.toString());
            rawDataNode.put("facilityName", facilityName);
            rawDataNode.put("sourceType", "MONTHLY_PROGRAM_EXCEL");
            rawDataNode.set("days", daysNode);

            return new MonthlyProgramParseResult(
                    monthStartDate,
                    targetPeriod,
                    objectMapper.writeValueAsString(rawDataNode),
                    totalDays,
                    parsedProgramCount,
                    emptyDayCount
            );
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "월간 프로그램 엑셀 파싱에 실패했습니다.");
        }
    }

    private LocalDate resolveMonthStartDate(Sheet sheet) {
        for (int row = 0; row <= WEEKDAY_ROW; row++) {
            String text = normalize(cellText(sheet, row, 0));
            Matcher matcher = HEADER_MONTH_PATTERN.matcher(text);
            if (matcher.find()) {
                int year = Integer.parseInt(matcher.group(1));
                int month = Integer.parseInt(matcher.group(2));
                return LocalDate.of(year, month, 1);
            }
        }
        throw new BusinessException(ErrorCode.INVALID_REQUEST, "월/연도 정보를 파일에서 찾을 수 없습니다.");
    }

    private Map<Integer, DayCell> parseDayCells(Sheet sheet, LocalDate monthStartDate) {
        Map<Integer, DayCell> dayCellMap = new LinkedHashMap<>();

        for (int row = CALENDAR_START_ROW; row <= CALENDAR_END_ROW; row++) {
            for (int col = CALENDAR_COL_START; col <= CALENDAR_COL_END; col++) {
                String cellValue = normalize(cellText(sheet, row, col));
                if (cellValue.isBlank()) {
                    continue;
                }

                DayCell parsedCell = parseDayCell(cellValue, monthStartDate);
                if (parsedCell == null) {
                    continue;
                }
                dayCellMap.put(parsedCell.day(), parsedCell);
            }
        }
        return dayCellMap;
    }

    private DayCell parseDayCell(String cellValue, LocalDate monthStartDate) {
        List<String> lines = cellValue.lines()
                .map(this::normalize)
                .filter(line -> !line.isBlank())
                .toList();
        if (lines.isEmpty()) {
            return null;
        }

        Matcher dayMatcher = DAY_PREFIX_PATTERN.matcher(lines.get(0));
        if (!dayMatcher.find()) {
            return null;
        }

        int day = Integer.parseInt(dayMatcher.group(1));
        if (day < 1 || day > monthStartDate.lengthOfMonth()) {
            return null;
        }

        java.util.ArrayList<String> payloadLines = new java.util.ArrayList<>();
        String firstResidual = normalize(dayMatcher.group(2));
        if (!firstResidual.isBlank()) {
            payloadLines.add(firstResidual);
        }
        for (int i = 1; i < lines.size(); i++) {
            payloadLines.add(lines.get(i));
        }

        List<ProgramEntry> programs = parsePrograms(payloadLines);
        return new DayCell(day, cellValue, programs);
    }

    private List<ProgramEntry> parsePrograms(List<String> lines) {
        java.util.ArrayList<ProgramEntry> programs = new java.util.ArrayList<>();
        ProgramEntryBuilder current = null;

        for (String line : lines) {
            Matcher timeMatcher = PROGRAM_TIME_PATTERN.matcher(line);
            if (timeMatcher.find()) {
                if (current == null) {
                    current = ProgramEntryBuilder.fromHeader(line);
                }
                String tail = normalize(timeMatcher.group(4));
                current.startTime = timeMatcher.group(1);
                current.endTime = timeMatcher.group(2);
                current.durationMinutes = Integer.parseInt(timeMatcher.group(3));
                current.externalInstructor = tail.contains("(외)");
                current.volunteer = tail.contains("(자)");
                current.rawText = current.rawText + "\n" + line;
                programs.add(current.build());
                current = null;
                continue;
            }

            if (current != null) {
                programs.add(current.build());
            }
            current = ProgramEntryBuilder.fromHeader(line);
        }

        if (current != null) {
            programs.add(current.build());
        }
        return programs;
    }

    private String cellText(Sheet sheet, int rowIndex, int colIndex) {
        Row row = sheet.getRow(rowIndex);
        if (row == null || row.getCell(colIndex) == null) {
            return "";
        }
        return dataFormatter.formatCellValue(row.getCell(colIndex));
    }

    private String normalize(String text) {
        if (text == null) {
            return "";
        }
        return text.replace('\r', ' ').trim();
    }

    private void putNullableText(ObjectNode node, String key, String value) {
        if (value == null || value.isBlank()) {
            node.putNull(key);
            return;
        }
        node.put(key, value);
    }

    public record MonthlyProgramParseResult(
            LocalDate monthStartDate,
            String targetPeriod,
            String rawData,
            int totalDays,
            int parsedProgramCount,
            int emptyDayCount
    ) {
    }

    private record DayCell(
            int day,
            String rawCellText,
            List<ProgramEntry> programs
    ) {
    }

    private record ProgramEntry(
            String category,
            String groupName,
            String title,
            String startTime,
            String endTime,
            Integer durationMinutes,
            boolean externalInstructor,
            boolean volunteer,
            String rawText
    ) {
    }

    private static final class ProgramEntryBuilder {
        private String category;
        private String groupName;
        private String title;
        private String startTime;
        private String endTime;
        private Integer durationMinutes;
        private boolean externalInstructor;
        private boolean volunteer;
        private String rawText;

        private static ProgramEntryBuilder fromHeader(String line) {
            ProgramEntryBuilder builder = new ProgramEntryBuilder();
            builder.rawText = line;
            Matcher matcher = PROGRAM_HEADER_PATTERN.matcher(line);
            if (matcher.find()) {
                builder.category = normalizeStatic(matcher.group(1));
                builder.groupName = normalizeStatic(matcher.group(2));
                builder.title = normalizeStatic(matcher.group(3));
            } else {
                builder.title = line;
            }
            return builder;
        }

        private ProgramEntry build() {
            return new ProgramEntry(
                    category,
                    groupName,
                    title,
                    startTime,
                    endTime,
                    durationMinutes,
                    externalInstructor,
                    volunteer,
                    rawText
            );
        }

        private static String normalizeStatic(String text) {
            if (text == null) {
                return null;
            }
            String trimmed = text.trim();
            return trimmed.isBlank() ? null : trimmed;
        }
    }
}

