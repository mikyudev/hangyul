import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { GuardianEmptyMessage } from "../guardian-empty-message";
import {
  formatDateKey,
  formatLongDateLabel as formatSelectedDate,
  formatMonthTitle,
  getMonthCalendarDays,
  getMonthValue,
} from "../../lib/guardian-date-utils";
import {
  mapGuardianProgramDay,
  type GuardianProgramSchedule as PortalProgramSchedule,
} from "../../lib/guardian-program-utils";
import { GUARDIAN_ROUTES } from "../../lib/guardian-routes";
import {
  getGuardianMonthlyProgram,
  isMonthlyProgramMissingError,
  type GuardianPortalResident,
} from "../../lib/records-api";

type ProgramLoadState = "idle" | "loading" | "ready" | "error";

export function ProgramCalendarPanel({
  selectedResident,
}: {
  selectedResident: GuardianPortalResident | null;
}) {
  const [monthValue, setMonthValue] = useState(getMonthValue());
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(monthValue.split("-")[0]));
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return formatDateKey(today);
  });
  const [programState, setProgramState] = useState<ProgramLoadState>("idle");
  const [programSchedules, setProgramSchedules] = useState<PortalProgramSchedule[]>([]);
  const days = getMonthCalendarDays(monthValue);
  const schedulesByDate = useMemo(() => {
    const map = new Map<string, PortalProgramSchedule[]>();
    programSchedules.forEach((schedule) => {
      const next = map.get(schedule.date) ?? [];
      next.push(schedule);
      map.set(schedule.date, next);
    });
    return map;
  }, [programSchedules]);
  const selectedSchedules = schedulesByDate.get(selectedDate) ?? [];
  const selectedMonthNumber = Number(monthValue.split("-")[1]);
  const years = Array.from({ length: 5 }, (_, index) => pickerYear - 2 + index);
  const selectMonth = (year: number, month: number) => {
    const nextMonth = `${year}-${String(month).padStart(2, "0")}`;
    setMonthValue(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
    setPickerYear(year);
    setMonthPickerOpen(false);
  };

  useEffect(() => {
    if (!selectedResident) {
      setProgramSchedules([]);
      setProgramState("ready");
      return;
    }

    let cancelled = false;
    setProgramState("loading");
    setProgramSchedules([]);

    getGuardianMonthlyProgram(monthValue, selectedResident.facilityId)
      .then((detail) => {
        if (cancelled) return;
        setProgramSchedules(detail.rawData?.days.flatMap(mapGuardianProgramDay) ?? []);
        setProgramState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setProgramSchedules([]);
        if (isMonthlyProgramMissingError(error)) {
          setProgramState("ready");
          return;
        }
        setProgramState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [monthValue, selectedResident]);

  return (
    <section className="rounded-[12px] border border-[#C6D1DE] bg-white p-5 shadow-[0_18px_44px_-38px_rgba(15,34,62,0.4)]">
      <div className="flex items-start justify-between gap-4">
        <div className="relative">
          <p className="text-[13px] text-[#596779]" style={{ fontWeight: 760 }}>
            프로그램 일정
          </p>
          <button
            type="button"
            onClick={() => {
              setPickerYear(Number(monthValue.split("-")[0]));
              setMonthPickerOpen((open) => !open);
            }}
            className="mt-1 inline-flex items-center gap-2 rounded-[8px] pr-2 text-left text-[22px] text-[#0B1D38] transition hover:text-[#23734F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F]"
            style={{ fontWeight: 900 }}
            aria-expanded={monthPickerOpen}
          >
            {formatMonthTitle(monthValue)}
            <ChevronDown className={`h-5 w-5 transition ${monthPickerOpen ? "rotate-180" : ""}`} />
          </button>
          {monthPickerOpen ? (
            <div className="absolute left-0 top-[64px] z-20 w-[232px] rounded-[10px] border border-[#BFCBDD] bg-white p-3 shadow-[0_22px_48px_-28px_rgba(15,34,62,0.42)]">
              <div className="grid grid-cols-[76px_1fr] gap-3">
                <div className="max-h-[142px] overflow-y-auto rounded-[8px] border border-[#E1E7EF] bg-[#F8FAFC]">
                  {years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setPickerYear(year)}
                      className={`block h-8 w-full px-3 text-left text-[13px] transition ${
                        year === pickerYear ? "bg-[#E5F2EB] text-[#123D2B]" : "text-[#27364A] hover:bg-white"
                      }`}
                      style={{ fontWeight: year === pickerYear ? 850 : 700 }}
                    >
                      {year}
                    </button>
                  ))}
                </div>
                <div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => {
                      const selected = pickerYear === Number(monthValue.split("-")[0]) && month === selectedMonthNumber;
                      return (
                        <button
                          key={month}
                          type="button"
                          onClick={() => selectMonth(pickerYear, month)}
                          className={`h-8 rounded-[7px] text-[13px] transition ${
                            selected ? "bg-[#23734F] text-white" : "text-[#17233C] hover:bg-[#EFF7F3]"
                          }`}
                          style={{ fontWeight: selected ? 900 : 760 }}
                        >
                          {month}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12px]">
                    <button
                      type="button"
                      onClick={() => selectMonth(new Date().getFullYear(), new Date().getMonth() + 1)}
                      className="text-[#23734F]"
                      style={{ fontWeight: 820 }}
                    >
                      이번 달
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthPickerOpen(false)}
                      className="text-[#66758A]"
                      style={{ fontWeight: 760 }}
                    >
                      닫기
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
        <a
          href={GUARDIAN_ROUTES.programs}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0B1D38] px-4 text-[14px] text-white"
          style={{ fontWeight: 820 }}
        >
          전체보기
        </a>
      </div>

      <div className="mt-5 grid grid-cols-7 border-l border-t border-[#DDE5EE] text-center text-[12px] text-[#596779]">
        {["일", "월", "화", "수", "목", "금", "토"].map((label, index) => (
          <div
            key={label}
            className={`border-b border-r border-[#DDE5EE] bg-[#F3F6FA] py-2 ${
              index === 0 ? "text-[#E04444]" : index === 6 ? "text-[#2D68D8]" : "text-[#596779]"
            }`}
            style={{ fontWeight: 820 }}
          >
            {label}
          </div>
        ))}
        {days.map((day, index) => {
          const daySchedules = day.date ? schedulesByDate.get(day.date) ?? [] : [];
          const selected = day.date === selectedDate;
          const weekdayIndex = index % 7;
          const dateColor = weekdayIndex === 0 ? "text-[#E04444]" : weekdayIndex === 6 ? "text-[#2D68D8]" : "text-[#13233C]";
          return (
            <button
              key={`${day.date || "empty"}-${index}`}
              type="button"
              disabled={!day.currentMonth}
              onClick={() => {
                if (day.date) setSelectedDate(day.date);
              }}
              className={`relative min-h-14 border-b border-r border-[#DDE5EE] text-left text-[13px] transition ${
                day.currentMonth ? "bg-white text-[#13233C] hover:bg-[#EFF7F3]" : "bg-[#F8FAFC] text-transparent"
              } ${selected ? "bg-[#E2F1E8] text-[#123D2B]" : ""}`}
              style={{ fontWeight: selected ? 900 : 760 }}
            >
              {day.currentMonth ? (
                <span className={`absolute left-2 top-2 leading-none ${dateColor}`}>
                  {day.day}
                </span>
              ) : null}
              {day.currentMonth && daySchedules.length > 0 ? (
                <span className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#23734F]" />
                  {daySchedules.length > 1 ? (
                    <span className="text-[10px] leading-none text-[#23734F]" style={{ fontWeight: 850 }}>
                      {daySchedules.length}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-[10px] border border-[#DDE5EE] bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] text-[#13233C]" style={{ fontWeight: 850 }}>
            {formatSelectedDate(selectedDate)}
          </p>
          <span className="rounded-[8px] bg-[#E2F1E8] px-3 py-1 text-[12px] text-[#23734F]" style={{ fontWeight: 820 }}>
            {programState === "loading" ? "불러오는 중" : `${selectedSchedules.length}개`}
          </span>
        </div>
        {programState === "loading" ? (
          <GuardianEmptyMessage className="mt-3" size="compact" surface="white">
            프로그램 일정을 불러오는 중입니다.
          </GuardianEmptyMessage>
        ) : programState === "error" ? (
          <div className="mt-3 rounded-[8px] border border-dashed border-[#F1B8B8] bg-[#FFF7F7] px-3 py-4 text-[13px] text-[#C03434]">
            프로그램 일정을 불러오지 못했습니다.
          </div>
        ) : selectedSchedules.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {selectedSchedules.slice(0, 3).map((schedule) => (
              <li key={schedule.id} className="rounded-[8px] border border-[#DDE5EE] bg-white px-3 py-3 text-left">
                <p className="truncate text-[13px] text-[#13233C]" style={{ fontWeight: 850 }}>
                  {schedule.title}
                </p>
                <p className="mt-1 truncate text-[12px] text-[#66758A]">
                  {[schedule.time, schedule.groupName].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <GuardianEmptyMessage className="mt-3" size="compact" surface="white">
            선택한 날짜에 등록된 프로그램 일정이 없습니다.
          </GuardianEmptyMessage>
        )}
      </div>
    </section>
  );
}
