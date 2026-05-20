package com.ssafy.k14f207.backend.records.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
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
public class ProgramWorkbookParser {

    private static final Pattern DATE_PATTERN = Pattern.compile("(\\d{4})\\.(\\d{2})\\.(\\d{2})");
    private static final DateTimeFormatter TARGET_PERIOD_FORMAT = DateTimeFormatter.ISO_LOCAL_DATE;

    private static final int TITLE_ROW = 2;
    private static final int TITLE_COL = 0;
    private static final int PROGRAM_NAME_ROW = 6;
    private static final int PROGRAM_TYPE_ROW = 7;
    private static final int OPERATED_AT_ROW = 8;
    private static final int WRITER_ROW = 9;
    private static final int PLACE_ROW = 10;
    private static final int LEADER_ROW = 11;
    private static final int GOAL_ROW = 13;
    private static final int PROCESS_ROW = 14;
    private static final int EVALUATION_ROW = 15;

    private static final int PARTICIPANT_NAME_COL = 1;

    private static final FormatSpec PROGRAM_A = new FormatSpec(
            5,
            21,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            5,
            28,
            3,
            4,
            6,
            7,
            8,
            9,
            10,
            12,
            13,
            16,
            17
    );

    private static final FormatSpec PROGRAM_B = new FormatSpec(
            4,
            17,
            4,
            4,
            4,
            4,
            4,
            4,
            4,
            4,
            25,
            2,
            3,
            5,
            6,
            7,
            8,
            9,
            11,
            12,
            14,
            15
    );

    private final DataFormatter dataFormatter = new DataFormatter();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ProgramParseResult parse(MultipartFile file, LocalDate selectedDate) {
        try (InputStream inputStream = file.getInputStream(); Workbook workbook = WorkbookFactory.create(inputStream)) {
            List<ProgramParsedSheet> parsedSheets = new ArrayList<>();
            LinkedHashSet<LocalDate> dateBucket = new LinkedHashSet<>();

            for (int i = 0; i < workbook.getNumberOfSheets(); i++) {
                Sheet sheet = workbook.getSheetAt(i);
                FormatSpec spec = detectSheetFormat(sheet);
                if (spec == null || !isProgramSheet(sheet)) {
                    continue;
                }

                ProgramParsedSheet parsedSheet = parseSheet(sheet, spec);
                if (!parsedSheet.targetDate().equals(selectedDate)) {
                    continue;
                }

                parsedSheets.add(parsedSheet);
                dateBucket.add(parsedSheet.targetDate());
            }

            if (parsedSheets.isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST, "선택한 날짜의 프로그램 운영기록 시트를 찾을 수 없습니다.");
            }

            List<LocalDate> targetDates = dateBucket.stream()
                    .sorted(Comparator.naturalOrder())
                    .toList();

            return new ProgramParseResult(
                    targetDates.getFirst(),
                    buildTargetPeriod(targetDates),
                    targetDates,
                    parsedSheets
            );
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "프로그램 운영기록 엑셀 파싱에 실패했습니다.");
        }
    }

    private boolean isProgramSheet(Sheet sheet) {
        String marker = normalize(cellText(sheet, TITLE_ROW, TITLE_COL));
        return marker.contains("프로그램 운영기록지");
    }

    private FormatSpec detectSheetFormat(Sheet sheet) {
        String bOperatedAt = normalize(cellText(sheet, OPERATED_AT_ROW, PROGRAM_B.operatedAtCol()));
        if (DATE_PATTERN.matcher(bOperatedAt).find()) {
            return PROGRAM_B;
        }

        String aOperatedAt = normalize(cellText(sheet, OPERATED_AT_ROW, PROGRAM_A.operatedAtCol()));
        if (DATE_PATTERN.matcher(aOperatedAt).find()) {
            return PROGRAM_A;
        }

        return null;
    }

    private ProgramParsedSheet parseSheet(Sheet sheet, FormatSpec spec) {
        String operatedAt = normalize(cellText(sheet, OPERATED_AT_ROW, spec.operatedAtCol()));
        LocalDate targetDate = parseTargetDate(operatedAt, sheet.getSheetName());

        String programName = normalize(cellText(sheet, PROGRAM_NAME_ROW, spec.programNameCol()));
        if (programName.isBlank()) {
            programName = normalize(cellText(sheet, 3, 0));
        }
        if (programName.isBlank()) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "프로그램명을 찾을 수 없습니다. sheet=" + sheet.getSheetName()
            );
        }

        String programGroup = normalize(cellText(sheet, PROGRAM_NAME_ROW, spec.programGroupCol()));
        String programType = normalize(cellText(sheet, PROGRAM_TYPE_ROW, spec.programTypeCol()));
        String writer = normalize(cellText(sheet, WRITER_ROW, spec.writerCol()));
        String place = normalize(cellText(sheet, PLACE_ROW, spec.placeCol()));
        String leader = normalize(cellText(sheet, LEADER_ROW, spec.leaderCol()));
        String goal = normalize(cellText(sheet, GOAL_ROW, spec.goalCol()));
        String process = normalize(cellText(sheet, PROCESS_ROW, spec.processCol()));
        String evaluation = normalize(cellText(sheet, EVALUATION_ROW, spec.evaluationCol()));

        List<ProgramParticipantParsedRow> participants = parseParticipants(sheet, spec);

        ObjectNode rawData = objectMapper.createObjectNode();
        rawData.put("sheetName", sheet.getSheetName());
        rawData.put("programName", programName);
        rawData.put("programGroup", programGroup);
        rawData.put("programType", programType);
        rawData.put("operatedAt", operatedAt);
        rawData.put("writer", writer);
        rawData.put("place", place);
        rawData.put("leader", leader);
        rawData.put("goal", goal);
        rawData.put("process", process);
        rawData.put("evaluation", evaluation);

        return new ProgramParsedSheet(
                sheet.getSheetName(),
                targetDate,
                programName,
                toNullable(programGroup),
                toNullable(programType),
                toNullable(operatedAt),
                toNullable(writer),
                toNullable(place),
                toNullable(leader),
                toNullable(goal),
                toNullable(process),
                toNullable(evaluation),
                rawData.toString(),
                participants
        );
    }

    private List<ProgramParticipantParsedRow> parseParticipants(Sheet sheet, FormatSpec spec) {
        List<ProgramParticipantParsedRow> participants = new ArrayList<>();
        int continuousEmptyRows = 0;

        for (int rowIndex = spec.participantStartRow(); rowIndex <= sheet.getLastRowNum(); rowIndex++) {
            Row row = sheet.getRow(rowIndex);
            if (row == null) {
                continuousEmptyRows++;
                if (continuousEmptyRows >= 5) {
                    break;
                }
                continue;
            }

            String rawResidentName = normalize(cellText(sheet, rowIndex, PARTICIPANT_NAME_COL));
            if (rawResidentName.isBlank()) {
                continuousEmptyRows++;
                if (continuousEmptyRows >= 5) {
                    break;
                }
                continue;
            }
            continuousEmptyRows = 0;

            String attendedText = normalize(cellText(sheet, rowIndex, spec.participantAttendedCol()));
            boolean attended = parseAttended(attendedText);

            String participationLevel = parseThreeLevel(
                    cellText(sheet, rowIndex, spec.participationHighCol()),
                    cellText(sheet, rowIndex, spec.participationMiddleCol()),
                    cellText(sheet, rowIndex, spec.participationLowCol())
            );
            String satisfactionLevel = parseThreeLevel(
                    cellText(sheet, rowIndex, spec.satisfactionHighCol()),
                    cellText(sheet, rowIndex, spec.satisfactionMiddleCol()),
                    cellText(sheet, rowIndex, spec.satisfactionLowCol())
            );
            String performanceLevel = parseThreeLevel(
                    cellText(sheet, rowIndex, spec.performanceHighCol()),
                    cellText(sheet, rowIndex, spec.performanceMiddleCol()),
                    cellText(sheet, rowIndex, spec.performanceLowCol())
            );
            String specialNote = normalize(cellText(sheet, rowIndex, spec.specialNoteCol()));

            ObjectNode rawData = objectMapper.createObjectNode();
            rawData.put("participationLevel", participationLevel);
            rawData.put("satisfactionLevel", satisfactionLevel);
            rawData.put("performanceLevel", performanceLevel);
            rawData.put("specialNote", specialNote);

            participants.add(new ProgramParticipantParsedRow(
                    rowIndex + 1,
                    rawResidentName,
                    attended,
                    toNullable(participationLevel),
                    toNullable(satisfactionLevel),
                    toNullable(performanceLevel),
                    toNullable(specialNote),
                    rawData.toString()
            ));
        }

        return participants;
    }

    private String parseThreeLevel(String high, String middle, String low) {
        if (isChecked(high)) {
            return "HIGH";
        }
        if (isChecked(middle)) {
            return "MIDDLE";
        }
        if (isChecked(low)) {
            return "LOW";
        }
        return null;
    }

    private boolean parseAttended(String attendedText) {
        if (attendedText.contains("O") || attendedText.contains("o")) {
            return true;
        }
        if (attendedText.contains("X") || attendedText.contains("x")) {
            return false;
        }
        return false;
    }

    private boolean isChecked(String value) {
        String normalized = normalize(value);
        return normalized.contains("O")
                || normalized.contains("o")
                || normalized.contains("V")
                || normalized.contains("v");
    }

    private LocalDate parseTargetDate(String operatedAt, String sheetName) {
        Matcher matcher = DATE_PATTERN.matcher(operatedAt);
        if (!matcher.find()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST, "운영일시를 파싱할 수 없습니다. sheet=" + sheetName);
        }
        int year = Integer.parseInt(matcher.group(1));
        int month = Integer.parseInt(matcher.group(2));
        int day = Integer.parseInt(matcher.group(3));
        return LocalDate.of(year, month, day);
    }

    private String cellText(Sheet sheet, int rowIndex, int colIndex) {
        Row row = sheet.getRow(rowIndex);
        if (row == null || row.getCell(colIndex) == null) {
            return "";
        }
        return dataFormatter.formatCellValue(row.getCell(colIndex));
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("\u200e", "").replace("\r", " ").trim();
    }

    private String toNullable(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    private String buildTargetPeriod(List<LocalDate> targetDates) {
        if (targetDates.size() == 1) {
            return TARGET_PERIOD_FORMAT.format(targetDates.getFirst());
        }
        String from = TARGET_PERIOD_FORMAT.format(targetDates.getFirst());
        String to = TARGET_PERIOD_FORMAT.format(targetDates.getLast());
        return from + "~" + to;
    }

    private record FormatSpec(
            int programNameCol,
            int programGroupCol,
            int programTypeCol,
            int operatedAtCol,
            int writerCol,
            int placeCol,
            int leaderCol,
            int goalCol,
            int processCol,
            int evaluationCol,
            int participantStartRow,
            int participantAttendedCol,
            int participationHighCol,
            int participationMiddleCol,
            int participationLowCol,
            int satisfactionHighCol,
            int satisfactionMiddleCol,
            int satisfactionLowCol,
            int performanceHighCol,
            int performanceMiddleCol,
            int performanceLowCol,
            int specialNoteCol
    ) {
    }

    public record ProgramParseResult(
            LocalDate targetDate,
            String targetPeriod,
            List<LocalDate> targetDates,
            List<ProgramParsedSheet> sheets
    ) {
    }

    public record ProgramParsedSheet(
            String sheetName,
            LocalDate targetDate,
            String programName,
            String programGroup,
            String programType,
            String operatedAt,
            String writer,
            String place,
            String leader,
            String goal,
            String process,
            String evaluation,
            String rawData,
            List<ProgramParticipantParsedRow> participants
    ) {
    }

    public record ProgramParticipantParsedRow(
            int excelRowNumber,
            String rawResidentName,
            boolean attended,
            String participationLevel,
            String satisfactionLevel,
            String performanceLevel,
            String specialNote,
            String rawData
    ) {
    }
}
