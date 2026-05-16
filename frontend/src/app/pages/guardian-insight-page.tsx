import {
  Activity,
  Bell,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FileText,
  HeartPulse,
  Home,
  LoaderCircle,
  Sparkles,
  Thermometer,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../lib/auth-api";
import {
  getGuardianPortalDetail,
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetail,
  type GuardianPortalResident,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";
type MetricMode = "all" | "bp" | "temp";

type ReportPoint = {
  detailId: number;
  recordDate: string;
  label: string;
  systolic: number | null;
  diastolic: number | null;
  temperature: number | null;
  activityScore: number;
  activityTitles: string[];
  programCount: number;
};

type WeekDayPoint = {
  date: string;
  label: string;
  systolic: number | null;
  diastolic: number | null;
  temperature: number | null;
};

type MonthWeekSummary = {
  label: string;
  range: string;
  bpAverage: number | null;
  diastolicAverage: number | null;
  tempAverage: number | null;
  healthScore: number | null;
  activityScore: number | null;
  recordCount: number;
};

const BRAND_NAME = "한결";
const CHART_W = 920;
const CHART_H = 360;
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path fill="currentColor" d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z" />
      <path fill="currentColor" d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z" />
      <path fill="currentColor" d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z" />
    </svg>
  );
}

function NotificationBell() {
  return (
    <span className="relative inline-flex h-10 w-10 items-center justify-center">
      <Bell className="h-6 w-6 text-[#0B1D38]" />
      <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F04452] px-1 text-[11px] leading-none text-white">
        3
      </span>
    </span>
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function child(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

function textValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function boolValue(value: unknown) {
  if (typeof value === "boolean") return value;
  const text = textValue(value).toLowerCase();
  return ["true", "y", "yes", "1", "o", "있음", "완료", "참여", "지원"].some((token) => text.includes(token));
}

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

function average(values: Array<number | null | undefined>) {
  const filtered = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (filtered.length === 0) return null;
  return filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
}

function round(value: number | null | undefined, digit = 0) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "-";
  return digit > 0 ? value.toFixed(digit) : `${Math.round(value)}`;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDate(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatShortDate(dateText: string) {
  const date = parseDate(dateText);
  if (!date) return dateText;
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

function formatWeekLabel(date: Date) {
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} (${WEEKDAY_LABELS[date.getDay()]})`;
}

function getRecentSevenDates(now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return date;
  });
}

function formatWeekRange(days: WeekDayPoint[]) {
  if (days.length === 0) return "";
  return `${formatShortDate(days[0].date)} - ${formatShortDate(days[days.length - 1].date)}`;
}

function parseVitalText(text: string) {
  const pressure = text.match(/(\d{2,3})\s*[\/／]\s*(\d{2,3})/);
  const temperature = text.match(/(3[5-9](?:\.\d+)?)\s*(?:℃|도|c|C)/) ?? text.match(/\b(3[5-9](?:\.\d+)?)\b/);
  return {
    systolic: pressure ? Number(pressure[1]) : null,
    diastolic: pressure ? Number(pressure[2]) : null,
    temperature: temperature ? Number(temperature[1]) : null,
  };
}

function bpStability(systolic: number | null, diastolic: number | null) {
  if (systolic === null && diastolic === null) return null;
  const sysScore = systolic === null ? 78 : 100 - Math.abs(systolic - 122) * 1.15;
  const diaScore = diastolic === null ? 78 : 100 - Math.abs(diastolic - 78) * 1.6;
  return clamp(average([sysScore, diaScore]) ?? 0, 45, 100);
}

function tempStability(temperature: number | null) {
  if (temperature === null) return null;
  return clamp(100 - Math.abs(temperature - 36.7) * 34, 45, 100);
}

function programTitle(program: GuardianPortalDetail["programs"][number]) {
  return (
    textValue(child(program.programRawData, "programName")) ||
    textValue(child(program.programRawData, "title")) ||
    textValue(child(program.programRawData, "rawText")) ||
    "프로그램 참여"
  );
}

function unique(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function mapDetailToPoint(detail: GuardianPortalDetail): ReportPoint {
  const current = isRecord(detail.currentText) ? detail.currentText : {};
  const raw = isRecord(detail.rawData) ? detail.rawData : {};
  const source = Object.keys(current).length > 0 ? current : raw;
  const sections = child(source, "sections");
  const physical = child(sections, "physicalSupport");
  const health = child(sections, "healthNursing");
  const recovery = child(sections, "functionalRecovery");
  const vital = parseVitalText(textValue(child(health, "bloodPressureTemperature")));
  const activityTitles = unique(
    detail.programs
      .filter((program) => program.attended !== false)
      .map(programTitle),
  );
  const programCount = activityTitles.length;
  const activityScore = clamp(
    (programCount > 0 ? 88 : 58) +
      Math.min(programCount * 4, 8) +
      (boolValue(child(physical, "walkCompanion")) ? 5 : 0) +
      (boolValue(child(physical, "outingCompanion")) ? 5 : 0) +
      (boolValue(child(recovery, "adlTraining")) ? 4 : 0) +
      (boolValue(child(recovery, "cognitiveTraining")) ? 4 : 0) +
      (boolValue(child(recovery, "physicalTherapy")) ? 4 : 0),
    55,
    100,
  );

  return {
    detailId: detail.detailId,
    recordDate: detail.recordDate,
    label: formatShortDate(detail.recordDate),
    systolic: vital.systolic,
    diastolic: vital.diastolic,
    temperature: vital.temperature,
    activityScore,
    activityTitles,
    programCount,
  };
}

function mergeWeekPoints(points: ReportPoint[], weekDates: Date[]): WeekDayPoint[] {
  return weekDates.map((date) => {
    const key = dateKey(date);
    const matches = points.filter((point) => point.recordDate === key);
    return {
      date: key,
      label: formatWeekLabel(date),
      systolic: average(matches.map((point) => point.systolic)),
      diastolic: average(matches.map((point) => point.diastolic)),
      temperature: average(matches.map((point) => point.temperature)),
    };
  });
}

function normalizeMetric(point: WeekDayPoint, metric: "bp" | "temp") {
  if (metric === "bp") {
    if (point.systolic === null) return null;
    return clamp(((point.systolic - 90) / 70) * 100);
  }
  if (point.temperature === null) return null;
  return clamp(((point.temperature - 35.5) / 3.2) * 100);
}

function linePath(points: WeekDayPoint[], metric: "bp" | "temp") {
  const valid = points
    .map((point, index) => ({ point, index, value: normalizeMetric(point, metric) }))
    .filter((item): item is { point: WeekDayPoint; index: number; value: number } => item.value !== null);
  if (valid.length === 0) return "";
  return valid
    .map((item, pathIndex) => {
      const x = (item.index / 6) * CHART_W;
      const y = CHART_H - (item.value / 100) * CHART_H;
      return `${pathIndex === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function metricPointPosition(point: WeekDayPoint, index: number, metric: "bp" | "temp") {
  const value = normalizeMetric(point, metric);
  if (value === null) return null;
  return {
    x: (index / 6) * CHART_W,
    y: CHART_H - (value / 100) * CHART_H,
  };
}

function metricStrong(metric: "bp" | "temp", active: MetricMode) {
  return active === "all" || active === metric;
}

function getMonthWeeks(points: ReportPoint[], now = new Date()): MonthWeekSummary[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();

  return [0, 1, 2, 3].map((weekIndex) => {
    const startDay = weekIndex * 7 + 1;
    const endDay = weekIndex === 3 ? lastDay : Math.min(lastDay, startDay + 6);
    const weekPoints = points.filter((point) => {
      const date = parseDate(point.recordDate);
      if (!date) return false;
      return date.getFullYear() === year && date.getMonth() === month && date.getDate() >= startDay && date.getDate() <= endDay;
    });
    const bpScores = weekPoints.map((point) => bpStability(point.systolic, point.diastolic));
    const tempScores = weekPoints.map((point) => tempStability(point.temperature));
    const healthScore = average([average(bpScores), average(tempScores)]);

    return {
      label: `${weekIndex + 1}주`,
      range: `${startDay}일-${endDay}일`,
      bpAverage: average(weekPoints.map((point) => point.systolic)),
      diastolicAverage: average(weekPoints.map((point) => point.diastolic)),
      tempAverage: average(weekPoints.map((point) => point.temperature)),
      healthScore,
      activityScore: average(weekPoints.map((point) => point.activityScore)),
      recordCount: weekPoints.length,
    };
  });
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: "bp" | "temp" | "activity";
  label: string;
  value: string;
  tone: "blue" | "pink" | "green";
}) {
  const Icon = icon === "bp" ? HeartPulse : icon === "temp" ? Thermometer : Activity;
  const toneClass =
    tone === "blue"
      ? "bg-[#EAF3FF] text-[#246DB8]"
      : tone === "pink"
        ? "bg-[#FFF0F5] text-[#D94A72]"
        : "bg-[#E5F2EB] text-[#23734F]";

  return (
    <article className="rounded-[12px] border border-[#D8E1EC] bg-white p-4 shadow-[0_16px_40px_-34px_rgba(15,34,62,0.45)]">
      <div className={`flex h-11 w-11 items-center justify-center rounded-[10px] ${toneClass}`}>
        <Icon className="h-6 w-6" />
      </div>
      <p className="mt-4 text-[13px] text-[#66758A]" style={{ fontWeight: 760 }}>
        {label}
      </p>
      <p className="mt-1 text-[25px] text-[#07162E]" style={{ fontWeight: 950 }}>
        {value}
      </p>
    </article>
  );
}

function MetricButton({
  metric,
  label,
  color,
  selectedMetric,
  onSelect,
  onHover,
}: {
  metric: MetricMode;
  label: string;
  color: string;
  selectedMetric: MetricMode;
  onSelect: (metric: MetricMode) => void;
  onHover: (metric: MetricMode | null) => void;
}) {
  const selected = selectedMetric === metric;
  return (
    <button
      type="button"
      onClick={() => onSelect(metric)}
      onMouseEnter={() => onHover(metric)}
      onMouseLeave={() => onHover(null)}
      className={`inline-flex h-11 items-center gap-2 rounded-[8px] border px-4 text-[15px] transition ${
        selected ? "border-[#071D36] bg-[#071D36] text-white" : "border-[#C7D1DE] bg-white text-[#344054] hover:border-[#23734F]"
      }`}
      style={{ fontWeight: 850 }}
    >
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </button>
  );
}

function WeekVitalChart({
  days,
  selectedMetric,
  onSelectMetric,
}: {
  days: WeekDayPoint[];
  selectedMetric: MetricMode;
  onSelectMetric: (metric: MetricMode) => void;
}) {
  const [hoverMetric, setHoverMetric] = useState<MetricMode | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const activeMetric = hoverMetric ?? selectedMetric;
  const bpPath = linePath(days, "bp");
  const tempPath = linePath(days, "temp");
  const hoverDay = hoverIndex === null ? null : days[hoverIndex] ?? null;
  const weekSystolic = average(days.map((day) => day.systolic));
  const weekDiastolic = average(days.map((day) => day.diastolic));
  const weekTemp = average(days.map((day) => day.temperature));
  const hasData = days.some((day) => day.systolic !== null || day.temperature !== null);

  return (
    <section className="rounded-[14px] border border-[#C6D1DE] bg-white p-4 shadow-[0_22px_70px_-46px_rgba(15,34,62,0.45)] md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-[15px] text-[#23734F]" style={{ fontWeight: 900 }}>
            이번 주 건강 흐름
          </p>
          <h2 className="mt-2 break-keep text-[30px] leading-tight text-[#07162E] md:text-[44px]" style={{ fontWeight: 950 }}>
            혈압과 체온을 한 그래프에서 확인해요
          </h2>
          <p className="mt-3 max-w-[780px] break-keep text-[15px] leading-relaxed text-[#526072]">
            {formatWeekRange(days)} 기준입니다. 색상 버튼을 누르거나 마우스를 올리면 해당 선만 진하게 강조됩니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MetricButton metric="all" label="전체 보기" color="#071D36" selectedMetric={selectedMetric} onSelect={onSelectMetric} onHover={setHoverMetric} />
          <MetricButton metric="bp" label="혈압" color="#246DB8" selectedMetric={selectedMetric} onSelect={onSelectMetric} onHover={setHoverMetric} />
          <MetricButton metric="temp" label="체온" color="#E15A7D" selectedMetric={selectedMetric} onSelect={onSelectMetric} onHover={setHoverMetric} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <StatCard icon="bp" label="이번 주 평균 혈압" value={weekSystolic ? `${round(weekSystolic)}/${round(weekDiastolic)}` : "-"} tone="blue" />
        <StatCard icon="temp" label="이번 주 평균 체온" value={weekTemp ? `${round(weekTemp, 1)}℃` : "-"} tone="pink" />
        <StatCard icon="activity" label="기록된 날짜" value={`${days.filter((day) => day.systolic !== null || day.temperature !== null).length}일`} tone="green" />
      </div>

      {!hasData ? (
        <p className="mt-6 rounded-[10px] border border-dashed border-[#C6D1DE] bg-[#F8FAFC] p-5 text-[15px] text-[#66758A]">
          이번 주 혈압/체온 기록이 아직 없습니다. 기록이 들어오면 이 그래프에 자동으로 이어집니다.
        </p>
      ) : null}

      <div className="mt-7 overflow-x-auto">
        <svg viewBox={`-62 -20 ${CHART_W + 124} ${CHART_H + 96}`} className="h-[430px] min-w-[940px] overflow-visible">
          <defs>
            <linearGradient id="bpGlow" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#8EC7FF" />
              <stop offset="100%" stopColor="#246DB8" />
            </linearGradient>
            <linearGradient id="tempGlow" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#FFB5C8" />
              <stop offset="100%" stopColor="#E15A7D" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3, 4].map((row) => {
            const y = (row / 4) * CHART_H;
            return <line key={row} x1="0" x2={CHART_W} y1={y} y2={y} stroke="#E4EAF1" strokeDasharray="5 5" />;
          })}
          {days.map((day, index) => {
            const x = (index / 6) * CHART_W;
            return <line key={`col-${day.date}`} x1={x} x2={x} y1="0" y2={CHART_H} stroke="#F0F3F7" />;
          })}

          {[0, 1, 2, 3, 4].map((row) => {
            const y = (row / 4) * CHART_H;
            const bpLabel = [160, 142, 125, 108, 90][row];
            const tempLabel = [38.7, 37.9, 37.1, 36.3, 35.5][row];
            return (
              <g key={`axis-${row}`}>
                <text x="-16" y={y + 5} textAnchor="end" className="fill-[#246DB8] text-[12px]" style={{ fontWeight: 780 }}>
                  {bpLabel}
                </text>
                <text x={CHART_W + 16} y={y + 5} className="fill-[#E15A7D] text-[12px]" style={{ fontWeight: 780 }}>
                  {tempLabel}℃
                </text>
              </g>
            );
          })}

          <path
            key={`bp-${activeMetric}-${bpPath}`}
            d={bpPath}
            fill="none"
            stroke="url(#bpGlow)"
            strokeWidth={metricStrong("bp", activeMetric) ? 7 : 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="report-line"
            opacity={metricStrong("bp", activeMetric) ? 1 : 0.16}
          />
          <path
            key={`temp-${activeMetric}-${tempPath}`}
            d={tempPath}
            fill="none"
            stroke="url(#tempGlow)"
            strokeWidth={metricStrong("temp", activeMetric) ? 7 : 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="report-line report-line-delay"
            opacity={metricStrong("temp", activeMetric) ? 1 : 0.16}
          />

          {days.map((day, index) => {
            const x = (index / 6) * CHART_W;
            const bpPos = metricPointPosition(day, index, "bp");
            const tempPos = metricPointPosition(day, index, "temp");
            return (
              <g key={day.date}>
                <rect
                  x={x - 48}
                  y="-14"
                  width="96"
                  height={CHART_H + 62}
                  fill="transparent"
                  onMouseEnter={() => setHoverIndex(index)}
                  onMouseLeave={() => setHoverIndex(null)}
                />
                {bpPos ? (
                  <circle
                    cx={bpPos.x}
                    cy={bpPos.y}
                    r={metricStrong("bp", activeMetric) ? 8 : 5}
                    fill="#fff"
                    stroke="#246DB8"
                    strokeWidth="4"
                    opacity={metricStrong("bp", activeMetric) ? 1 : 0.22}
                    className="report-point"
                  />
                ) : null}
                {tempPos ? (
                  <circle
                    cx={tempPos.x}
                    cy={tempPos.y}
                    r={metricStrong("temp", activeMetric) ? 8 : 5}
                    fill="#fff"
                    stroke="#E15A7D"
                    strokeWidth="4"
                    opacity={metricStrong("temp", activeMetric) ? 1 : 0.22}
                    className="report-point"
                  />
                ) : null}
                <text x={x} y={CHART_H + 38} textAnchor="middle" className="fill-[#526072] text-[13px]" style={{ fontWeight: 820 }}>
                  {day.label}
                </text>
              </g>
            );
          })}

          {hoverDay ? (
            <g transform={`translate(${Math.min(CHART_W - 190, Math.max(0, ((hoverIndex ?? 0) / 6) * CHART_W - 95))}, 16)`}>
              <rect width="190" height="92" rx="10" fill="#071D36" opacity="0.94" />
              <text x="16" y="28" className="fill-white text-[14px]" style={{ fontWeight: 900 }}>
                {hoverDay.label}
              </text>
              <text x="16" y="56" className="fill-[#CFE5FF] text-[13px]" style={{ fontWeight: 760 }}>
                혈압 {hoverDay.systolic ? `${round(hoverDay.systolic)}/${round(hoverDay.diastolic)}` : "기록 없음"}
              </text>
              <text x="16" y="77" className="fill-[#FFD7E2] text-[13px]" style={{ fontWeight: 760 }}>
                체온 {hoverDay.temperature ? `${round(hoverDay.temperature, 1)}℃` : "기록 없음"}
              </text>
            </g>
          ) : null}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-[13px] text-[#66758A]">
        <span className="rounded-full bg-[#EAF3FF] px-3 py-1 text-[#246DB8]" style={{ fontWeight: 800 }}>
          왼쪽 축: 혈압
        </span>
        <span className="rounded-full bg-[#FFF0F5] px-3 py-1 text-[#D94A72]" style={{ fontWeight: 800 }}>
          오른쪽 축: 체온
        </span>
      </div>
    </section>
  );
}

function MonthAverageChart({ weeks }: { weeks: MonthWeekSummary[] }) {
  const maxScore = Math.max(100, ...weeks.map((week) => Math.max(week.healthScore ?? 0, week.activityScore ?? 0)));

  return (
    <section className="mt-8 border-y border-[#D8E1EC] bg-[#F8FAFC] py-8 md:py-10">
      <div className="mx-auto max-w-[1440px] px-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[15px] text-[#23734F]" style={{ fontWeight: 900 }}>
              월간 4주 평균
            </p>
            <h2 className="mt-2 break-keep text-[28px] text-[#07162E] md:text-[36px]" style={{ fontWeight: 950 }}>
              한 달을 4주로 나누어 평균 흐름을 봐요
            </h2>
          </div>
          <p className="max-w-[560px] break-keep text-[15px] leading-relaxed text-[#526072]">
            매일 기록이 오지 않아도, 도착한 기록만 모아 주차별 평균을 계산합니다.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {weeks.map((week, index) => {
            const healthHeight = week.healthScore === null ? 8 : Math.max(10, (week.healthScore / maxScore) * 100);
            const activityHeight = week.activityScore === null ? 8 : Math.max(10, (week.activityScore / maxScore) * 100);
            return (
              <article key={week.label} className="rounded-[12px] border border-[#D8E1EC] bg-white p-4 shadow-[0_18px_50px_-38px_rgba(15,34,62,0.32)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[20px] text-[#07162E]" style={{ fontWeight: 940 }}>
                      {week.label}
                    </p>
                    <p className="mt-1 text-[13px] text-[#66758A]">{week.range}</p>
                  </div>
                  <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[12px] text-[#526072]" style={{ fontWeight: 850 }}>
                    {week.recordCount}건
                  </span>
                </div>

                <div className="mt-6 flex h-[190px] items-end justify-center gap-5 rounded-[10px] bg-[#F6F8FB] px-4 py-4">
                  <div className="flex h-full flex-1 flex-col justify-end">
                    <div className="report-bar rounded-t-[8px] bg-[#246DB8]" style={{ height: `${healthHeight}%`, animationDelay: `${index * 100}ms` }} />
                  </div>
                  <div className="flex h-full flex-1 flex-col justify-end">
                    <div className="report-bar rounded-t-[8px] bg-[#29A677]" style={{ height: `${activityHeight}%`, animationDelay: `${index * 100 + 80}ms` }} />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[12px] text-[#66758A]">건강 평균</p>
                    <p className="text-[22px] text-[#07162E]" style={{ fontWeight: 930 }}>
                      {week.healthScore === null ? "-" : round(week.healthScore)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#66758A]">활동 점수</p>
                    <p className="text-[22px] text-[#07162E]" style={{ fontWeight: 930 }}>
                      {week.activityScore === null ? "-" : round(week.activityScore)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 break-keep text-[13px] leading-relaxed text-[#66758A]">
                  혈압 {week.bpAverage ? `${round(week.bpAverage)}/${round(week.diastolicAverage)}` : "-"} · 체온{" "}
                  {week.tempAverage ? `${round(week.tempAverage, 1)}℃` : "-"}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap gap-3 text-[13px]">
          <span className="inline-flex items-center gap-2 text-[#246DB8]" style={{ fontWeight: 820 }}>
            <span className="h-3 w-3 rounded-full bg-[#246DB8]" />
            건강 평균
          </span>
          <span className="inline-flex items-center gap-2 text-[#23734F]" style={{ fontWeight: 820 }}>
            <span className="h-3 w-3 rounded-full bg-[#29A677]" />
            활동 점수
          </span>
        </div>
      </div>
    </section>
  );
}

function ActivityShowcase({ points }: { points: ReportPoint[] }) {
  const now = new Date();
  const monthPoints = points.filter((point) => {
    const date = parseDate(point.recordDate);
    return date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  });
  const activityCounts = new Map<string, number>();
  monthPoints.forEach((point) => {
    point.activityTitles.forEach((title) => activityCounts.set(title, (activityCounts.get(title) ?? 0) + 1));
  });
  const activities = Array.from(activityCounts.entries())
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count);
  const totalCount = activities.reduce((sum, item) => sum + item.count, 0);
  const activeDays = monthPoints.filter((point) => point.programCount > 0).length;
  const averageActivity = average(monthPoints.map((point) => point.activityScore));

  return (
    <section className="py-9 md:py-12">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="flex items-center gap-2 text-[15px] text-[#23734F]" style={{ fontWeight: 900 }}>
            <Sparkles className="h-5 w-5" />
            이번 달 참여하신 활동 목록
          </p>
          <h2 className="mt-2 break-keep text-[30px] text-[#07162E] md:text-[40px]" style={{ fontWeight: 950 }}>
            참여하신 활동을 보기 좋게 모았어요
          </h2>
          <p className="mt-3 max-w-[720px] break-keep text-[15px] leading-relaxed text-[#526072]">
            활동 기록은 보호자님이 안심하실 수 있도록 긍정적으로 반영했습니다. 프로그램에 조금이라도 참여하셨다면 활동 점수에 높게 담깁니다.
          </p>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:min-w-[360px] sm:grid-cols-3">
          <div className="rounded-[12px] bg-[#071D36] p-4 text-white">
            <p className="text-[13px] text-white/75">참여 활동</p>
            <p className="mt-1 text-[34px]" style={{ fontWeight: 950 }}>
              {totalCount}회
            </p>
          </div>
          <div className="rounded-[12px] bg-[#E5F2EB] p-4 text-[#123D2B]">
            <p className="text-[13px] text-[#23734F]">활동한 날</p>
            <p className="mt-1 text-[34px]" style={{ fontWeight: 950 }}>
              {activeDays}일
            </p>
          </div>
          <div className="rounded-[12px] bg-[#FFF7E2] p-4 text-[#714B00]">
            <p className="text-[13px] text-[#9A6A00]">활동 점수</p>
            <p className="mt-1 text-[34px]" style={{ fontWeight: 950 }}>
              {averageActivity === null ? "-" : round(averageActivity)}
            </p>
          </div>
        </div>
      </div>

      {activities.length > 0 ? (
        <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity, index) => (
            <article key={activity.title} className="report-fade-up rounded-[10px] border border-[#D8E1EC] bg-white p-4" style={{ animationDelay: `${index * 90}ms` }}>
              <div className="flex items-center justify-between gap-3">
                <span className="break-keep text-[17px] text-[#07162E]" style={{ fontWeight: 900 }}>
                  {activity.title}
                </span>
                <span className="rounded-full bg-[#E5F2EB] px-3 py-1 text-[14px] text-[#23734F]" style={{ fontWeight: 900 }}>
                  {activity.count}회
                </span>
              </div>
              <div className="mt-4 h-2.5 rounded-full bg-[#E1E7EF]">
                <div className="report-width h-full rounded-full bg-[#29A677]" style={{ width: `${Math.max(24, Math.min(100, activity.count * 24))}%` }} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-[10px] border border-dashed border-[#C6D1DE] bg-[#F8FAFC] p-5 text-[15px] text-[#66758A]">
          이번 달 프로그램 참여 기록이 아직 없습니다. 기록이 들어오면 활동 목록과 참여 횟수가 여기에 표시됩니다.
        </p>
      )}
    </section>
  );
}

export function GuardianInsightPage() {
  const [guardianName, setGuardianName] = useState("보호자");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [points, setPoints] = useState<ReportPoint[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedMetric, setSelectedMetric] = useState<MetricMode>("all");

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        const nextName = user.nickname?.trim() || user.name.trim();
        if (nextName) setGuardianName(nextName);
      })
      .catch(() => undefined);

    let cancelled = false;
    setLoadState("loading");
    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        setSelectedResidentId(response.residents[0]?.residentId ?? null);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadState("error");
        setErrorMessage("연결된 어르신 정보를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedResidentId === null) {
      setPoints([]);
      setLoadState("ready");
      return;
    }

    let cancelled = false;
    setLoadState("loading");
    setErrorMessage("");

    const selectedResident = residents.find((resident) => resident.residentId === selectedResidentId);
    listGuardianPortalDetails(selectedResidentId)
      .then(async (response) => {
        if (cancelled) return;
        const ordered = [...response.details].sort((a, b) => b.recordDate.localeCompare(a.recordDate) || b.detailId - a.detailId);
        const detailResponses = await Promise.all(
          ordered.slice(0, 60).map((summary) =>
            getGuardianPortalDetail(summary.residentId, summary.detailId, selectedResident?.facilityId ?? 0),
          ),
        );
        if (cancelled) return;
        setPoints(detailResponses.map(mapDetailToPoint).sort((a, b) => a.recordDate.localeCompare(b.recordDate)));
        setLoadState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setPoints([]);
        setLoadState("error");
        setErrorMessage("변화 리포트 데이터를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [residents, selectedResidentId]);

  const selectedResident = residents.find((resident) => resident.residentId === selectedResidentId) ?? null;
  const weekDays = useMemo(() => mergeWeekPoints(points, getRecentSevenDates()), [points]);
  const monthSummaries = useMemo(() => getMonthWeeks(points), [points]);
  const isLoading = loadState === "loading";

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <style>
        {`
          @keyframes report-line { from { stroke-dashoffset: 1180; } to { stroke-dashoffset: 0; } }
          @keyframes report-point { from { opacity: 0; transform: scale(.45); } to { opacity: 1; transform: scale(1); } }
          @keyframes report-up { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes report-grow { from { transform: scaleY(0); opacity: .3; } to { transform: scaleY(1); opacity: 1; } }
          @keyframes report-width { from { width: 0; } }
          .report-line { stroke-dasharray: 1180; stroke-dashoffset: 1180; animation: report-line 1.15s cubic-bezier(.2,.8,.2,1) forwards; transition: opacity .25s ease, stroke-width .25s ease; }
          .report-line-delay { animation-delay: 120ms; }
          .report-point { transform-box: fill-box; transform-origin: center; animation: report-point .45s ease-out both; transition: opacity .25s ease, r .25s ease; }
          .report-fade-up { animation: report-up .65s ease-out both; }
          .report-bar { transform-origin: bottom; animation: report-grow .82s cubic-bezier(.2,.8,.2,1) both; }
          .report-width { animation: report-width .85s ease-out both; }
        `}
      </style>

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
              <ClipboardList className="h-5 w-5 text-[#5A6880]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#5A6880]" />
              프로그램 일정
            </a>
            <a href="/guardian/portal/insights" className="flex h-full items-center gap-2 border-b-[3px] border-[#23734F]">
              <FileText className="h-5 w-5 text-[#23734F]" />
              변화 리포트
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-3 md:ml-8">
            <NotificationBell />
            <a href="/guardian/portal/mypage" className="hidden items-center gap-2 text-[15px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
              {guardianName}님
              <ChevronDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-5 py-7 md:py-9">
        <section className="report-fade-up pb-7">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="flex items-center gap-2 text-[16px] text-[#23734F]" style={{ fontWeight: 900 }}>
                <TrendingUp className="h-5 w-5" />
                변화 리포트
              </p>
              <h1 className="mt-4 break-keep text-[34px] leading-tight text-[#07162E] md:text-[56px]" style={{ fontWeight: 950 }}>
                이번 주 변화부터 한 달 흐름까지 확인해요
              </h1>
              <p className="mt-4 max-w-[820px] break-keep text-[17px] leading-relaxed text-[#526072]">
                오늘 기준 최근 7일의 혈압과 체온을 한 그래프에 모았습니다. 아래에는 이번 달 4주 평균과 활동 참여 기록을 함께 보여드립니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {residents.map((resident) => {
                const selected = resident.residentId === selectedResidentId;
                return (
                  <button
                    key={resident.residentId}
                    type="button"
                    onClick={() => setSelectedResidentId(resident.residentId)}
                    className={`h-11 rounded-[8px] border px-5 text-[15px] ${selected ? "border-[#23734F] bg-[#23734F] text-white" : "border-[#C7D1DE] bg-white text-[#344054]"}`}
                    style={{ fontWeight: 850 }}
                  >
                    {resident.residentName}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {isLoading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-[12px] border border-[#D8E1EC] bg-[#F8FAFC] text-[#526072]">
            <LoaderCircle className="mr-2 h-5 w-5 animate-spin" />
            리포트 데이터를 정리하고 있습니다.
          </div>
        ) : null}

        {loadState === "error" ? (
          <p className="rounded-[12px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">{errorMessage}</p>
        ) : null}

        {!isLoading && loadState !== "error" && points.length === 0 ? (
          <p className="rounded-[12px] border border-dashed border-[#C6D1DE] bg-[#F8FAFC] p-6 text-[16px] text-[#66758A]">
            {selectedResident ? `${selectedResident.residentName}님의 변화 리포트로 만들 기록이 아직 없습니다.` : "연결된 어르신 정보가 없습니다."}
          </p>
        ) : null}

        {!isLoading && points.length > 0 ? (
          <>
            <WeekVitalChart days={weekDays} selectedMetric={selectedMetric} onSelectMetric={setSelectedMetric} />
            <MonthAverageChart weeks={monthSummaries} />
            <ActivityShowcase points={points} />
          </>
        ) : null}
      </main>
    </div>
  );
}
