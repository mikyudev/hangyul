package com.ssafy.k14f207.backend.records.service;

import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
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
public class GuardianBaseWorkbookParser {

    private static final int DATA_START_ROW = 6;
    private static final Pattern DATE_PATTERN = Pattern.compile("(\\d{4})[./-](\\d{1,2})[./-](\\d{1,2})");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^0\\d{9,10}$");

    private final DataFormatter dataFormatter = new DataFormatter();

    public GuardianBaseParseResult parse(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            Sheet sheet = workbook.getNumberOfSheets() > 0 ? workbook.getSheetAt(0) : null;
            if (sheet == null) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "보호자 업로드 파일에 시트가 없습니다.");
            }

            List<GuardianBaseParsedRow> rows = new ArrayList<>();
            int totalGuardianSlots = 0;
            int skippedGuardianSlotCount = 0;

            for (int rowIndex = DATA_START_ROW; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
                Row row = sheet.getRow(rowIndex);
                if (row == null) {
                    continue;
                }

                int excelRowNumber = rowIndex + 1;
                String residentName = normalize(cellText(row, 1));
                String residentBirthText = normalize(cellText(row, 3));
                LocalDate residentBirthDate = parseDate(residentBirthText, excelRowNumber, "수급자 생년월일", false);

                List<GuardianSlot> slots = new ArrayList<>();

                ParseSlotResult primary = parseSlot(row, excelRowNumber, 1, 6, 7, 8);
                ParseSlotResult additional1 = parseSlot(row, excelRowNumber, 2, 9, 10, 11);
                ParseSlotResult additional2 = parseSlot(row, excelRowNumber, 3, 12, 13, 14);

                totalGuardianSlots += primary.totalSlotCount() + additional1.totalSlotCount() + additional2.totalSlotCount();
                skippedGuardianSlotCount += primary.skippedSlotCount() + additional1.skippedSlotCount() + additional2.skippedSlotCount();

                primary.slot().ifPresent(slots::add);
                additional1.slot().ifPresent(slots::add);
                additional2.slot().ifPresent(slots::add);

                boolean emptyRow = residentName.isBlank() && slots.isEmpty();
                if (emptyRow) {
                    continue;
                }

                if (residentName.isBlank()) {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST, "수급자명이 누락되었습니다. row=" + excelRowNumber);
                }

                rows.add(new GuardianBaseParsedRow(excelRowNumber, residentName, residentBirthDate, slots));
            }

            if (rows.isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "업로드 가능한 보호자 데이터가 없습니다.");
            }

            return new GuardianBaseParseResult(rows, totalGuardianSlots, skippedGuardianSlotCount);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "보호자 파일 파싱에 실패했습니다.");
        }
    }

    private ParseSlotResult parseSlot(
            Row row,
            int excelRowNumber,
            int slotNumber,
            int nameColumn,
            int relationshipColumn,
            int phoneColumn
    ) {
        String guardianName = normalize(cellText(row, nameColumn));
        String relationship = normalize(cellText(row, relationshipColumn));
        String rawPhone = normalize(cellText(row, phoneColumn));
        String normalizedPhone = PhoneNumbers.normalizeKorean(rawPhone);

        boolean emptySlot = guardianName.isBlank() && relationship.isBlank() && rawPhone.isBlank();
        if (emptySlot) {
            return new ParseSlotResult(Optional.empty(), 0, 0);
        }

        if (guardianName.isBlank() || normalizedPhone == null || !PHONE_PATTERN.matcher(normalizedPhone).matches()) {
            return new ParseSlotResult(Optional.empty(), 0, 1);
        }

        GuardianSlot slot = new GuardianSlot(
                slotNumber,
                guardianName,
                relationship.isBlank() ? null : relationship,
                normalizedPhone
        );
        return new ParseSlotResult(Optional.of(slot), 1, 0);
    }

    private LocalDate parseDate(String raw, int rowNumber, String label, boolean required) {
        if (raw == null || raw.isBlank()) {
            if (required) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, label + "이(가) 누락되었습니다. row=" + rowNumber);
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

    private record ParseSlotResult(
            Optional<GuardianSlot> slot,
            int totalSlotCount,
            int skippedSlotCount
    ) {
    }

    public record GuardianBaseParseResult(
            List<GuardianBaseParsedRow> rows,
            int totalGuardianSlots,
            int skippedGuardianSlotCount
    ) {
    }

    public record GuardianBaseParsedRow(
            int excelRowNumber,
            String residentName,
            LocalDate residentBirthDate,
            List<GuardianSlot> slots
    ) {
    }

    public record GuardianSlot(
            int slotNumber,
            String guardianName,
            String relationship,
            String phone
    ) {
    }
}
