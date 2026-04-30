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
        resident.put("status", normalize(cellText(sheet, 6, 4)));
        resident.put("condition", normalize(cellText(sheet, 6, 15)));
        resident.put("assistiveDevices", normalize(cellText(sheet, 7, 4)));
        return resident;
    }

    private Map<String, Object> buildSectionBlock(Sheet sheet) {
        Map<String, Object> sections = new LinkedHashMap<>();
        sections.put("physicalSupport", buildSubSection(sheet, 19, 20));
        sections.put("cognitiveCommunication", buildSubSection(sheet, 23, 24));
        sections.put("healthNursing", buildSubSection(sheet, 29, 30));
        sections.put("functionalRecovery", buildSubSection(sheet, 35, 36));
        return sections;
    }

    private Map<String, Object> buildSubSection(Sheet sheet, int specialNoteRow, int writerRow) {
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("specialNote", normalize(cellText(sheet, specialNoteRow, 18)));
        section.put("writer", normalize(cellText(sheet, writerRow, 18)));
        return section;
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

