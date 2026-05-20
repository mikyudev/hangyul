import {
  getGuardianMonthlyProgram,
  isMonthlyProgramMissingError,
  listGuardianPrograms,
} from "./records-api";
import {
  mapGuardianProgramDay,
  mapGuardianProgramListItem,
  type GuardianProgramSchedule,
} from "./guardian-program-utils";

function getMonthDateRange(monthValue: string) {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    from: `${yearText}-${monthText}-01`,
    to: `${yearText}-${monthText}-${String(lastDay).padStart(2, "0")}`,
  };
}

export async function loadGuardianProgramSchedules(
  monthValue: string,
  facilityId: number,
): Promise<GuardianProgramSchedule[]> {
  try {
    const detail = await getGuardianMonthlyProgram(monthValue, facilityId);
    return detail.rawData?.days.flatMap(mapGuardianProgramDay) ?? [];
  } catch (error) {
    if (!isMonthlyProgramMissingError(error)) {
      throw error;
    }
  }

  try {
    const range = getMonthDateRange(monthValue);
    const response = await listGuardianPrograms(facilityId, range);
    return response.programs.map(mapGuardianProgramListItem);
  } catch {
    return [];
  }
}
