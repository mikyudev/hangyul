export type GuardianCalendarDay = {
  date: string;
  day: number;
  currentMonth: boolean;
};

export const KOREAN_WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

export function parseLocalDate(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getMonthValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(monthValue: string, amount: number) {
  const [yearText, monthText] = monthValue.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1 + amount, 1);
  return getMonthValue(date);
}

export function formatMonthTitle(monthValue: string) {
  const [year, month] = monthValue.split("-");
  if (!year || !month) return monthValue;
  return `${year}년 ${Number(month)}월`;
}

export function getMonthButtonLabel(monthValue: string) {
  return monthValue === getMonthValue() ? "이번 달" : formatMonthTitle(monthValue);
}

export function getMonthCalendarDays(monthValue: string): GuardianCalendarDay[] {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const days: GuardianCalendarDay[] = [];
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

export function formatShortDate(dateText: string) {
  const date = parseLocalDate(dateText);
  if (!date) return dateText;
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

export function formatDateLabel(dateText: string) {
  const date = parseLocalDate(dateText);
  if (!date) return dateText;
  return `${formatShortDate(dateText)} (${KOREAN_WEEKDAY_LABELS[date.getDay()]})`;
}

export function formatTimeLabel(dateTimeText: string | null | undefined) {
  if (!dateTimeText) return "";
  const date = new Date(dateTimeText);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function formatWeekLabel(date: Date) {
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} (${KOREAN_WEEKDAY_LABELS[date.getDay()]})`;
}

export function getRecentDates(count = 7, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - count + 1 + index);
    return date;
  });
}

export function getRecentSevenDates(now = new Date()) {
  return getRecentDates(7, now);
}

export function formatTodayFull() {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  })
    .format(new Date())
    .replace(/\s/g, "");
}

export function formatLongDateLabel(dateText: string, fallback = "날짜를 선택해 주세요") {
  if (!dateText) return fallback;
  const date = parseLocalDate(dateText);
  if (!date) return dateText;
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatRecordDateParts(dateText: string) {
  const date = parseLocalDate(dateText);
  if (!date) {
    return {
      compact: dateText,
      monthDay: dateText,
      weekday: "",
      display: dateText,
      full: dateText,
      documentTitle: `${dateText} 어르신 소식`,
    };
  }

  const weekday = KOREAN_WEEKDAY_LABELS[date.getDay()];
  const compact = `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
  const full = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  })
    .format(date)
    .replace(/\s/g, "");

  return {
    compact,
    monthDay: compact,
    weekday,
    display: `${compact} (${weekday})`,
    full,
    documentTitle: `${date.getFullYear()}.${compact} (${weekday}) 어르신 소식`,
  };
}
