import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown, Clock, Loader2, Plus, StickyNote, Tag, Trash2, X } from "lucide-react";
import { ApiError } from "../../lib/api-client";
import type {
  MonthlyProgramDetail,
  MonthlyProgramRawProgram,
  MonthlyProgramUploadResult,
} from "../../lib/records-api";
export type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  color: string;
  time?: string;
  endTime?: string;
  memo?: string;
};

type CalendarDraft = {
  title: string;
  hasTime: boolean;
  time: string;
  endTime: string;
  color: string;
  memo: string;
};

const calendarColorOptions = [
  { label: "돌봄", value: "#5ECF88" },
  { label: "업무", value: "#6FA4D8" },
  { label: "가족", value: "#F08080" },
  { label: "방문", value: "#B095F5" },
  { label: "운영", value: "#E2B071" },
  { label: "교육", value: "#62CFC5" },
];

const emptyCalendarDraft: CalendarDraft = {
  title: "",
  hasTime: true,
  time: "09:00",
  endTime: "10:00",
  color: calendarColorOptions[0].value,
  memo: "",
};

function normalizeText(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeTime(value: unknown) {
  const text = normalizeText(value);
  if (!text) return undefined;
  const match = text.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return undefined;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return undefined;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function uniqueLines(lines: Array<string | null | undefined>) {
  return Array.from(new Set(lines.filter((line): line is string => Boolean(line)))).join("\n");
}

export function compareCalendarEvents(a: CalendarEvent, b: CalendarEvent) {
  const dateCompare = a.date.localeCompare(b.date);
  if (dateCompare !== 0) return dateCompare;
  const startCompare = (a.time ?? "99:99").localeCompare(b.time ?? "99:99");
  if (startCompare !== 0) return startCompare;
  return (a.endTime ?? "99:99").localeCompare(b.endTime ?? "99:99");
}

function resolveScheduleColor(program: MonthlyProgramRawProgram, index: number) {
  const source = `${program.category ?? ""} ${program.title ?? ""} ${program.rawText ?? ""}`;
  if (/인지|교육|학습|미술/.test(source)) return "#62CFC5";
  if (/신체|건강|운동|재활|체조/.test(source)) return "#5ECF88";
  if (/음악|노래|여가|문화|생신|놀이/.test(source)) return "#B095F5";
  if (/가족|상담|면회/.test(source)) return "#F08080";
  if (/방문|외부|봉사/.test(source)) return "#6FA4D8";
  return calendarColorOptions[index % calendarColorOptions.length].value;
}

export function monthlyProgramToEvents(detail: MonthlyProgramDetail): CalendarEvent[] {
  const days = Array.isArray(detail.rawData?.days) ? detail.rawData.days : [];

  return days
    .flatMap((day) => {
      const date = normalizeText(day.date);
      const programs = Array.isArray(day.programs) ? day.programs : [];
      if (!date) return [];

      return programs.map((program, index) => {
        const title =
          normalizeText(program.title) ??
          normalizeText(program.category) ??
          normalizeText(program.rawText) ??
          "프로그램 일정";
        const startTime = normalizeTime(program.startTime);
        const endTime = normalizeTime(program.endTime);
        const category = normalizeText(program.category);
        const groupName = normalizeText(program.groupName);
        const rawText = normalizeText(program.rawText);

        return {
          id: `monthly-${detail.monthlyProgramId}-${date}-${index}`,
          date,
          title,
          color: resolveScheduleColor(program, index),
          time: startTime,
          endTime,
          memo: uniqueLines([
            category ? `유형: ${category}` : null,
            groupName ? `그룹: ${groupName}` : null,
            startTime && endTime ? `시간: ${startTime}~${endTime}` : null,
            typeof program.durationMinutes === "number" ? `소요: ${program.durationMinutes}분` : null,
            program.externalInstructor ? "외부강사" : null,
            program.volunteer ? "자원봉사" : null,
            rawText,
          ]) || undefined,
        } satisfies CalendarEvent;
      });
    })
    .sort(compareCalendarEvents);
}

type CalendarCell = {
  date: Date;
  dateKey: string;
  currentMonth: boolean;
  weekday: number;
};

export function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatMonthTitle(date: Date) {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) return hex;
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function formatMonthParam(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatReadableDate(date: Date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function monthFromDateKey(value: string | null | undefined) {
  const text = normalizeText(value);
  if (!text) return null;
  const [year, month] = text.split("-").map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  return new Date(year, month - 1, 1);
}

export function monthFromUploadResult(result: MonthlyProgramUploadResult) {
  return monthFromDateKey(result.monthStartDate) ?? monthFromDateKey(`${result.targetPeriod}-01`);
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function isTransientFetchError(error: unknown) {
  if (error instanceof TypeError && /fetch/i.test(error.message)) return true;
  return error instanceof ApiError && [502, 503, 504].includes(error.status);
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function retryTransientFetch<T>(request: () => Promise<T>) {
  try {
    return await request();
  } catch (error) {
    if (!isTransientFetchError(error)) throw error;
    await wait(350);
    return request();
  }
}

export function isMonthlyProgramMissing(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 404 || error.message.includes("월간 프로그램 일정을 찾을 수 없습니다"))
  );
}

const DASHBOARD_SCHEDULE_MONTH_KEY = "hangyeol:dashboard-schedule-month";

function getCurrentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function getInitialScheduleMonth() {
  if (typeof window === "undefined") {
    return getCurrentMonth();
  }

  try {
    const storedMonth = window.localStorage.getItem(DASHBOARD_SCHEDULE_MONTH_KEY);
    const parsedMonth = monthFromDateKey(storedMonth ? `${storedMonth}-01` : null);
    return parsedMonth ?? getCurrentMonth();
  } catch {
    return getCurrentMonth();
  }
}

export function rememberScheduleMonth(month: Date) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(DASHBOARD_SCHEDULE_MONTH_KEY, formatMonthParam(month));
  } catch {
    // localStorage를 사용할 수 없는 환경에서는 현재 세션 상태만 유지한다.
  }
}

function isSameMonth(date: Date, month: Date) {
  return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
}

function getCalendarCells(month: Date): CalendarCell[] {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leadingDays = firstDay.getDay();
  const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(month.getFullYear(), month.getMonth(), index - leadingDays + 1);
    return {
      date,
      dateKey: formatDateKey(date),
      currentMonth: isSameMonth(date, month),
      weekday: date.getDay(),
    };
  });
}

function sanitizeTimeInput(value: string) {
  return value.replace(/[^\d:]/g, "").slice(0, 5);
}

function normalizeDraftTimeInput(value: string) {
  const normalized = normalizeTime(value);
  if (normalized) return normalized;

  const digits = value.replace(/\D/g, "");
  if (digits.length < 3 || digits.length > 4) return undefined;

  const hour = digits.slice(0, -2);
  const minute = digits.slice(-2);
  return normalizeTime(`${hour}:${minute}`);
}

function timeToMinutes(value: string) {
  const normalized = normalizeDraftTimeInput(value);
  if (!normalized) return null;

  const [hour, minute] = normalized.split(":").map(Number);
  return hour * 60 + minute;
}

function getDraftTimeError(draft: CalendarDraft) {
  if (!draft.hasTime) return null;

  const startMinutes = timeToMinutes(draft.time);
  const endMinutes = timeToMinutes(draft.endTime);

  if (startMinutes === null || endMinutes === null) {
    return "시간 형식은 HH:mm으로 입력해 주세요.";
  }
  if (startMinutes >= endMinutes) {
    return "종료시간은 시작시간보다 늦어야 합니다.";
  }
  return null;
}

function formatEventTimeRange(event: CalendarEvent) {
  if (!event.time) return null;
  return event.endTime ? `${event.time}~${event.endTime}` : event.time;
}

function TimeTextInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-2 text-xs font-semibold text-slate-500">
      {label}
      <input
        type="text"
        inputMode="numeric"
        value={value}
        maxLength={5}
        onChange={(event) => onChange(sanitizeTimeInput(event.target.value))}
        onBlur={() => {
          const normalized = normalizeDraftTimeInput(value);
          if (normalized) onChange(normalized);
        }}
        className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm font-bold tabular-nums text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
        placeholder="09:00"
      />
    </label>
  );
}

function TimeRangePicker({
  startValue,
  endValue,
  onStartChange,
  onEndChange,
}: {
  startValue: string;
  endValue: string;
  onStartChange: (next: string) => void;
  onEndChange: (next: string) => void;
}) {
  return (
    <div className="grid gap-2 rounded-md border border-slate-200 bg-slate-50/60 p-2 sm:grid-cols-2">
      <TimeTextInput label="시작" value={startValue} onChange={onStartChange} />
      <TimeTextInput label="종료" value={endValue} onChange={onEndChange} />
    </div>
  );
}

export function MonthlyCalendar({
  events,
  viewMonth,
  onViewMonthChange,
  loading,
  errorMessage,
  onAddEvent,
  onDeleteEvent,
}: {
  events: CalendarEvent[];
  viewMonth: Date;
  onViewMonthChange: (month: Date) => void;
  loading: boolean;
  errorMessage: string | null;
  onAddEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (eventId: string) => void;
}) {
  const [addMode, setAddMode] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [draft, setDraft] = useState<CalendarDraft>(emptyCalendarDraft);
  const [viewingEvent, setViewingEvent] = useState<CalendarEvent | null>(null);
  // 월/년 picker — 달력 헤더의 "YYYY.MM" 클릭 시 popover로 표시
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pickerOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [pickerOpen]);

  const today = new Date();
  const todayKey = formatDateKey(today);
  const weekLabels = ["일", "월", "화", "수", "목", "금", "토"];
  const cells = useMemo(() => getCalendarCells(viewMonth), [viewMonth]);
  const eventsByDate = useMemo(
    () =>
      events.reduce<Record<string, CalendarEvent[]>>((map, event) => {
        map[event.date] = [...(map[event.date] ?? []), event].sort(compareCalendarEvents);
        return map;
      }, {}),
    [events],
  );
  const draftTimeError = getDraftTimeError(draft);
  const canSaveDraft = Boolean(draft.title.trim()) && !draftTimeError;

  function openEventModal(date: Date) {
    setSelectedDate(date);
    setDraft(emptyCalendarDraft);
  }

  function handleSaveEvent() {
    if (!selectedDate || !draft.title.trim()) return;
    if (getDraftTimeError(draft)) return;

    const startTime = draft.hasTime ? normalizeDraftTimeInput(draft.time) : undefined;
    const endTime = draft.hasTime ? normalizeDraftTimeInput(draft.endTime) : undefined;

    onAddEvent({
      id: `schedule-${formatDateKey(selectedDate)}-${Date.now()}`,
      date: formatDateKey(selectedDate),
      title: draft.title.trim(),
      color: draft.color,
      time: startTime,
      endTime,
      memo: draft.memo.trim() || undefined,
    });
    setSelectedDate(null);
    setDraft(emptyCalendarDraft);
  }

  return (
    <section className="relative rounded-[18px] border border-slate-200 bg-white p-5 shadow-[0_24px_60px_-46px_rgba(15,23,42,0.55)]">
      <header className="mb-5 flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewMonthChange(addMonths(viewMonth, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            aria-label="이전 달"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          {/* 월/년 표시 + 클릭 시 picker popover */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setPickerOpen((current) => !current)}
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
              className="inline-flex h-9 min-w-[104px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-[15px] font-bold text-slate-900 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              {formatMonthTitle(viewMonth)}
            </button>
            {pickerOpen ? (
              <div
                role="dialog"
                aria-label="기간 선택"
                className="absolute left-1/2 top-full z-30 mt-2 w-64 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
              >
                {/* 연도 선택 */}
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onViewMonthChange(new Date(viewMonth.getFullYear() - 1, viewMonth.getMonth(), 1))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    aria-label="이전 해"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-slate-900 tabular-nums">
                    {viewMonth.getFullYear()}년
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onViewMonthChange(new Date(viewMonth.getFullYear() + 1, viewMonth.getMonth(), 1))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    aria-label="다음 해"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* 월 그리드 */}
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  {Array.from({ length: 12 }, (_, monthIndex) => {
                    const isSelected = viewMonth.getMonth() === monthIndex;
                    const isCurrent =
                      today.getFullYear() === viewMonth.getFullYear() &&
                      today.getMonth() === monthIndex;
                    return (
                      <button
                        key={monthIndex}
                        type="button"
                        onClick={() => {
                          onViewMonthChange(new Date(viewMonth.getFullYear(), monthIndex, 1));
                          setPickerOpen(false);
                        }}
                        className={`h-8 rounded text-xs font-semibold transition ${
                          isSelected
                            ? "bg-slate-900 text-white"
                            : isCurrent
                              ? "border border-[#22C55E]/60 bg-[#22C55E]/10 text-[#166534] hover:bg-[#22C55E]/20"
                              : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {monthIndex + 1}월
                      </button>
                    );
                  })}
                </div>

                {/* 오늘 날짜로 이동 단축 */}
                <button
                  type="button"
                  onClick={() => {
                    onViewMonthChange(new Date(today.getFullYear(), today.getMonth(), 1));
                    setPickerOpen(false);
                  }}
                  className="mt-3 w-full rounded border border-slate-200 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  이번 달로 이동
                </button>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onViewMonthChange(addMonths(viewMonth, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            aria-label="다음 달"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {loading || errorMessage ? (
          <div className="flex min-h-9 items-center text-xs font-semibold">
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                일정 불러오는 중
              </span>
            ) : (
              <span className="text-rose-500">{errorMessage}</span>
            )}
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setAddMode((current) => !current)}
          className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white shadow-sm transition ${
            addMode ? "bg-[#256FC1] ring-2 ring-[#256FC1]/20" : "bg-slate-900 hover:bg-slate-800"
          }`}
        >
          <Plus className="h-4 w-4" />
          {addMode ? "날짜 선택 중" : "일정 추가"}
        </button>
      </header>

      <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
        {weekLabels.map((label, index) => {
          const isSunday = index === 0;
          const isSaturday = index === 6;

          // 주말 헤더 배경은 흰색으로 통일하고, 텍스트 색만 빨강/파랑으로 표시한다.
          return (
            <div
              key={label}
              className={`flex items-center justify-center gap-1 rounded-lg bg-slate-50 py-2 ${
                isSunday ? "text-red-600" : isSaturday ? "text-blue-700" : "text-slate-600"
              }`}
            >
              {label}
            </div>
          );
        })}
        {cells.map((cell) => {
          const dayEvents = eventsByDate[cell.dateKey] ?? [];
          const isToday = cell.dateKey === todayKey;
          const isSunday = cell.weekday === 0;
          const isSaturday = cell.weekday === 6;

          // 주말 셀 배경도 흰색으로 통일하고, 날짜 숫자 색깔만 빨강/파랑으로 차이를 둔다.
          return (
            <div
              key={cell.dateKey}
              className={`group relative min-h-[132px] rounded-xl border p-2 text-left transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_36px_-32px_rgba(15,23,42,0.65)] ${
                cell.currentMonth
                  ? "border-slate-200 bg-white"
                  : "border-slate-100 bg-slate-50/70 text-slate-300"
              } ${isToday ? "border-[#15803D] bg-[#F0FBF5] ring-2 ring-inset ring-[#15803D]/35" : ""}`}
            >
              {isToday ? (
                <span className="absolute right-2 top-2 rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  오늘
                </span>
              ) : null}
              <span
                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[13px] font-bold tabular-nums ${
                  isToday
                    ? "bg-[#15803D] text-white shadow-sm"
                    : isSunday
                      ? "text-red-500"
                      : isSaturday
                        ? "text-blue-600"
                        : cell.currentMonth
                          ? "text-slate-700"
                          : "text-slate-300"
                }`}
              >
                {cell.date.getDate()}
              </span>

              {addMode ? (
                <button
                  type="button"
                  onClick={() => openEventModal(cell.date)}
                  className="absolute right-2 top-2 flex h-7 w-7 animate-pulse items-center justify-center rounded-full bg-white text-[#256FC1] shadow-md ring-1 ring-[#256FC1]/20 transition hover:scale-105 hover:bg-[#EFF6FF]"
                  aria-label={`${formatReadableDate(cell.date)} 일정 추가`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              ) : null}

              <div className="mt-2.5 space-y-1">
                {dayEvents.map((event) => {
                  const eventTimeRange = formatEventTimeRange(event);

                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => setViewingEvent(event)}
                      className={`flex w-full min-h-6 items-center gap-1 rounded-md border border-transparent px-1.5 py-0.5 text-left text-[10.5px] font-semibold leading-tight text-slate-800 transition hover:border-slate-200 hover:bg-white hover:shadow-sm ${
                        cell.currentMonth ? "" : "opacity-60"
                      }`}
                      style={{
                        backgroundColor: hexToRgba(event.color, 0.08),
                        borderLeftColor: hexToRgba(event.color, 0.72),
                        borderLeftWidth: 3,
                      }}
                      title={event.memo ? `${event.title} - ${event.memo}` : event.title}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: hexToRgba(event.color, 0.78) }} />
                      {eventTimeRange ? (
                        <span className="shrink-0 rounded bg-white/80 px-1 text-[10px] tabular-nums text-slate-600">
                          {eventTimeRange}
                        </span>
                      ) : null}
                      <span className="truncate">{event.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {selectedDate ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center rounded-xl bg-slate-950/25 px-4 py-6 backdrop-blur-[2px]"
          onClick={() => setSelectedDate(null)}
        >
          <form
            className="max-h-[calc(100%-2rem)] w-full max-w-[480px] overflow-y-auto rounded-[12px] border border-slate-200 bg-white shadow-[0_28px_80px_-42px_rgba(15,23,42,0.55)]"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              handleSaveEvent();
            }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <p className="text-xs font-semibold text-slate-400">{formatReadableDate(selectedDate)}</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-950">일정 추가</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-4 px-5 py-4">
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                일정명
                <input
                  value={draft.title}
                  onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                  className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  placeholder="예: 가족 상담"
                />
              </label>

              <section className="grid gap-2">
                <label className="flex h-10 items-center justify-between rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">
                  시간 추가
                  <input
                    type="checkbox"
                    checked={draft.hasTime}
                    onChange={(event) => setDraft((current) => ({ ...current, hasTime: event.target.checked }))}
                    className="h-4 w-4 accent-slate-900"
                  />
                </label>

                {draft.hasTime ? (
                  <>
                    <TimeRangePicker
                      startValue={draft.time}
                      endValue={draft.endTime}
                      onStartChange={(next) => setDraft((current) => ({ ...current, time: next }))}
                      onEndChange={(next) => setDraft((current) => ({ ...current, endTime: next }))}
                    />
                    {draftTimeError ? (
                      <p className="text-[12px] font-semibold text-rose-600">
                        {draftTimeError}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">종일 일정으로 등록됩니다.</p>
                )}
              </section>

              <section>
                <p className="text-sm font-semibold text-slate-700">색상</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {calendarColorOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setDraft((current) => ({ ...current, color: option.value }))}
                      className={`inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-semibold transition ${
                        draft.color === option.value ? "border-slate-800 bg-slate-50 text-slate-900" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: hexToRgba(option.value, 0.68) }} />
                      {option.label}
                    </button>
                  ))}
                </div>
              </section>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                메모
                <textarea
                  value={draft.memo}
                  onChange={(event) => setDraft((current) => ({ ...current, memo: event.target.value }))}
                  className="min-h-20 w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  placeholder="담당자, 준비물 등"
                />
              </label>
            </div>

            <footer className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="h-10 rounded-md border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={!canSaveDraft}
                className="h-10 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                일정 추가
              </button>
            </footer>
          </form>
        </div>
      ) : null}

      {viewingEvent ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center rounded-xl bg-slate-950/25 px-4 py-6 backdrop-blur-[2px]"
          onClick={() => setViewingEvent(null)}
        >
          <div
            className="w-full max-w-[440px] overflow-hidden rounded-[14px] border border-slate-200 bg-white shadow-[0_28px_80px_-42px_rgba(15,23,42,0.55)]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400">Program schedule</p>
                <h3 className="mt-1 truncate text-xl leading-tight text-slate-950" style={{ fontWeight: 800 }}>
                  {viewingEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-4 px-6 py-5">
              <div className="grid grid-cols-[28px_1fr] gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-semibold text-slate-400">날짜</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {(() => {
                      const [year, month, day] = viewingEvent.date.split("-").map(Number);
                      return formatReadableDate(new Date(year, (month ?? 1) - 1, day ?? 1));
                    })()}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-[28px_1fr] gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-semibold text-slate-400">시간</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {formatEventTimeRange(viewingEvent) ?? "종일 일정"}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-[28px_1fr] gap-3">
                <Tag className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-semibold text-slate-400">구분</p>
                  <span
                    className="mt-1 inline-flex h-6 items-center gap-2 rounded-full border px-2.5 text-xs font-semibold text-slate-700"
                    style={{
                      backgroundColor: hexToRgba(viewingEvent.color, 0.1),
                      borderColor: hexToRgba(viewingEvent.color, 0.28),
                    }}
                  >
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: hexToRgba(viewingEvent.color, 0.78) }}
                    />
                    일정
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-[28px_1fr] gap-3">
                <StickyNote className="mt-0.5 h-4 w-4 text-slate-400" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-400">메모</p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700">
                    {viewingEvent.memo?.trim() || "메모가 없습니다."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  onDeleteEvent(viewingEvent.id);
                  setViewingEvent(null);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                일정 삭제
              </button>
              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="h-10 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
