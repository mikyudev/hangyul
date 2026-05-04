package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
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
public class ResidentBaseWorkbookParser {

    private static final int DATA_START_ROW = 5;
    private static final Pattern DATE_PATTERN = Pattern.compile("(\\d{4})[./-](\\d{1,2})[./-](\\d{1,2})");

    private final DataFormatter dataFormatter = new DataFormatter();

    public ResidentBaseParseResult parse(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getNumberOfSheets() > 0 ? workbook.getSheetAt(0) : null;
            if (sheet == null) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "어르신 업로드 파일에 시트가 없습니다.");
            }

            List<ResidentBaseParsedRow> rows = new ArrayList<>();
            int skippedRowCount = 0;

            for (int rowIndex = DATA_START_ROW; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
                Row row = sheet.getRow(rowIndex);
                if (row == null) {
                    continue;
                }

                String residentName = normalize(cellText(row, 1));
                String birthText = normalize(cellText(row, 3));
                String room = normalize(cellText(row, 7));
                String admittedText = normalize(cellText(row, 8));
                String dischargedText = normalize(cellText(row, 9));

                boolean blankRow = residentName.isBlank()
                        && birthText.isBlank()
                        && room.isBlank()
                        && admittedText.isBlank()
                        && dischargedText.isBlank();

                if (blankRow) {
                    skippedRowCount++;
                    continue;
                }

                int excelRowNumber = rowIndex + 1;
                if (residentName.isBlank()) {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST, "어르신명이 누락되었습니다. row=" + excelRowNumber);
                }

                LocalDate admittedAt = parseDate(admittedText, excelRowNumber, "입소일", true);
                LocalDate birthDate = parseDate(birthText, excelRowNumber, "생년월일", false);
                LocalDate dischargedAt = parseDate(dischargedText, excelRowNumber, "퇴소일", false);

                rows.add(new ResidentBaseParsedRow(
                        excelRowNumber,
                        residentName,
                        birthDate,
                        room.isBlank() ? null : room,
                        admittedAt,
                        dischargedAt
                ));
            }

            if (rows.isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 가능한 어르신 데이터가 없습니다.");
            }

            return new ResidentBaseParseResult(rows, skippedRowCount);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "어르신 파일 파싱에 실패했습니다.");
        }
    }

    private LocalDate parseDate(String raw, int rowNumber, String label, boolean required) {
        if (raw == null || raw.isBlank()) {
            if (required) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, label + "이 누락되었습니다. row=" + rowNumber);
            }
            return null;
        }

        Matcher matcher = DATE_PATTERN.matcher(raw);
        if (!matcher.find()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, label + " 형식이 올바르지 않습니다. row=" + rowNumber);
        }

        String iso = String.format("%s-%02d-%02d", matcher.group(1), Integer.parseInt(matcher.group(2)), Integer.parseInt(matcher.group(3)));
        try {
            return LocalDate.parse(iso);
        } catch (DateTimeParseException e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, label + " 형식이 올바르지 않습니다. row=" + rowNumber);
        }
    }

    private String cellText(Row row, int columnIndex) {
        if (row.getCell(columnIndex) == null) {
            return "";
        }
        return dataFormatter.formatCellValue(row.getCell(columnIndex));
    }

    private String normalize(String input) {
        if (input == null) {
            return "";
        }
        return input.replace('\n', ' ').trim();
    }

    public record ResidentBaseParseResult(
            List<ResidentBaseParsedRow> rows,
            int skippedRowCount
    ) {
    }

    public record ResidentBaseParsedRow(
            int excelRowNumber,
            String residentName,
            LocalDate birthDate,
            String room,
            LocalDate admittedAt,
            LocalDate dischargedAt
    ) {
    }
}

