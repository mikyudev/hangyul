package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

@Component
public class CareRecordWorkbookParser {

    private static final Pattern YEAR_PATTERN = Pattern.compile("\\((\\d{4})\\)");
    private static final Pattern MONTH_DAY_PATTERN = Pattern.compile("(\\d{1,2})\\s*/\\s*(\\d{1,2})");
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd", Locale.KOREA);
    private static final Set<Character> CHECKED_MARKERS = Set.of(
            '■', '☑', '✓', '✔', '●', '◆', '▣', '◼', 'V', 'v', 'O', 'o'
    );
    private static final Set<Character> UNCHECKED_MARKERS = Set.of('□', '☐');
    private static final String MARKER_PATTERN = "[■☑✓✔●◆▣◼VvOo□☐]";
    private final CheckboxFieldNormalizer checkboxFieldNormalizer = new CheckboxFieldNormalizer();

    public List<CareRecordParsedSheet> parse(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            List<CareRecordParsedSheet> parsedSheets = new ArrayList<>();
            for (int i = 0; i < workbook.getNumberOfSheets(); i++) {
                Sheet sheet = workbook.getSheetAt(i);
                parsedSheets.add(parseSheet(sheet, i));
            }
            if (parsedSheets.isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 파일에 시트가 없습니다.");
            }
            return parsedSheets;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "엑셀 파싱에 실패했습니다.");
        }
    }

    private CareRecordParsedSheet parseSheet(Sheet sheet, int sheetIndex) {
        String residentName = normalize(cellText(sheet, 3, 3));
        if (residentName.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "수급자명이 비어 있습니다. sheet=" + sheet.getSheetName());
        }

        String yearCell = cellText(sheet, 9, 0);
        String monthDayCell = cellText(sheet, 9, 18);
        LocalDate recordDate = parseRecordDate(yearCell, monthDayCell, sheet.getSheetName());

        Map<String, Object> root = new LinkedHashMap<>();
        root.put("sheetIndex", sheetIndex);
        root.put("sheetName", sheet.getSheetName());
        root.put("resident", buildResidentBlock(sheet, residentName));
        root.put("recordDate", recordDate.format(DATE_FORMATTER));
        root.put("sections", buildSectionBlock(sheet));
        root.put("inOuting", normalize(cellText(sheet, 37, 18)));

        return new CareRecordParsedSheet(
                sheetIndex,
                sheet.getSheetName(),
                residentName,
                recordDate,
                root
        );
    }

    private Map<String, Object> buildResidentBlock(Sheet sheet, String residentName) {
        Map<String, Object> resident = new LinkedHashMap<>();
        resident.put("name", residentName);
        resident.put("birthDate", normalize(cellText(sheet, 3, 9)));
        resident.put("careGrade", normalize(cellText(sheet, 3, 17)));
        resident.put("careNumber", normalize(cellText(sheet, 3, 24)));
        resident.put("room", normalize(cellText(sheet, 3, 31)));
        resident.put("facilityName", normalize(cellText(sheet, 4, 6)));
        resident.put("facilityCode", normalize(cellText(sheet, 4, 28)));
        resident.put("status", checkboxFieldNormalizer.normalizeStatus(normalize(cellText(sheet, 6, 4))));
        resident.put("condition", checkboxFieldNormalizer.normalizeCondition(normalize(cellText(sheet, 6, 15))));
        resident.put("assistiveDevices", checkboxFieldNormalizer.normalizeAssistiveDevices(normalize(cellText(sheet, 7, 4))));
        return resident;
    }

    private Map<String, Object> buildSectionBlock(Sheet sheet) {
        Map<String, Object> sections = new LinkedHashMap<>();
        sections.put("physicalSupport", buildPhysicalSupportSection(sheet));
        sections.put("cognitiveCommunication", buildCognitiveCommunicationSection(sheet));
        sections.put("healthNursing", buildHealthNursingSection(sheet));
        sections.put("functionalRecovery", buildFunctionalRecoverySection(sheet));
        return sections;
    }

    private Map<String, Object> buildPhysicalSupportSection(Sheet sheet) {
        Map<String, Object> section = new LinkedHashMap<>();
        String breakfastMealAmount = normalize(cellText(sheet, 12, 18));
        String lunchMealAmount = normalize(cellText(sheet, 13, 18));
        String dinnerMealAmount = normalize(cellText(sheet, 14, 18));

        section.put("hygieneSupport", parseCheckboxValue(cellText(sheet, 10, 18)));
        section.put("bathingSupport", parseCheckboxValue(cellText(sheet, 11, 18)));
        section.put("breakfastMealAmount", breakfastMealAmount);
        section.put("lunchMealAmount", lunchMealAmount);
        section.put("dinnerMealAmount", dinnerMealAmount);
        section.put("mealAmount", joinNonBlank(" / ", breakfastMealAmount, lunchMealAmount, dinnerMealAmount));
        section.put("repositioning", parseCheckboxValue(cellText(sheet, 15, 18)));
        section.put("toiletSupport", normalize(cellText(sheet, 16, 18)));
        section.put("mobilitySupport", parseCheckboxValue(cellText(sheet, 17, 18)));

        String walkOutingRaw = normalize(cellText(sheet, 18, 18));
        section.put("walkCompanion", parseLabeledCheckboxValue(walkOutingRaw, "산책"));
        section.put("outingCompanion", parseLabeledCheckboxValue(walkOutingRaw, "외출"));

        section.put("specialNote", normalize(cellText(sheet, 19, 18)));
        section.put("writer", normalize(cellText(sheet, 20, 18)));
        return section;
    }

    private Map<String, Object> buildCognitiveCommunicationSection(Sheet sheet) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("cognitiveSupport", parseCheckboxValue(cellText(sheet, 21, 18)));
        section.put("communicationSupport", parseCheckboxValue(cellText(sheet, 22, 18)));
        section.put("communicationMemo", "");
        section.put("specialNote", normalize(cellText(sheet, 23, 18)));
        section.put("writer", normalize(cellText(sheet, 24, 18)));
        return section;
    }

    private Map<String, Object> buildHealthNursingSection(Sheet sheet) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("bloodPressureTemperature", normalize(cellText(sheet, 25, 18)));
        section.put("healthManagement", parseCheckboxValue(cellText(sheet, 26, 18)));
        section.put("nursingManagement", parseCheckboxValue(cellText(sheet, 27, 18)));
        section.put("emergencyService", parseCheckboxValue(cellText(sheet, 28, 18)));
        section.put("specialNote", normalize(cellText(sheet, 29, 18)));
        section.put("writer", normalize(cellText(sheet, 30, 18)));
        return section;
    }

    private Map<String, Object> buildFunctionalRecoverySection(Sheet sheet) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("programParticipation", normalize(cellText(sheet, 31, 18)));
        section.put("adlTraining", parseCheckboxValue(cellText(sheet, 32, 18)));
        section.put("cognitiveTraining", parseCheckboxValue(cellText(sheet, 33, 18)));
        section.put("physicalTherapy", parseCheckboxValue(cellText(sheet, 34, 18)));
        section.put("activityNote", "");
        section.put("specialNote", normalize(cellText(sheet, 35, 18)));
        section.put("writer", normalize(cellText(sheet, 36, 18)));
        return section;
    }

    private Boolean parseCheckboxValue(String rawValue) {
        String raw = rawValue == null ? "" : rawValue;
        for (int i = 0; i < raw.length(); i++) {
            char marker = raw.charAt(i);
            if (CHECKED_MARKERS.contains(marker)) {
                return true;
            }
            if (UNCHECKED_MARKERS.contains(marker)) {
                return false;
            }
        }
        return null;
    }

    private Boolean parseLabeledCheckboxValue(String rawValue, String label) {
        String raw = rawValue == null ? "" : rawValue;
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

    private String joinNonBlank(String delimiter, String... values) {
        List<String> nonBlank = new ArrayList<>();
        for (String value : values) {
            String normalized = normalize(value);
            if (!normalized.isBlank()) {
                nonBlank.add(normalized);
            }
        }
        return String.join(delimiter, nonBlank);
    }

    private LocalDate parseRecordDate(String yearCell, String monthDayCell, String sheetName) {
        Matcher yearMatcher = YEAR_PATTERN.matcher(yearCell);
        Matcher monthDayMatcher = MONTH_DAY_PATTERN.matcher(monthDayCell);
        if (!yearMatcher.find() || !monthDayMatcher.find()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "기록일을 파싱할 수 없습니다. sheet=" + sheetName);
        }

        int year = Integer.parseInt(yearMatcher.group(1));
        int month = Integer.parseInt(monthDayMatcher.group(1));
        int day = Integer.parseInt(monthDayMatcher.group(2));
        return LocalDate.of(year, month, day);
    }

    private String cellText(Sheet sheet, int rowIndex, int columnIndex) {
        Row row = sheet.getRow(rowIndex);
        if (row == null) {
            return "";
        }
        if (row.getCell(columnIndex) == null) {
            return "";
        }
        return row.getCell(columnIndex).toString();
    }

    private String normalize(String input) {
        if (input == null) {
            return "";
        }
        return input.replace('\n', ' ').trim();
    }
}
