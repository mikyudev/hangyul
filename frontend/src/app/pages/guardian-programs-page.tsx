import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Home,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GuardianNotificationButton } from "../components/guardian-notification";
import { GuardianUserMenu } from "../components/guardian-user-menu";
import { getCurrentUser } from "../lib/auth-api";
import {
  getMonthlyProgram,
  type MonthlyProgramRawDay,
  type MonthlyProgramRawProgram,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";

type CalendarDay = {
  date: string;
  day: number;
  currentMonth: boolean;
};

type ProgramSchedule = {
  id: string;
  date: string;
  title: string;
  time: string;
  category: string;
  groupName: string;
  rawText: string;
};

const BRAND_NAME = "한결";
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path
        fill="currentColor"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
      />
      <path
        fill="currentColor"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
      />
      <path
        fill="currentColor"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
      />
    </svg>
  );
}

function getMonthValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(monthValue: string, amount: number) {
  const [yearText, monthText] = monthValue.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1 + amount, 1);
  return getMonthValue(date);
}

function formatMonthTitle(monthValue: string) {
  const [year, month] = monthValue.split("-");
  return `${year}년 ${Number(month)}월`;
}

function getMonthButtonLabel(monthValue: string) {
  return monthValue === getMonthValue() ? "이번 달" : formatMonthTitle(monthValue);
}

function formatDateLabel(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateText;
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} (${WEEKDAY_LABELS[date.getDay()]})`;
}

function getCalendarDays(monthValue: string): CalendarDay[] {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const days: CalendarDay[] = [];
  if (!Number.isFinite(year) || !Number.isFinite(month)) return days;

  const firstDay = new Date(year, month - 1, 1);
  const lastDate = new Date(year, month, 0).getDate();
  for (let index = 0; index < firstDay.getDay(); index += 1) {
    days.push({ date: "", day: 0, currentMonth: false });
  }
  for (let day = 1; day <= lastDate; day += 1) {
    days.push({
      date: `${yearText}-${monthText}-${String(day).padStart(2, "0")}`,
      day,
      currentMonth: true,
    });
  }
  while (days.length % 7 !== 0) {
    days.push({ date: "", day: 0, currentMonth: false });
  }
  return days;
}

function getProgramTitle(program: MonthlyProgramRawProgram) {
  return program.title?.trim() || program.rawText?.trim() || "프로그램";
}

function getProgramTime(program: MonthlyProgramRawProgram) {
  const start = program.startTime?.trim();
  const end = program.endTime?.trim();
  if (start && end) return `${start} - ${end}`;
  return start || end || "시간 미정";
}

function mapPrograms(day: MonthlyProgramRawDay): ProgramSchedule[] {
  const programs = day.programs.length > 0
    ? day.programs
    : day.rawCellText?.trim()
      ? [{
          category: null,
          groupName: null,
          title: day.rawCellText,
          startTime: null,
          endTime: null,
          durationMinutes: null,
          externalInstructor: false,
          volunteer: false,
          rawText: day.rawCellText,
        }]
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

function MonthNavigator({
  monthValue,
  scheduleCount,
  loading,
  onChange,
}: {
  monthValue: string;
  scheduleCount: number;
  loading: boolean;
  onChange: (monthValue: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [yearText, monthText] = monthValue.split("-");
  const selectedYear = Number(yearText);
  const selectedMonth = Number(monthText);
  const currentYear = new Date().getFullYear();
  const [pickerYear, setPickerYear] = useState(Number.isFinite(selectedYear) ? selectedYear : currentYear);

  useEffect(() => {
    if (pickerOpen) {
      setPickerYear(Number.isFinite(selectedYear) ? selectedYear : currentYear);
    }
  }, [currentYear, pickerOpen, selectedYear]);

  const years = Array.from(
    new Set([currentYear - 1, currentYear, currentYear + 1, pickerYear - 1, pickerYear, pickerYear + 1]),
  ).sort((a, b) => a - b);

  const selectMonth = (year: number, month: number) => {
    onChange(`${year}-${String(month).padStart(2, "0")}`);
    setPickerOpen(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, -1))}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#C7D1DE] bg-white text-[#13233C]"
          aria-label="이전 달"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen((open) => !open)}
          className="flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-[8px] border border-[#C7D1DE] bg-white px-4 text-[15px] text-[#07162E] shadow-[0_12px_24px_-22px_rgba(15,34,62,0.5)]"
          style={{ fontWeight: 880 }}
          aria-expanded={pickerOpen}
        >
          {getMonthButtonLabel(monthValue)}
          <ChevronDown className={`h-4 w-4 transition ${pickerOpen ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, 1))}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#C7D1DE] bg-white text-[#13233C]"
          aria-label="다음 달"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-2 text-[14px] text-[#66758A]">
        {loading ? "일정을 불러오는 중입니다." : `${scheduleCount}개의 프로그램 일정이 있습니다.`}
      </p>

      {pickerOpen ? (
        <div className="absolute left-0 top-[calc(100%+10px)] z-20 w-[308px] rounded-[12px] border border-[#C7D1DE] bg-white p-4 shadow-[0_24px_54px_-34px_rgba(15,34,62,0.45)]">
          <div className="flex items-center justify-between gap-2">
            {years.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => setPickerYear(year)}
                className={`h-9 rounded-[8px] px-3 text-[14px] ${
                  year === pickerYear ? "bg-[#071D36] text-white" : "bg-[#F3F6FA] text-[#344054]"
                }`}
                style={{ fontWeight: 820 }}
              >
                {year}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => {
              const value = `${pickerYear}-${String(month).padStart(2, "0")}`;
              const selected = pickerYear === selectedYear && month === selectedMonth;
              const current = value === getMonthValue();
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => selectMonth(pickerYear, month)}
                  className={`h-10 rounded-[8px] border text-[14px] ${
                    selected
                      ? "border-[#23734F] bg-[#23734F] text-white"
                      : current
                        ? "border-[#BFDCC8] bg-[#EDF7F1] text-[#23734F]"
                        : "border-[#E1E7EF] bg-white text-[#344054] hover:border-[#23734F]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  {current ? "이번 달" : `${month}월`}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function GuardianProgramsPage() {
  const [guardianName, setGuardianName] = useState("보호자");
  const [monthValue, setMonthValue] = useState(() => getMonthValue());
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [schedules, setSchedules] = useState<ProgramSchedule[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return `${getMonthValue(today)}-${String(today.getDate()).padStart(2, "0")}`;
  });
  const [modalDate, setModalDate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        const nextName = user.nickname?.trim() || user.name.trim();
        if (nextName) setGuardianName(nextName);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    setErrorMessage("");

    getMonthlyProgram(monthValue)
      .then((detail) => {
        if (cancelled) return;
        const nextSchedules = detail.rawData?.days.flatMap(mapPrograms) ?? [];
        setSchedules(nextSchedules);
        setLoadState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setSchedules([]);
        setLoadState("error");
        setErrorMessage("프로그램 일정을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [monthValue]);

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, ProgramSchedule[]>();
    schedules.forEach((schedule) => {
      const next = map.get(schedule.date) ?? [];
      next.push(schedule);
      map.set(schedule.date, next);
    });
    return map;
  }, [schedules]);

  const days = useMemo(() => getCalendarDays(monthValue), [monthValue]);
  const selectedSchedules = schedulesByDate.get(selectedDate) ?? [];
  const modalSchedules = modalDate ? schedulesByDate.get(modalDate) ?? [] : [];
  const isLoading = loadState === "loading";
  const changeMonth = (nextMonth: string) => {
    setMonthValue(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <header className="sticky top-0 z-30 border-b border-[#C8D3DF] bg-white">
        <div className="mx-auto flex min-h-[78px] w-full max-w-[1440px] items-center px-5">
          <a href="/guardian/portal" className="flex items-center gap-3">
            <HangyeolTreeLogo className="h-9 w-7 text-[#10241D]" />
            <span className="text-[25px] text-[#0C1E39]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>
          <nav className="ml-auto hidden h-[78px] items-center gap-8 whitespace-nowrap text-[16px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
            <a href="/guardian/portal" className="flex items-center gap-2">
              <Home className="h-5 w-5 text-[#5A6880]" />홈
            </a>
            <a href="/guardian/portal/records" className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex h-full items-center gap-2 border-b-[3px] border-[#23734F]">
              <CalendarDays className="h-5 w-5 text-[#23734F]" />
              프로그램 일정
            </a>
            <a href="/guardian/portal/insights" className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              변화 리포트
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-3 md:ml-8">
            <GuardianNotificationButton />
            <GuardianUserMenu name={guardianName} className="hidden md:block" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-5 py-6 pb-24 md:pb-12">
        <a href="/guardian/portal" className="mb-5 inline-flex items-center gap-2 text-[14px] text-[#526072]" style={{ fontWeight: 760 }}>
          <ChevronLeft className="h-4 w-4" />
          홈으로
        </a>

        <section className="border-b border-[#D8E1EC] pb-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="break-keep text-[34px] leading-tight text-[#07162E] md:text-[44px]" style={{ fontWeight: 940 }}>
                프로그램 일정
              </h1>
              <p className="mt-3 max-w-[720px] break-keep text-[16px] leading-relaxed text-[#526072]">
                월별 일정을 달력으로 볼 수 있어요.
              </p>
            </div>
          </div>
        </section>

        {loadState === "error" ? (
          <p className="mt-5 rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
        ) : null}

        <section className="mt-6 rounded-[12px] border border-[#C6D1DE] bg-white p-3 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-3 sm:items-center">
            <MonthNavigator
              monthValue={monthValue}
              scheduleCount={schedules.length}
              loading={isLoading}
              onChange={changeMonth}
            />
          </div>

          <div className="grid grid-cols-7 overflow-hidden rounded-[10px] border border-[#D8E1EC]">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className={`border-b border-r border-[#D8E1EC] bg-[#F3F6FA] py-3.5 text-center text-[14px] last:border-r-0 ${
                  label === "일" ? "text-[#E04444]" : label === "토" ? "text-[#2D68D8]" : "text-[#46546A]"
                }`}
                style={{ fontWeight: 850 }}
              >
                {label}
              </div>
            ))}
            {days.map((day, index) => {
              const daySchedules = day.date ? schedulesByDate.get(day.date) ?? [] : [];
              const selected = day.date === selectedDate;
              const weekdayIndex = index % 7;
              const today = day.date === `${getMonthValue()}-${String(new Date().getDate()).padStart(2, "0")}`;
              const dayColor = today
                ? "bg-[#071D36] text-white"
                : weekdayIndex === 0
                  ? "text-[#E04444]"
                  : weekdayIndex === 6
                    ? "text-[#2D68D8]"
                    : "text-[#13233C]";
              return (
                <button
                  key={`${day.date || "empty"}-${index}`}
                  type="button"
                  disabled={!day.currentMonth}
                  onClick={() => {
                    if (!day.date) return;
                    setSelectedDate(day.date);
                    if (daySchedules.length > 0) setModalDate(day.date);
                  }}
                  className={`flex min-h-[58px] flex-col items-start border-b border-r border-[#D8E1EC] p-1.5 text-left transition sm:min-h-[92px] sm:p-3 md:min-h-[142px] md:p-4 ${
                    day.currentMonth ? "bg-white hover:bg-[#F7FAF8]" : "bg-[#F7F9FC]"
                  } ${selected ? "bg-[#E9F5EF] ring-2 ring-inset ring-[#23734F]" : ""}`}
                >
                  {day.currentMonth ? (
                    <>
                      <span className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[14px] sm:h-8 sm:min-w-8 sm:text-[16px] md:text-[18px] ${dayColor}`} style={{ fontWeight: 850 }}>
                        {day.day}
                      </span>
                      {daySchedules.length > 0 ? (
                        <span className="mt-auto block h-1.5 w-7 rounded-full bg-[#23734F] sm:hidden" aria-label={`일정 ${daySchedules.length}개`} />
                      ) : null}
                      <span className="mt-3 hidden w-full flex-col gap-1 sm:flex">
                        {daySchedules.slice(0, 3).map((schedule) => (
                          <span key={schedule.id} className="truncate rounded-[6px] bg-[#E2F1E8] px-2 py-1 text-[11px] text-[#23734F]" style={{ fontWeight: 820 }}>
                            {schedule.title}
                          </span>
                        ))}
                        {daySchedules.length > 3 ? (
                          <span className="text-[11px] text-[#66758A]">+{daySchedules.length - 3}개 더</span>
                        ) : null}
                      </span>
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5 rounded-[12px] border border-[#C6D1DE] bg-[#F8FAFC] p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px] text-[#13233C]" style={{ fontWeight: 900 }}>
              {formatDateLabel(selectedDate)}
            </h2>
            <span className="rounded-full bg-[#EDF5F0] px-3 py-1 text-[13px] text-[#23734F]" style={{ fontWeight: 820 }}>
              {selectedSchedules.length}개
            </span>
          </div>
          {selectedSchedules.length > 0 ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {selectedSchedules.map((schedule) => (
                <li key={schedule.id} className="rounded-[10px] border border-[#D8E1EC] bg-white p-4">
                  <p className="text-[17px] text-[#07162E]" style={{ fontWeight: 900 }}>
                    {schedule.title}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-[14px] text-[#526072]">
                    <Clock className="h-4 w-4" />
                    {schedule.time}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-[10px] border border-dashed border-[#C6D1DE] bg-white p-5 text-[15px] text-[#66758A]">
              선택한 날짜에 등록된 프로그램 일정이 없습니다.
            </p>
          )}
        </section>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#D8E1EC] bg-white/96 px-5 pb-4 pt-3 shadow-[0_-14px_34px_-28px_rgba(17,24,39,0.45)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-[430px] grid-cols-3 text-center text-[12px] text-[#243247]">
          {[
            { icon: Home, label: "홈", href: "/guardian/portal" },
            { icon: CalendarDays, label: "일정", href: "/guardian/portal/programs", active: true },
            { icon: UserRound, label: "마이", href: "/guardian/portal/mypage" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.label} href={item.href} className="flex flex-col items-center gap-1">
                <Icon className={`h-7 w-7 ${item.active ? "text-[#23734F]" : "text-[#6B7789]"}`} />
                <span style={{ fontWeight: item.active ? 840 : 720 }}>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>

      {modalDate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06172B]/55 px-4 backdrop-blur-sm">
          <section className="w-full max-w-[520px] rounded-[16px] border border-[#D8E1EC] bg-white p-5 shadow-[0_30px_90px_-45px_rgba(0,0,0,0.58)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[14px] text-[#23734F]" style={{ fontWeight: 850 }}>
                  프로그램 일정
                </p>
                <h2 className="mt-1 text-[24px] text-[#07162E]" style={{ fontWeight: 930 }}>
                  {formatDateLabel(modalDate)}
                </h2>
              </div>
              <button type="button" onClick={() => setModalDate(null)} className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#D8E1EC]" aria-label="닫기">
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="mt-5 space-y-3">
              {modalSchedules.map((schedule) => (
                <li key={schedule.id} className="rounded-[10px] border border-[#D8E1EC] bg-[#F8FAFC] p-4">
                  <p className="text-[18px] text-[#07162E]" style={{ fontWeight: 900 }}>
                    {schedule.title}
                  </p>
                  <p className="mt-2 text-[14px] text-[#526072]">{schedule.time}</p>
                  <p className="mt-1 text-[13px] text-[#66758A]">
                    {[schedule.category, schedule.groupName].filter(Boolean).join(" · ") || "상세 정보 없음"}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </div>
  );
}
