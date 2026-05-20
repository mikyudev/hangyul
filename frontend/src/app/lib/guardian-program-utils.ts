import type {
  MonthlyProgramRawDay,
  MonthlyProgramRawProgram,
  ProgramListItem,
} from "./records-api";

export type GuardianProgramSchedule = {
  id: string;
  date: string;
  title: string;
  time: string;
  category: string;
  groupName: string;
  rawText: string;
};

function getProgramTitle(program: MonthlyProgramRawProgram) {
  return program.title?.trim() || program.rawText?.trim() || "프로그램";
}

function getProgramTime(program: MonthlyProgramRawProgram) {
  const start = program.startTime?.trim();
  const end = program.endTime?.trim();
  if (start && end) return `${start} - ${end}`;
  return start || end || "시간 미정";
}

export function mapGuardianProgramDay(day: MonthlyProgramRawDay): GuardianProgramSchedule[] {
  const programs =
    day.programs.length > 0
      ? day.programs
      : day.rawCellText?.trim()
        ? [
            {
              category: null,
              groupName: null,
              title: day.rawCellText,
              startTime: null,
              endTime: null,
              durationMinutes: null,
              externalInstructor: false,
              volunteer: false,
              rawText: day.rawCellText,
            },
          ]
        : [];

  return programs.map((program, index) => ({
    id: `${day.date}-${index}-${getProgramTitle(program)}`,
    date: day.date,
    title: getProgramTitle(program),
    time: getProgramTime(program),
    category: program.category?.trim() || "일정",
    groupName: program.groupName?.trim() || "",
    rawText: program.rawText?.trim() || "",
  }));
}

export function mapGuardianProgramListItem(program: ProgramListItem): GuardianProgramSchedule {
  const title = program.programName?.trim() || "프로그램";
  return {
    id: `program-${program.programId}`,
    date: program.targetDate,
    title,
    time: "시간 미정",
    category: "프로그램",
    groupName: program.programGroup?.trim() || "",
    rawText: title,
  };
}
