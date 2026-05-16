import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import {
  getTodayDateString,
  type ScheduledSendSettings,
} from "../../lib/notification-settings";

type TimePeriod = "AM" | "PM";

function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseScheduledTime(value: string) {
  const [rawHour, rawMinute] = value.split(":");
  const hour24 = clampNumber(Number(rawHour) || 0, 0, 23);
  const minute = clampNumber(Number(rawMinute) || 0, 0, 59);
  const period: TimePeriod = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;

  return { hour12, minute, period };
}

function toScheduledTime(hour12: number, minute: number, period: TimePeriod) {
  const safeHour = clampNumber(hour12, 1, 12);
  const safeMinute = clampNumber(minute, 0, 59);
  const hour24 = period === "PM" ? (safeHour % 12) + 12 : safeHour % 12;

  return `${String(hour24).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`;
}

function shiftDateString(value: string, offset: number) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return getTodayDateString();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function TimeWheelNumberInput({
  value,
  ariaLabel,
  onIncrease,
  onDecrease,
  onChange,
}: {
  value: number;
  ariaLabel: string;
  onIncrease: () => void;
  onDecrease: () => void;
  onChange: (value: number) => void;
}) {
  const displayValue = String(value).padStart(2, "0");

  return (
    <div className="grid min-w-0 gap-1">
      <button
        type="button"
        onClick={onIncrease}
        aria-label={`${ariaLabel} 올리기`}
        className="flex h-8 min-w-0 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7]"
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <div className="relative h-10 min-w-0 overflow-hidden border border-[#CAD3DF] bg-white">
        <input
          value={displayValue}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const next = Number(event.target.value.replace(/\D/g, ""));
            if (Number.isFinite(next)) onChange(next);
          }}
          inputMode="numeric"
          aria-label={ariaLabel}
          className="peer absolute inset-0 z-10 h-full w-full bg-white text-center text-[16px] text-[#172033] opacity-0 outline-none transition-opacity focus:opacity-100"
          style={{ fontWeight: 760 }}
        />
        <span
          key={displayValue}
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-[16px] text-[#172033] peer-focus:opacity-0 [animation:hangyeol-time-roll_180ms_ease-out]"
          style={{ fontWeight: 760 }}
        >
          {displayValue}
        </span>
      </div>
      <button
        type="button"
        onClick={onDecrease}
        aria-label={`${ariaLabel} 내리기`}
        className="flex h-8 min-w-0 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7]"
      >
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}

function TimeWheelPeriodButton({
  period,
  onToggle,
}: {
  period: TimePeriod;
  onToggle: () => void;
}) {
  return (
    <div className="grid min-w-0 gap-1">
      <button
        type="button"
        onClick={onToggle}
        aria-label="오전 오후 변경"
        className="flex h-8 min-w-0 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7]"
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="relative h-10 min-w-0 overflow-hidden border border-[#CAD3DF] bg-white text-[14px] text-[#172033] outline-none transition hover:bg-[#F8FAFC] focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
        style={{ fontWeight: 760 }}
      >
        <span
          key={period}
          className="flex h-full items-center justify-center [animation:hangyeol-time-roll_180ms_ease-out]"
        >
          {period}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label="오전 오후 변경"
        className="flex h-8 min-w-0 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7]"
      >
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ScheduleDateTimePicker({
  settings,
  errorMessage,
  onChange,
}: {
  settings: ScheduledSendSettings;
  errorMessage: string | null;
  onChange: (next: ScheduledSendSettings) => void;
}) {
  const { hour12, minute, period } = parseScheduledTime(settings.sendTime);
  const updateTime = (nextHour: number, nextMinute: number, nextPeriod: TimePeriod) => {
    onChange({
      ...settings,
      enabled: true,
      sendTime: toScheduledTime(nextHour, nextMinute, nextPeriod),
    });
  };
  const updateDate = (nextDate: string) => {
    onChange({ ...settings, enabled: true, sendDate: nextDate });
  };
  const dateLabel = settings.sendDate.replaceAll("-", ".");
  const dateCannotGoPrev = settings.sendDate <= getTodayDateString();

  return (
    <div className="mt-3 space-y-3">
      <style>
        {`@keyframes hangyeol-time-roll {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }`}
      </style>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <div className="min-w-0 border border-[#D8DEE8] bg-white p-3">
          <p className="text-[12px] text-[#677180]" style={{ fontWeight: 720 }}>
            발송 날짜
          </p>
          <div className="mt-2 grid min-w-0 grid-cols-[40px_minmax(0,1fr)_40px] gap-2">
            <button
              type="button"
              onClick={() => updateDate(shiftDateString(settings.sendDate, -1))}
              disabled={dateCannotGoPrev}
              aria-label="전날"
              className="flex h-9 w-9 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7] disabled:cursor-not-allowed disabled:text-[#C7D0DC]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              min={getTodayDateString()}
              value={settings.sendDate}
              onChange={(event) => updateDate(event.target.value)}
              className="h-9 min-w-0 w-full border border-[#CAD3DF] bg-white px-2 text-center text-[13px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
            />
            <button
              type="button"
              onClick={() => updateDate(shiftDateString(settings.sendDate, 1))}
              aria-label="다음날"
              className="flex h-9 w-9 items-center justify-center border border-[#D8DEE8] bg-[#F8FAFC] text-[#4E5866] transition hover:bg-[#EEF2F7]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-[11.5px] text-[#7A8898]">{dateLabel} 발송으로 설정됩니다.</p>
        </div>

        <div className="min-w-0 border border-[#D8DEE8] bg-white p-3">
          <p className="text-[12px] text-[#677180]" style={{ fontWeight: 720 }}>
            발송 시간
          </p>
          <div className="mt-2 grid min-w-0 grid-cols-3 gap-2">
            <TimeWheelNumberInput
              value={hour12}
              ariaLabel="예약 시"
              onIncrease={() => updateTime(hour12 >= 12 ? 1 : hour12 + 1, minute, period)}
              onDecrease={() => updateTime(hour12 <= 1 ? 12 : hour12 - 1, minute, period)}
              onChange={(next) => updateTime(next, minute, period)}
            />
            <TimeWheelNumberInput
              value={minute}
              ariaLabel="예약 분"
              onIncrease={() => updateTime(hour12, minute >= 59 ? 0 : minute + 1, period)}
              onDecrease={() => updateTime(hour12, minute <= 0 ? 59 : minute - 1, period)}
              onChange={(next) => updateTime(hour12, next, period)}
            />
            <TimeWheelPeriodButton
              period={period}
              onToggle={() => updateTime(hour12, minute, period === "AM" ? "PM" : "AM")}
            />
          </div>
        </div>
      </div>
      {errorMessage ? (
        <p className="border border-[#F2C8C4] bg-[#FFF3F1] px-3 py-2 text-[12.5px] text-[#B23A3A]" style={{ fontWeight: 720 }}>
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
