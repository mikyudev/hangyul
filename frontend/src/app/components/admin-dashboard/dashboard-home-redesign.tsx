import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileSpreadsheet,
  HeartPulse,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  deleteMonthlyProgram,
  getMonthlyProgram,
  guardiansUploadDecision,
  monthlyProgramDecision,
  residentsUploadDecision,
  uploadMonthlyPrograms,
  uploadGuardians,
  uploadResidents,
  type GuardianBaseUploadResult,
  type MonthlyProgramDetail,
  type MonthlyProgramRawProgram,
  type MonthlyProgramUploadResult,
  type ResidentBaseUploadResult,
} from "../../lib/records-api";
import { listGuardians, listResidents } from "../../lib/management-api";
import { ApiError } from "../../lib/api-client";
import {
  clearScheduledReservationSummary,
  getScheduledReservationSummary,
} from "../../lib/notification-settings";
import { DuplicateDecisionModal } from "../admin-setup/duplicate-decision-modal";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { categoryDotColor, initialNotices } from "../../lib/notices";
import { PwaInstallButton } from "./pwa-install-button";

type UploadKey = "residents" | "guardians" | "schedule";
type BaseUploadKey = Exclude<UploadKey, "schedule">;
type HeroCardConfig = {
  id: UploadKey;
  title: string;
  desc: string;
  required: string;
  icon: LucideIcon;
};
type WidgetSpan = "col-span-3" | "col-span-4" | "col-span-6" | "col-span-12";

type DashboardUploadResults = {
  residents: ResidentBaseUploadResult | null;
  guardians: GuardianBaseUploadResult | null;
};

type DashboardUploadResultsCache = DashboardUploadResults & {
  savedAt: number;
  version: 1;
};

const dashboardUploadResultsKey = "hangyeol:dashboard-upload-results";
const dashboardUploadResultsMaxAgeMs = 30 * 60 * 1000;

function readDashboardUploadResults(): DashboardUploadResults {
  if (typeof window === "undefined") {
    return { residents: null, guardians: null };
  }
  try {
    const raw = window.sessionStorage.getItem(dashboardUploadResultsKey);
    if (!raw) return { residents: null, guardians: null };
    const parsed = JSON.parse(raw) as Partial<DashboardUploadResultsCache>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== "number" ||
      Date.now() - parsed.savedAt > dashboardUploadResultsMaxAgeMs
    ) {
      window.sessionStorage.removeItem(dashboardUploadResultsKey);
      return { residents: null, guardians: null };
    }
    return {
      residents: parsed.residents ?? null,
      guardians: parsed.guardians ?? null,
    };
  } catch {
    return { residents: null, guardians: null };
  }
}

function writeDashboardUploadResults(results: DashboardUploadResults) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      dashboardUploadResultsKey,
      JSON.stringify({ ...results, savedAt: Date.now(), version: 1 }),
    );
  } catch {
    // Upload summaries are a UI convenience; failing to cache them should not block uploads.
  }
}

function formatReservationNoticeTime(scheduledAt: string) {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  if (sameDay(date, now)) return `오늘 ${time}`;
  if (sameDay(date, tomorrow)) return `내일 ${time}`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${time}`;
}

function formatReservationCompleteTime(scheduledAt: string) {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return null;
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return `${month}월 ${day}일 ${time}`;
}

function ScheduledReservationStatus() {
  const [reservationSummary, setReservationSummary] = useState(() => getScheduledReservationSummary());

  useEffect(() => {
    const refresh = () => {
      setReservationSummary(getScheduledReservationSummary());
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const scheduledTime = reservationSummary ? new Date(reservationSummary.scheduledAt).getTime() : null;
  const reservationCompleted = typeof scheduledTime === "number" && Number.isFinite(scheduledTime) && scheduledTime <= Date.now();

  useEffect(() => {
    if (!reservationSummary || reservationCompleted || typeof scheduledTime !== "number" || !Number.isFinite(scheduledTime)) return;
    const delay = Math.max(0, scheduledTime - Date.now()) + 500;
    const timer = window.setTimeout(() => {
      setReservationSummary(getScheduledReservationSummary());
    }, Math.min(delay, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [reservationCompleted, reservationSummary, scheduledTime]);

  if (!reservationSummary || typeof scheduledTime !== "number" || !Number.isFinite(scheduledTime)) return null;

  const noticeTime = formatReservationNoticeTime(reservationSummary.scheduledAt) ?? reservationSummary.scheduledAtLabel;
  const completeTime = formatReservationCompleteTime(reservationSummary.scheduledAt) ?? reservationSummary.scheduledAtLabel;
  const handleClose = () => {
    clearScheduledReservationSummary();
    setReservationSummary(null);
  };

  if (!reservationCompleted) {
    return (
      <div className="border border-[#D7E5D8] bg-[#F6FBF6] px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-white text-[#2F6B48]">
              <Clock className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[15px] text-[#172033]" style={{ fontWeight: 800 }}>
                예약 발송 대기 중
              </p>
              <p className="mt-1 text-[13px] text-[#477253]">
                {reservationSummary.recipientCount}명에게 보낼 알림톡이 {noticeTime}에 발송될 예정입니다.
              </p>
            </div>
          </div>
          <a
            href="/admin/workflow"
            className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            알림톡 발송으로 이동
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4">
      <div className="w-full max-w-[520px] border border-[#D7E5D8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]">
        <header className="flex items-center justify-between border-b border-[#E5EAF0] bg-[#F3F8F4] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-white text-[#2F6B48]">
              <Clock className="h-5 w-5" />
            </span>
            <p className="text-[16px] text-[#172033]" style={{ fontWeight: 800 }}>
              예약 발송이 완료되었습니다
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#4E5866] transition hover:bg-white hover:text-[#172033]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5">
          <p className="text-[15px] leading-relaxed text-[#263247]" style={{ fontWeight: 720 }}>
            {completeTime}에 예약한 {reservationSummary.recipientCount}명에게 알림톡이 발송되었습니다!
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#677180]">
            발송 내역에서 예약 발송 결과를 다시 확인할 수 있습니다.
          </p>
        </div>
        <div className="flex justify-end border-t border-[#E5EAF0] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="h-10 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}

const heroCards: HeroCardConfig[] = [
  {
    id: "residents",
    title: "입소자",
    desc: "입소자 기본 명단을 등록합니다.",
    required: "필수 컬럼: 이름, 생년월일, 장기요양등급, 호실, 입소일",
    icon: UserRound,
  },
  {
    id: "guardians",
    title: "보호자",
    desc: "보호자 연락처와 수신 채널을 연결합니다.",
    required: "필수 컬럼: 보호자명, 관계, 연락처, 입소자명, 수신 채널",
    icon: UsersRound,
  },
  {
    id: "schedule",
    title: "프로그램 일정",
    desc: "이번 달 운영 일정을 정리합니다.",
    required: "월간 프로그램 달력 양식: YYYY년 M월, 날짜별 프로그램명/시간",
    icon: CalendarDays,
  },
];

type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  color: string;
  time?: string;
  memo?: string;
};

type CalendarDraft = {
  title: string;
  hasTime: boolean;
  time: string;
  color: string;
  memo: string;
};

const calendarColorOptions = [
  { label: "돌봄", value: "#22C55E" },
  { label: "업무", value: "#256FC1" },
  { label: "가족", value: "#EF4444" },
  { label: "방문", value: "#8B5CF6" },
  { label: "운영", value: "#D58A42" },
  { label: "교육", value: "#14B8A6" },
];

const emptyCalendarDraft: CalendarDraft = {
  title: "",
  hasTime: true,
  time: "09:00",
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
  return /^\d{1,2}:\d{2}$/.test(text) ? text.padStart(5, "0") : undefined;
}

function uniqueLines(lines: Array<string | null | undefined>) {
  return Array.from(new Set(lines.filter((line): line is string => Boolean(line)))).join("\n");
}

function compareCalendarEvents(a: CalendarEvent, b: CalendarEvent) {
  const dateCompare = a.date.localeCompare(b.date);
  if (dateCompare !== 0) return dateCompare;
  return (a.time ?? "99:99").localeCompare(b.time ?? "99:99");
}

function resolveScheduleColor(program: MonthlyProgramRawProgram, index: number) {
  const source = `${program.category ?? ""} ${program.title ?? ""} ${program.rawText ?? ""}`;
  if (/인지|교육|학습|미술/.test(source)) return "#14B8A6";
  if (/신체|건강|운동|재활|체조/.test(source)) return "#22C55E";
  if (/음악|노래|여가|문화|생신|놀이/.test(source)) return "#8B5CF6";
  if (/가족|상담|면회/.test(source)) return "#EF4444";
  if (/방문|외부|봉사/.test(source)) return "#256FC1";
  return calendarColorOptions[index % calendarColorOptions.length].value;
}

function monthlyProgramToEvents(detail: MonthlyProgramDetail): CalendarEvent[] {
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

const ratioData = [
  { name: "일반", value: 61, color: "#22C55E" },
  { name: "특이사항", value: 7, color: "#D58A42" },
];
const mealAmountData = [
  { name: "정량", value: 8, color: "#22C55E" },
  { name: "반정량", value: 1, color: "#D58A42" },
  { name: "거부", value: 0, color: "#EF4444" },
];
const cognitiveData = [
  { name: "수행", value: 1, color: "#22C55E" },
  { name: "미수행", value: 4, color: "#E2E8F0" },
];
const mealPatternData = [
  { day: "04/01", value: 1, label: "기록 없음" },
  { day: "04/02", value: 2, label: "유동식/미음" },
  { day: "04/03", value: 4, label: "일반/다진/죽" },
  { day: "04/04", value: 2, label: "유동식" },
  { day: "04/05", value: 1, label: "기록 없음" },
];
const vitalsData = [
  { day: "04/01", temp: 36.4, bp: 122 },
  { day: "04/02", temp: 36.5, bp: 124 },
  { day: "04/03", temp: 36.7, bp: 126 },
  { day: "04/04", temp: 36.5, bp: 121 },
  { day: "04/05", temp: 36.6, bp: 123 },
];
const sendTrendData = [
  { day: "월", sent: 16 },
  { day: "화", sent: 14 },
  { day: "수", sent: 21 },
  { day: "목", sent: 17 },
  { day: "금", sent: 18 },
  { day: "토", sent: 0 },
  { day: "일", sent: 0 },
];
const floorData = [
  { floor: "2층", count: 18 },
  { floor: "3층", count: 24 },
  { floor: "4층", count: 16 },
  { floor: "치매안심", count: 10 },
];
const authorData = [
  { name: "이O자", count: 3 },
  { name: "김어쩔", count: 1 },
  { name: "임O수", count: 1 },
  { name: "박O현", count: 1 },
];
const serviceData = [
  { label: "건강관리", count: 0 },
  { label: "간호관리", count: 0 },
  { label: "응급서비스", count: 0 },
];
const statusDistribution = [
  { label: "검토 필요", value: 5, color: "#D58A42" },
  { label: "편집 필요", value: 3, color: "#8B5CF6" },
  { label: "송신 예정", value: 12, color: "#256FC1" },
  { label: "송신 완료", value: 18, color: "#22C55E" },
];
const totalStatus = statusDistribution.reduce((sum, item) => sum + item.value, 0);

function DashboardCard({
  id,
  title,
  span = "col-span-4",
  action,
  children,
}: {
  id: string;
  title: string;
  span?: WidgetSpan;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      data-widget-id={id}
      className={`${span} rounded-xl border border-slate-200 bg-white p-5 shadow-sm`}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        {action ?? <MoreVertical className="h-4 w-4 text-slate-400" />}
      </header>
      {children}
    </section>
  );
}

function MiniDonut({
  data,
  animationKey = "static",
}: {
  data: Array<{ name: string; value: number; color: string }>;
  animationKey?: string | number;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const cx = 60;
  const cy = 60;
  const radius = 43;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const gapAngle = 4;
  const gapLength = (gapAngle / 360) * circumference;

  const segments = useMemo(() => {
    let cumulativeAngle = 0;
    return data.map((entry) => {
      const fraction = entry.value / total;
      const segmentAngle = fraction * 360;
      const arcLength = Math.max(0, (segmentAngle / 360) * circumference - gapLength);
      const offset = -((cumulativeAngle / 360) * circumference) - gapLength / 2;
      cumulativeAngle += segmentAngle;
      return { entry, arcLength, offset };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, total]);

  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    setDrawn(false);
    const timer = window.setTimeout(() => setDrawn(true), 60);
    return () => window.clearTimeout(timer);
  }, [animationKey]);

  const segmentDuration = 520;
  const segmentStagger = 240;

  return (
    <div className="flex h-[120px] w-full items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-[120px] w-[120px]" role="img" aria-label="입소자 등급 비율">
        <g transform="rotate(-90 60 60)">
          {segments.map(({ entry, arcLength, offset }, index) => (
            <circle
              key={entry.name}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={entry.color}
              strokeWidth={strokeWidth}
              style={{
                strokeDasharray: drawn
                  ? `${arcLength} ${circumference}`
                  : `0 ${circumference}`,
                strokeDashoffset: offset,
                transition: `stroke-dasharray ${segmentDuration}ms cubic-bezier(0.22, 1, 0.36, 1) ${index * segmentStagger}ms`,
              }}
            >
              <title>{`${entry.name} ${entry.value}`}</title>
            </circle>
          ))}
        </g>
      </svg>
    </div>
  );
}

function easeOutCubic(progress: number) {
  return 1 - Math.pow(1 - progress, 3);
}

function useCountUp(target: number, duration = 1100, trigger: unknown = target) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      setValue(target);
      return;
    }

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }

    const start = performance.now();
    setValue(0);

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * easeOutCubic(progress)));

      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(tick);
      }
    };

    frameRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, trigger]);

  return value;
}

function UploadState({
  config,
  onUpload,
  uploading,
  errorMessage,
}: {
  config: HeroCardConfig;
  onUpload: (file: File) => void;
  uploading: boolean;
  errorMessage: string | null;
}) {
  const [dragging, setDragging] = useState(false);
  const Icon = config.icon;

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onUpload(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onUpload(file);
    event.target.value = "";
  }

  return (
    <div>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={uploading ? undefined : handleDrop}
        className={`mt-4 flex min-h-[184px] cursor-pointer flex-col items-center justify-center border border-dashed p-5 text-center transition ${
          uploading
            ? "cursor-not-allowed border-slate-300 bg-slate-50"
            : dragging
              ? "border-[#22C55E] bg-[#F0FDF4]"
              : "border-slate-300 bg-slate-50 hover:border-[#22C55E]"
        }`}
      >
        {uploading ? (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-[#22C55E]" />
            <p className="mt-3 text-sm font-semibold text-slate-900">업로드 중입니다</p>
            <p className="mt-1 text-xs text-slate-500">백엔드가 파일을 파싱하고 있어요.</p>
          </>
        ) : (
          <>
            <Icon className="h-8 w-8 text-[#22C55E]" />
            <p className="mt-3 text-sm font-semibold text-slate-900">엑셀 파일을 끌어다 놓으세요</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{config.required}</p>
            <span className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              엑셀 파일 선택
            </span>
          </>
        )}
        <input
          type="file"
          accept=".xlsx,.xls"
          className="sr-only"
          onChange={handleChange}
          disabled={uploading}
        />
      </label>
      {errorMessage ? (
        <p className="mt-2 text-xs text-rose-600">{errorMessage}</p>
      ) : null}
    </div>
  );
}

function ResidentMiniState({
  animationKey,
  totalCount,
  uploadResult,
}: {
  animationKey: number;
  totalCount: number;
  uploadResult: ResidentBaseUploadResult | null;
}) {
  const total = useCountUp(totalCount, 1200, animationKey);
  const stats = uploadResult
    ? [
        { label: "신규 등록", value: uploadResult.createdResidentCount, accent: true },
        { label: "기존", value: uploadResult.existingResidentCount },
        { label: "처리 행", value: uploadResult.totalRows },
      ]
    : null;

  return (
    <div key={animationKey} className="hangyeol-stat-enter mt-5 flex flex-1 flex-col">
      <div className="flex flex-1 items-center">
        <div className="space-y-2">
          <p className="text-[15px] leading-none font-medium text-slate-500">전체 입소자</p>
          <p className="flex items-end gap-1.5 text-[34px] leading-none font-bold tabular-nums text-slate-900">
            {total}
            <span className="pb-1 text-[15px] leading-none font-semibold text-slate-400">명</span>
          </p>
        </div>
      </div>
      {stats ? (
        <div className="grid grid-cols-3 gap-2.5 pt-5">
          {stats.map((stat) => (
            <UploadStat
              key={stat.label}
              label={stat.label}
              value={stat.value}
              accent={stat.accent}
              muted={stat.muted}
            />
          ))}
        </div>
      ) : (
        <p className="mt-5 border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
          현재 서버에 등록된 명단 기준입니다.
        </p>
      )}
    </div>
  );
}

function GuardianMiniState({
  animationKey,
  totalCount,
  uploadResult,
}: {
  animationKey: number;
  totalCount: number;
  uploadResult: GuardianBaseUploadResult | null;
}) {
  const linked = useCountUp(totalCount, 1200, animationKey);
  const stats = uploadResult
    ? [
        { label: "신규", value: uploadResult.createdGuardianCount, accent: true },
        { label: "기존", value: uploadResult.existingGuardianCount },
        { label: "연결", value: uploadResult.linkedResidentGuardianCount },
        { label: "미매칭", value: uploadResult.unmatchedResidentCount, muted: true },
      ]
    : null;

  return (
    <div key={animationKey} className="hangyeol-stat-enter mt-5 flex flex-1 flex-col">
      <div className="flex flex-1 items-center">
        <div className="space-y-2">
          <p className="text-[15px] leading-none font-medium text-slate-500">전체 보호자</p>
          <p className="flex items-end gap-1.5 text-[34px] leading-none font-bold tabular-nums text-slate-900">
            {linked}
            <span className="pb-1 text-[15px] leading-none font-semibold text-slate-400">명</span>
          </p>
        </div>
      </div>
      {stats ? (
        <div className={`grid gap-2.5 pt-5 ${stats.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
          {stats.map((stat) => (
            <UploadStat
              key={stat.label}
              label={stat.label}
              value={stat.value}
              accent={stat.accent}
              muted={stat.muted}
            />
          ))}
        </div>
      ) : (
        <p className="mt-5 border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
          현재 서버에 등록된 명단 기준입니다.
        </p>
      )}
      {uploadResult?.unmatchedResidentCount ? (
        <p className="mt-2 border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-800">
          미매칭은 보호자 파일의 입소자명과 생년월일이 현재 입소자 명단과 정확히 맞지 않을 때 생깁니다.
        </p>
      ) : null}
    </div>
  );
}

function UploadStat({
  label,
  value,
  accent,
  muted,
}: {
  label: string;
  value: number;
  accent?: boolean;
  muted?: boolean;
}) {
  const valueColor = accent ? "text-[#16A34A]" : muted ? "text-slate-400" : "text-slate-900";
  return (
    <div className="min-h-[58px] border border-slate-200 bg-white px-3 py-2.5">
      <p className="break-keep text-[12px] font-semibold text-slate-500">{label}</p>
      <p className={`mt-1.5 text-[22px] leading-none font-bold tabular-nums ${valueColor}`}>{value}</p>
    </div>
  );
}

function getTodayScheduleEvents(events: CalendarEvent[]) {
  const todayKey = formatDateKey(new Date());
  return events.filter((event) => event.date === todayKey).sort(compareCalendarEvents);
}

function ScheduleMiniState({ events, animationKey }: { events: CalendarEvent[]; animationKey: number }) {
  const todayEvents = getTodayScheduleEvents(events);

  return (
    <div key={animationKey} className="hangyeol-stat-enter mt-4 space-y-3">
      {todayEvents.length ? (
        todayEvents.map((event) => (
          <div
            key={event.id}
            className="grid grid-cols-[58px_1fr_auto] items-center gap-3 rounded-lg bg-slate-50 px-3 py-2"
          >
            <span className="text-xs font-semibold tabular-nums text-slate-500">{event.date.slice(5).replace("-", ".")}</span>
            <span className="truncate text-sm font-semibold text-slate-900">{event.title}</span>
            <span className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-500">{event.time ?? "종일"}</span>
          </div>
        ))
      ) : (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-500">
          오늘 등록된 프로그램 일정이 없습니다.
        </div>
      )}
    </div>
  );
}

function HeroDataCard({
  config,
  hasData,
  scheduleEvents,
  animationKey,
  onUpload,
  uploading,
  errorMessage,
  totalCount,
  residentResult,
  guardianResult,
  onDelete,
  deleting,
}: {
  config: HeroCardConfig;
  hasData: boolean;
  scheduleEvents: CalendarEvent[];
  animationKey: number;
  onUpload: (file?: File) => void;
  uploading: boolean;
  errorMessage: string | null;
  totalCount: number;
  residentResult: ResidentBaseUploadResult | null;
  guardianResult: GuardianBaseUploadResult | null;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  const showReuploadButton = hasData;
  const showDeleteButton = hasData && config.id === "schedule" && onDelete;

  return (
    <section className="flex min-h-[308px] rounded-[18px] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[22px] leading-tight font-bold text-slate-900">{config.title}</h2>
          <p className="mt-2 break-keep text-[15px] leading-snug text-slate-500">{config.desc}</p>
        </div>
        {showReuploadButton ? (
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => onUpload()}
              disabled={uploading || deleting}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={`${config.title} 재업로드`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              재업로드
            </button>
            {showDeleteButton ? (
              <button
                type="button"
                onClick={onDelete}
                disabled={uploading || deleting}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-[12px] font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={`${config.title} 삭제`}
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                삭제
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {hasData ? (
        config.id === "residents" ? (
          <ResidentMiniState
            animationKey={animationKey}
            totalCount={totalCount}
            uploadResult={residentResult}
          />
        ) : config.id === "guardians" ? (
          <GuardianMiniState
            animationKey={animationKey}
            totalCount={totalCount}
            uploadResult={guardianResult}
          />
        ) : (
          <ScheduleMiniState events={scheduleEvents} animationKey={animationKey} />
        )
      ) : (
        <UploadState
          config={config}
          onUpload={(file) => onUpload(file)}
          uploading={uploading}
          errorMessage={errorMessage}
        />
      )}
      </div>
    </section>
  );
}

function HeroCards({
  scheduleEvents,
  scheduleReady,
  scheduleErrorMessage,
  onScheduleUpload,
  onScheduleDelete,
  scheduleDeleting,
}: {
  scheduleEvents: CalendarEvent[];
  scheduleReady: boolean;
  scheduleErrorMessage: string | null;
  onScheduleUpload: (file: File) => Promise<boolean>;
  onScheduleDelete: () => void;
  scheduleDeleting: boolean;
}) {
  const [dataReady, setDataReady] = useState<Record<UploadKey, boolean>>({
    residents: false,
    guardians: false,
    schedule: false,
  });
  const [animationKeys, setAnimationKeys] = useState<Record<UploadKey, number>>({
    residents: 0,
    guardians: 0,
    schedule: 0,
  });
  const [counts, setCounts] = useState<{ residents: number; guardians: number }>({
    residents: 0,
    guardians: 0,
  });
  const [uploadingKey, setUploadingKey] = useState<UploadKey | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<UploadKey, string | null>>({
    residents: null,
    guardians: null,
    schedule: null,
  });
  const initialUploadResults = useMemo(readDashboardUploadResults, []);
  const [residentResult, setResidentResult] = useState<ResidentBaseUploadResult | null>(
    () => initialUploadResults.residents,
  );
  const [guardianResult, setGuardianResult] = useState<GuardianBaseUploadResult | null>(
    () => initialUploadResults.guardians,
  );
  // 백엔드가 requiresDecision: true로 응답할 때 보관: ACCEPT/REJECT 결정 모달 띄우기 위함.
  const [pendingDecision, setPendingDecision] = useState<{
    kind: BaseUploadKey;
    pendingUploadId: number;
    targetPeriod: string;
  } | null>(null);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const uploadInFlightKeysRef = useRef<Set<UploadKey>>(new Set());
  const decisionInFlightRef = useRef(false);

  useEffect(() => {
    writeDashboardUploadResults({ residents: residentResult, guardians: guardianResult });
  }, [residentResult, guardianResult]);

  // 마운트 시 백엔드의 현재 카운트 로드 (실패 시 빈 상태로 두고 업로드 프롬프트 노출)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [residentsResult, guardiansResult] = await Promise.all([
          retryTransientFetch(() => listResidents()).catch(() => null),
          retryTransientFetch(() => listGuardians()).catch(() => null),
        ]);
        if (cancelled) return;
        if (residentsResult) {
          setCounts((c) => ({ ...c, residents: residentsResult.totalCount }));
          setDataReady((d) => ({ ...d, residents: residentsResult.totalCount > 0 }));
        }
        if (guardiansResult) {
          setCounts((c) => ({ ...c, guardians: guardiansResult.totalCount }));
          setDataReady((d) => ({ ...d, guardians: guardiansResult.totalCount > 0 }));
        }
      } catch {
        // 무시 — 업로드 프롬프트로 진입
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setDataReady((current) => {
      if (current.schedule === scheduleReady) return current;
      return { ...current, schedule: scheduleReady };
    });
    if (scheduleReady) {
      setAnimationKeys((current) => ({ ...current, schedule: current.schedule + 1 }));
    }
  }, [scheduleReady, scheduleEvents]);

  const refetchCount = async (key: BaseUploadKey) => {
    try {
      if (key === "residents") {
        const res = await retryTransientFetch(() => listResidents());
        setCounts((c) => ({ ...c, residents: res.totalCount }));
        setDataReady((current) => ({ ...current, residents: res.totalCount > 0 }));
      } else {
        const res = await retryTransientFetch(() => listGuardians());
        setCounts((c) => ({ ...c, guardians: res.totalCount }));
        setDataReady((current) => ({ ...current, guardians: res.totalCount > 0 }));
      }
    } catch {
      // 무시
    }
  };

  const handleUpload = async (key: UploadKey, file?: File) => {
    if (key === "schedule") {
      if (!file) {
        setDataReady((current) => ({ ...current, schedule: false }));
        setUploadErrors((current) => ({ ...current, schedule: null }));
        return;
      }

      if (uploadInFlightKeysRef.current.has(key)) return;
      uploadInFlightKeysRef.current.add(key);
      setUploadingKey(key);
      setUploadErrors((current) => ({ ...current, schedule: null }));
      try {
        const processed = await onScheduleUpload(file);
        if (processed) {
          setDataReady((current) => ({ ...current, schedule: true }));
          setAnimationKeys((current) => ({ ...current, schedule: current.schedule + 1 }));
        } else if (scheduleReady) {
          setDataReady((current) => ({ ...current, schedule: true }));
        }
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "업로드 중 오류가 발생했습니다.";
        setUploadErrors((current) => ({ ...current, schedule: msg }));
      } finally {
        uploadInFlightKeysRef.current.delete(key);
        setUploadingKey(null);
      }
      return;
    }

    // file이 없으면 (재업로드 메뉴 클릭 등) 카드 상태만 업로드 프롬프트로 되돌림
    if (!file) {
      setDataReady((current) => ({ ...current, [key]: false }));
      setUploadErrors((current) => ({ ...current, [key]: null }));
      setPendingDecision(null);
      if (key === "residents") {
        setResidentResult(null);
        setGuardianResult(null);
      } else {
        setGuardianResult(null);
      }
      return;
    }

    if (uploadInFlightKeysRef.current.has(key)) return;
    uploadInFlightKeysRef.current.add(key);
    setUploadingKey(key);
    setUploadErrors((current) => ({ ...current, [key]: null }));
    setPendingDecision(null);
    if (key === "residents") {
      setResidentResult(null);
      setGuardianResult(null);
    } else {
      setGuardianResult(null);
    }
    try {
      if (key === "residents") {
        const result = await uploadResidents(file);
        if (result.requiresDecision && result.pendingUploadId != null) {
          // 중복 감지: 같은 화면에서 모달 띄워 ACCEPT/REJECT 결정
          setPendingDecision({
            kind: "residents",
            pendingUploadId: result.pendingUploadId,
            targetPeriod: result.targetPeriod ?? "",
          });
          return;
        }
        if (!result.processed) {
          setUploadErrors((current) => ({
            ...current,
            residents: "업로드 처리가 중단되었습니다. 파일을 확인해 주세요.",
          }));
          return;
        }
        setResidentResult(result);
        setDataReady((current) => ({ ...current, residents: true }));
        setAnimationKeys((current) => ({ ...current, residents: current.residents + 1 }));
        await refetchCount("residents");
      } else if (key === "guardians") {
        const result = await uploadGuardians(file);
        if (result.requiresDecision && result.pendingUploadId != null) {
          setPendingDecision({
            kind: "guardians",
            pendingUploadId: result.pendingUploadId,
            targetPeriod: result.targetPeriod ?? "",
          });
          return;
        }
        if (!result.processed) {
          setUploadErrors((current) => ({
            ...current,
            guardians: "업로드 처리가 중단되었습니다. 파일을 확인해 주세요.",
          }));
          return;
        }
        setGuardianResult(result);
        setDataReady((current) => ({ ...current, guardians: true }));
        setAnimationKeys((current) => ({ ...current, guardians: current.guardians + 1 }));
        await refetchCount("guardians");
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "업로드 중 오류가 발생했습니다.";
      setUploadErrors((current) => ({ ...current, [key]: msg }));
    } finally {
      uploadInFlightKeysRef.current.delete(key);
      setUploadingKey(null);
    }
  };

  // ACCEPT: 백엔드에 전체 명단 교체 진행 요청 / REJECT: 업로드 취소
  const handleDecision = async (decision: "ACCEPT" | "REJECT") => {
    if (!pendingDecision || decisionBusy || decisionInFlightRef.current) return;
    decisionInFlightRef.current = true;
    setDecisionBusy(true);
    const { kind, pendingUploadId } = pendingDecision;
    if (kind === "residents") {
      setGuardianResult(null);
    }
    try {
      if (kind === "residents") {
        const finalized = await residentsUploadDecision(pendingUploadId, decision);
        if (decision === "ACCEPT" && finalized.processed) {
          setResidentResult(finalized);
          setDataReady((current) => ({ ...current, residents: true }));
          setAnimationKeys((current) => ({ ...current, residents: current.residents + 1 }));
          await refetchCount("residents");
        } else if (decision === "REJECT") {
          setResidentResult(null);
          await refetchCount("residents");
        } else {
          setUploadErrors((current) => ({
            ...current,
            residents: "업로드 처리가 중단되었습니다. 파일을 확인해 주세요.",
          }));
          await refetchCount("residents");
        }
      } else {
        const finalized = await guardiansUploadDecision(pendingUploadId, decision);
        if (decision === "ACCEPT" && finalized.processed) {
          setGuardianResult(finalized);
          setDataReady((current) => ({ ...current, guardians: true }));
          setAnimationKeys((current) => ({ ...current, guardians: current.guardians + 1 }));
          await refetchCount("guardians");
        } else if (decision === "REJECT") {
          setGuardianResult(null);
          await refetchCount("guardians");
        } else {
          setUploadErrors((current) => ({
            ...current,
            guardians: "업로드 처리가 중단되었습니다. 파일을 확인해 주세요.",
          }));
          await refetchCount("guardians");
        }
      }
      setPendingDecision(null);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "결정 처리 중 오류가 발생했습니다.";
      setUploadErrors((current) => ({ ...current, [kind]: msg }));
      await refetchCount(kind);
      setPendingDecision(null);
    } finally {
      decisionInFlightRef.current = false;
      setDecisionBusy(false);
    }
  };

  return (
    <>
      <div className="grid items-start gap-5 min-[980px]:grid-cols-3">
        {heroCards.map((card) => (
          <HeroDataCard
            key={card.id}
            config={card}
            hasData={card.id === "schedule" ? dataReady.schedule && scheduleReady : dataReady[card.id]}
            scheduleEvents={scheduleEvents}
            animationKey={animationKeys[card.id]}
            onUpload={(file) => { void handleUpload(card.id, file); }}
            uploading={uploadingKey === card.id}
            errorMessage={card.id === "schedule" ? uploadErrors.schedule ?? scheduleErrorMessage : uploadErrors[card.id]}
            totalCount={card.id === "residents" ? counts.residents : card.id === "guardians" ? counts.guardians : 0}
            residentResult={residentResult}
            guardianResult={guardianResult}
            onDelete={card.id === "schedule" ? onScheduleDelete : undefined}
            deleting={card.id === "schedule" ? scheduleDeleting : false}
          />
        ))}
      </div>
      <a
        href="/admin/residents"
        className="mt-3 inline-flex items-center gap-1 text-sm text-slate-400 transition hover:text-slate-600"
      >
        전체 입소자/보호자 목록
        <ArrowRight className="h-4 w-4" />
      </a>

      {pendingDecision ? (
        <DuplicateDecisionModal
          kind={pendingDecision.kind}
          targetPeriod={pendingDecision.targetPeriod}
          busy={decisionBusy}
          onAccept={() => { void handleDecision("ACCEPT"); }}
          onReject={() => { void handleDecision("REJECT"); }}
        />
      ) : null}
    </>
  );
}

function ScheduleDuplicateDecisionModal({
  targetPeriod,
  busy,
  onAccept,
  onReject,
}: {
  targetPeriod: string;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[calc(var(--app-vh)-2rem)] w-full max-w-[480px] overflow-y-auto rounded-xl bg-white shadow-[0_24px_60px_-24px_rgba(20,35,58,0.35)]">
        <header className="flex items-center justify-between bg-[#F4F6F8] px-5 py-4">
          <div className="flex items-center gap-2 text-[#374151]">
            <CalendarDays className="h-5 w-5" />
            <h2 className="text-[15px]" style={{ fontWeight: 760 }}>
              월간 프로그램 일정 교체
            </h2>
          </div>
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            {targetPeriod || "같은 월"} 일정이 이미 등록되어 있어 새 파일로{" "}
            <span className="text-[#111827]" style={{ fontWeight: 700 }}>교체</span>할지 확인이 필요합니다.
          </p>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#374151]">
            <p style={{ fontWeight: 680 }}>수락하면 해당 월의 프로그램 일정이 새 엑셀 내용으로 바뀝니다.</p>
            <p className="mt-1 text-[#6B7280]">취소하면 기존 달력 일정이 그대로 유지됩니다.</p>
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 700 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 760 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            일정 교체
          </button>
        </footer>
      </div>
    </div>
  );
}

function ScheduleDeleteConfirmModal({
  monthTitle,
  busy,
  onConfirm,
  onCancel,
}: {
  monthTitle: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[calc(var(--app-vh)-2rem)] w-full max-w-[460px] overflow-y-auto rounded-xl bg-white shadow-[0_24px_60px_-24px_rgba(20,35,58,0.35)]">
        <header className="flex items-center justify-between bg-[#FFF5F5] px-5 py-4">
          <div className="flex items-center gap-2 text-[#9F3A3A]">
            <Trash2 className="h-5 w-5" />
            <h2 className="text-[15px]" style={{ fontWeight: 760 }}>
              프로그램 일정 삭제
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3E2E2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            <span className="text-[#111827]" style={{ fontWeight: 700 }}>{monthTitle}</span> 프로그램 일정을 삭제할까요?
          </p>
          <div className="rounded-lg border border-[#F0D1D1] bg-[#FFF8F8] px-3.5 py-3 text-[13px] text-[#5C3131]">
            <p style={{ fontWeight: 680 }}>삭제하면 대시보드 일정 카드와 달력에서 해당 월 일정이 사라집니다.</p>
            <p className="mt-1 text-[#8A5A5A]">필요하면 삭제 후 새 엑셀 파일로 다시 업로드할 수 있습니다.</p>
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 700 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#B94242] px-5 text-[13px] text-white transition hover:bg-[#973737] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 760 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            삭제
          </button>
        </footer>
      </div>
    </div>
  );
}

type CalendarCell = {
  date: Date;
  dateKey: string;
  currentMonth: boolean;
  weekday: number;
};

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMonthTitle(date: Date) {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthParam(date: Date) {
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

function monthFromUploadResult(result: MonthlyProgramUploadResult) {
  return monthFromDateKey(result.monthStartDate) ?? monthFromDateKey(`${result.targetPeriod}-01`);
}

function getErrorMessage(error: unknown, fallback: string) {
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

async function retryTransientFetch<T>(request: () => Promise<T>) {
  try {
    return await request();
  } catch (error) {
    if (!isTransientFetchError(error)) throw error;
    await wait(350);
    return request();
  }
}

function isMonthlyProgramMissing(error: unknown) {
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

function getInitialScheduleMonth() {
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

function rememberScheduleMonth(month: Date) {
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

type Meridiem = "오전" | "오후";

function timeToParts(time: string): { meridiem: Meridiem; hour12: number; minute: number } {
  const [rawHour = 0, rawMinute = 0] = time.split(":").map((v) => Number(v) || 0);
  const meridiem: Meridiem = rawHour < 12 ? "오전" : "오후";
  const hour12 = rawHour === 0 ? 12 : rawHour > 12 ? rawHour - 12 : rawHour;
  return { meridiem, hour12, minute: rawMinute };
}

function partsToTime(meridiem: Meridiem, hour12: number, minute: number) {
  const hour24 =
    meridiem === "오전"
      ? hour12 === 12
        ? 0
        : hour12
      : hour12 === 12
        ? 12
        : hour12 + 12;
  return `${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatTimeLabel(time: string) {
  const { meridiem, hour12, minute } = timeToParts(time);
  return `${meridiem} ${hour12}:${String(minute).padStart(2, "0")}`;
}

function NumberStepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  label: string;
}) {
  function clamp(next: number) {
    const span = max - min + step;
    const wrapped = ((next - min) % span + span) % span + min;
    return wrapped > max ? min : wrapped;
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        aria-label={`${label} 올리기`}
        onClick={() => onChange(clamp(value + step))}
        className="flex h-7 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:bg-[#EFF6FF] hover:text-[#256FC1]"
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <div className="flex h-14 w-16 items-center justify-center rounded-2xl bg-white text-3xl tabular-nums text-slate-900 shadow-[inset_0_2px_6px_rgba(15,23,42,0.06)]" style={{ fontWeight: 800 }}>
        {String(value).padStart(2, "0")}
      </div>
      <button
        type="button"
        aria-label={`${label} 내리기`}
        onClick={() => onChange(clamp(value - step))}
        className="flex h-7 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm transition hover:bg-[#EFF6FF] hover:text-[#256FC1]"
      >
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}

function SoftTimePicker({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const { meridiem, hour12, minute } = timeToParts(value);

  function update(nextMeridiem: Meridiem, nextHour: number, nextMinute: number) {
    onChange(partsToTime(nextMeridiem, nextHour, nextMinute));
  }

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#F4F8FF] via-white to-[#FAF5FF] p-4 ring-1 ring-inset ring-slate-100">
      <div className="flex justify-center gap-2">
        {(["오전", "오후"] as const).map((m) => {
          const active = m === meridiem;
          return (
            <button
              key={m}
              type="button"
              onClick={() => update(m, hour12, minute)}
              className={`h-9 min-w-[68px] rounded-full px-4 text-sm transition ${
                active
                  ? "bg-[#256FC1] text-white shadow-[0_8px_18px_-8px_rgba(37,111,193,0.55)]"
                  : "bg-white text-slate-500 hover:bg-[#EEF4FF] hover:text-[#256FC1]"
              }`}
              style={{ fontWeight: active ? 800 : 660 }}
            >
              {m}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <NumberStepper
          label="시"
          value={hour12}
          min={1}
          max={12}
          onChange={(next) => update(meridiem, next, minute)}
        />
        <span className="text-3xl text-slate-300" style={{ fontWeight: 800 }}>
          :
        </span>
        <NumberStepper
          label="분"
          value={minute}
          min={0}
          max={55}
          step={5}
          onChange={(next) => update(meridiem, hour12, next)}
        />
      </div>

      <p className="mt-3 text-center text-xs text-slate-400">
        {formatTimeLabel(value)}
      </p>
    </div>
  );
}

function MonthlyCalendar({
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
        map[event.date] = [...(map[event.date] ?? []), event].sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
        return map;
      }, {}),
    [events],
  );

  function openEventModal(date: Date) {
    setSelectedDate(date);
    setDraft(emptyCalendarDraft);
  }

  function handleSaveEvent() {
    if (!selectedDate || !draft.title.trim()) return;

    onAddEvent({
      id: `schedule-${formatDateKey(selectedDate)}-${Date.now()}`,
      date: formatDateKey(selectedDate),
      title: draft.title.trim(),
      color: draft.color,
      time: draft.hasTime ? draft.time : undefined,
      memo: draft.memo.trim() || undefined,
    });
    setSelectedDate(null);
    setDraft(emptyCalendarDraft);
  }

  return (
    <section className="relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <header className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewMonthChange(addMonths(viewMonth, -1))}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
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
              className="inline-flex h-8 items-center rounded-md px-3 text-base font-semibold text-slate-900 transition hover:bg-slate-100"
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
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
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
          className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-white transition ${
            addMode ? "bg-[#256FC1] shadow-sm ring-2 ring-[#256FC1]/20" : "bg-slate-900 hover:bg-slate-800"
          }`}
        >
          <Plus className="h-4 w-4" />
          {addMode ? "날짜 선택 중" : "일정 추가"}
        </button>
      </header>

      <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-slate-300 text-center text-xs font-semibold text-slate-500">
        {weekLabels.map((label, index) => {
          const isSunday = index === 0;
          const isSaturday = index === 6;

          // 주말 헤더 배경은 흰색으로 통일하고, 텍스트 색만 빨강/파랑으로 표시한다.
          return (
            <div
              key={label}
              className={`flex items-center justify-center gap-1 border-r border-r-slate-300 bg-white py-2 last:border-r-0 ${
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
              className={`group relative min-h-[128px] border-r border-t border-r-slate-300 border-t-slate-300 p-2 text-left transition last:border-r-0 hover:bg-slate-50 ${
                cell.currentMonth ? "bg-white" : "bg-slate-50 text-slate-300"
              } ${isToday ? "ring-2 ring-inset ring-[#22C55E]" : ""}`}
            >
              <span
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold tabular-nums ${
                  isToday
                    ? "bg-[#22C55E] text-white"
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

              <div className="mt-3 space-y-1">
                {dayEvents.slice(0, 3).map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setViewingEvent(event)}
                    className={`flex w-full min-h-5 items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] font-semibold leading-none text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110 ${
                      cell.currentMonth ? "" : "opacity-60"
                    }`}
                    style={{ backgroundColor: event.color }}
                    title={event.memo ? `${event.title} - ${event.memo}` : event.title}
                  >
                    {event.time ? <span className="shrink-0 tabular-nums opacity-90">{event.time}</span> : null}
                    <span className="truncate">{event.title}</span>
                  </button>
                ))}
                {dayEvents.length > 3 ? <p className="text-[11px] font-semibold text-slate-400">+{dayEvents.length - 3} more</p> : null}
              </div>
            </div>
          );
        })}
      </div>

      {selectedDate ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center rounded-xl bg-slate-900/30 px-4 py-6 backdrop-blur-[1px]"
          onClick={() => setSelectedDate(null)}
        >
          <form
            className="max-h-[calc(100%-2rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              handleSaveEvent();
            }}
          >
            <div className="mb-5">
              <p className="text-xs font-semibold text-[#256FC1]">{formatReadableDate(selectedDate)}</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">일정 추가</h3>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              일정명
              <input
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                className="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-[#256FC1] focus:ring-2 focus:ring-[#256FC1]/15"
                placeholder="예: 가족 상담"
              />
            </label>

            <label className="mt-4 flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
              시간 추가
              <input
                type="checkbox"
                checked={draft.hasTime}
                onChange={(event) => setDraft((current) => ({ ...current, hasTime: event.target.checked }))}
                className="h-4 w-4 accent-[#256FC1]"
              />
            </label>

            {draft.hasTime ? (
              <div className="mt-3">
                <p className="mb-2 text-sm font-semibold text-slate-700">시간</p>
                <SoftTimePicker
                  value={draft.time}
                  onChange={(next) => setDraft((current) => ({ ...current, time: next }))}
                />
              </div>
            ) : (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">종일 일정으로 등록됩니다.</p>
            )}

            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-700">색상</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {calendarColorOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, color: option.value }))}
                    className={`inline-flex h-8 items-center gap-2 rounded-md border px-2 text-xs font-semibold transition ${
                      draft.color === option.value ? "border-slate-900 bg-slate-50 text-slate-900" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: option.value }} />
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-4 block text-sm font-semibold text-slate-700">
              메모
              <textarea
                value={draft.memo}
                onChange={(event) => setDraft((current) => ({ ...current, memo: event.target.value }))}
                className="mt-2 min-h-20 w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#256FC1] focus:ring-2 focus:ring-[#256FC1]/15"
                placeholder="담당자, 준비물 등"
              />
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="h-9 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={!draft.title.trim()}
                className="h-9 rounded-md bg-slate-900 px-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                추가
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {viewingEvent ? (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center rounded-xl bg-slate-900/30 px-4 py-6 backdrop-blur-[1px]"
          onClick={() => setViewingEvent(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="px-5 py-4 text-white"
              style={{ backgroundColor: viewingEvent.color }}
            >
              <p className="text-xs font-semibold opacity-90">
                {(() => {
                  const [year, month, day] = viewingEvent.date.split("-").map(Number);
                  return formatReadableDate(new Date(year, (month ?? 1) - 1, day ?? 1));
                })()}
              </p>
              <h3 className="mt-1 text-xl leading-tight" style={{ fontWeight: 800 }}>
                {viewingEvent.title}
              </h3>
            </div>

            <div className="space-y-3 px-5 py-4">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                  {viewingEvent.time ? formatTimeLabel(viewingEvent.time) : "종일 일정"}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-1 h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: viewingEvent.color }}
                />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">메모</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {viewingEvent.memo?.trim() || "메모가 없습니다."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  onDeleteEvent(viewingEvent.id);
                  setViewingEvent(null);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                일정 삭제
              </button>
              <button
                type="button"
                onClick={() => setViewingEvent(null)}
                className="h-9 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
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

function Heatmap({ rows, columns }: { rows: string[]; columns: string[] }) {
  return (
    <div className="space-y-2">
      {rows.map((row, rowIndex) => (
        <div key={row} className="grid grid-cols-[70px_repeat(5,minmax(0,1fr))] items-center gap-1">
          <span className="text-xs text-slate-500">{row}</span>
          {columns.map((column, colIndex) => {
            const active = (rowIndex + colIndex) % 4 === 1 || (rowIndex === 0 && colIndex === 1);
            return (
              <span
                key={`${row}-${column}`}
                title={`${column} ${row}`}
                className={`h-7 rounded ${active ? "bg-[#22C55E]" : "bg-slate-100"}`}
                style={{ opacity: active ? 0.45 + ((rowIndex + colIndex) % 3) * 0.18 : 1 }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function StackedStatusBar() {
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full bg-slate-100">
        {statusDistribution.map((item) => (
          <span
            key={item.label}
            className="h-full"
            style={{ width: `${(item.value / totalStatus) * 100}%`, backgroundColor: item.color }}
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {statusDistribution.map((item) => (
          <div key={item.label} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
            <span className="font-semibold text-slate-900">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function WidgetCatalog() {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">팀 검토용 전체 카드</h2>
          <p className="mt-1 text-sm text-slate-500">장기요양급여 제공기록지 기반 후보 위젯 카탈로그입니다.</p>
        </div>
        <span className="text-xs text-slate-400">data-widget-id 기준으로 선별 가능</span>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <DashboardCard id="recipient-profile" title="수급자 프로필" span="col-span-4">
          <dl className="grid gap-3 text-sm">
            {[
              ["수급자명", "고길동"],
              ["생년월일", "1930.01.01"],
              ["등급", "1등급"],
              ["인정번호", "L1111111111"],
              ["침실", "소망방"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </DashboardCard>

        <DashboardCard id="recipient-state" title="수급자 상태" span="col-span-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              ["신체상태", "미선택", ShieldCheck],
              ["질환", "치매", HeartPulse],
              ["기저귀", "사용", CheckCircle2],
              ["욕창", "없음", AlertTriangle],
            ].map(([label, value, Icon]) => (
              <div key={label as string} className="rounded-lg bg-slate-50 p-3">
                <Icon className="h-4 w-4 text-[#22C55E]" />
                <p className="mt-2 text-xs text-slate-500">{label as string}</p>
                <p className="text-sm font-semibold text-slate-900">{value as string}</p>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="record-period" title="기록 기간" span="col-span-4">
          <p className="text-3xl font-bold tabular-nums text-slate-900">5일</p>
          <p className="mt-2 text-sm text-slate-500">2026.04.01 수 - 2026.04.05 일</p>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-[80%] rounded-full bg-[#22C55E]" />
          </div>
          <p className="mt-2 text-xs text-slate-400">기록 진행률 80%</p>
        </DashboardCard>

        <DashboardCard id="physical-activity-heatmap" title="신체활동지원 히트맵" span="col-span-6">
          <Heatmap rows={["세면", "이동", "체위", "산책"]} columns={["04/01", "04/02", "04/03", "04/04", "04/05"]} />
        </DashboardCard>

        <DashboardCard id="meal-pattern-line" title="식사 패턴 변화" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={mealPatternData} margin={{ left: -18, right: 8, top: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, _name, item) => [item.payload.label, "식사 형태"]} />
              <Line dataKey="value" stroke="#22C55E" strokeWidth={3} dot={{ r: 4, fill: "#22C55E" }} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="meal-amount-donut" title="식사량 도넛" span="col-span-3">
          <MiniDonut data={mealAmountData} />
        </DashboardCard>

        <DashboardCard id="toilet-walk-timeline" title="체위·화장실·산책 타임라인" span="col-span-3">
          <div className="space-y-3 text-sm">
            {["체위변경 없음", "화장실 기록 없음", "산책/외출 없음"].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-600">
                <Clock className="h-4 w-4 text-slate-400" />
                {item}
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="vitals-line" title="혈압·체온 라인" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={vitalsData} margin={{ left: -18, right: 8, top: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="temp" domain={[35.5, 38]} tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="bp" orientation="right" domain={[100, 150]} hide />
              <Tooltip />
              <Line yAxisId="temp" dataKey="temp" name="체온" stroke="#22C55E" strokeWidth={3} dot={false} />
              <Line yAxisId="bp" dataKey="bp" name="혈압" stroke="#256FC1" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="care-service-bars" title="건강·간호·응급 횟수" span="col-span-4">
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={serviceData} margin={{ left: -24, right: 8 }}>
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#22C55E" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="rehab-progress" title="기능회복훈련 진행률" span="col-span-4">
          {[
            ["물리치료", 20],
            ["인지훈련", 0],
            ["신체기능", 40],
          ].map(([label, value]) => (
            <div key={label as string} className="mb-4 last:mb-0">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>{label as string}</span>
                <span>{value as number}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-[#22C55E]" style={{ width: `${value}%` }} />
              </div>
            </div>
          ))}
        </DashboardCard>

        <DashboardCard id="bedsore-emergency-alert" title="욕창·응급 발생 알림" span="col-span-4">
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
            <p className="font-semibold">현재 위험 알림 없음</p>
            <p className="mt-1 text-green-600">욕창 없음, 응급서비스 기록 없음</p>
          </div>
        </DashboardCard>

        <DashboardCard id="cognitive-rate-donut" title="인지관리 수행률" span="col-span-3">
          <MiniDonut data={cognitiveData} />
        </DashboardCard>

        <DashboardCard id="communication-heatmap" title="의사소통 도움 빈도" span="col-span-3">
          <Heatmap rows={["도움"]} columns={["04/01", "04/02", "04/03", "04/04", "04/05"]} />
        </DashboardCard>

        <DashboardCard id="author-distribution" title="작성자별 기록 분포" span="col-span-6">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={authorData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#256FC1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="admission-outing-events" title="입퇴소·외출·외박 이벤트" span="col-span-4">
          <div className="space-y-3 text-sm text-slate-500">
            {["입퇴소 기록 없음", "외출 기록 없음", "외박 기록 없음"].map((item) => (
              <p key={item} className="rounded-lg bg-slate-50 px-3 py-2">{item}</p>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="special-note-highlight" title="특이사항 하이라이트" span="col-span-4">
          <div className="rounded-xl bg-orange-50 p-4 text-orange-800">
            <p className="text-sm font-semibold">온열치료를 통해 상태 호전</p>
            <p className="mt-2 text-xs leading-relaxed text-orange-700">기능회복훈련 영역에서 보호자 안내 또는 관리자 검토 후보로 표시합니다.</p>
          </div>
        </DashboardCard>

        <DashboardCard id="ai-summary" title="AI 요약" span="col-span-4">
          <ul className="space-y-2 text-sm text-slate-700">
            {["활동 적은 날 다수", "식사 패턴 변화 있음", "치료 후 상태 개선됨"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#22C55E]" />
                {item}
              </li>
            ))}
          </ul>
        </DashboardCard>

        <DashboardCard id="guardian-message-preview" title="보호자 메시지 미리보기" span="col-span-6">
          <div className="rounded-xl bg-[#FFF6D7] p-4">
            <div className="rounded-xl bg-white p-4">
              <p className="text-sm font-semibold text-slate-900">오늘 상태: 안정적</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                식사는 정상적으로 섭취하셨고, 일부 활동은 도움을 받아 진행했습니다. 특이사항은 없습니다.
              </p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard id="admin-review-checklist" title="관리자 검토 체크리스트" span="col-span-6">
          <div className="grid gap-2 sm:grid-cols-2">
            {["04/02 활동 집중 발생", "식사 타입 변화 확인", "치료 반응 긍정적", "보호자 노출 문구 확인"].map((item) => (
              <label key={item} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span className="flex h-4 w-4 items-center justify-center rounded border border-[#22C55E] bg-[#22C55E] text-white">
                  <CheckCircle2 className="h-3 w-3" />
                </span>
                {item}
              </label>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard id="send-trend-7days" title="최근 7일 송신 추이" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={sendTrendData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Line dataKey="sent" stroke="#22C55E" strokeWidth={3} dot={{ r: 4, fill: "#22C55E" }} />
            </LineChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="work-status-stackbar" title="업무 상태 분포" span="col-span-6">
          <StackedStatusBar />
        </DashboardCard>

        <DashboardCard id="floor-population-bars" title="층별 인원 현황" span="col-span-6">
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={floorData} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="floor" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
              <Bar dataKey="count" fill="#172033" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>

        <DashboardCard id="normal-special-ratio" title="일반 / 특이사항 비율" span="col-span-3">
          <MiniDonut data={ratioData} />
        </DashboardCard>

        <DashboardCard id="notices-list" title="한결 공지사항" span="col-span-3" action={<Bell className="h-4 w-4 text-slate-400" />}>
          {initialNotices.length === 0 ? (
            <div className="flex min-h-[120px] items-center justify-center text-sm text-slate-400">
              등록된 공지사항이 없습니다.
            </div>
          ) : (
            <ul className="space-y-3">
              {initialNotices.slice(0, 5).map((notice) => (
                <li key={notice.id} className="text-sm">
                  <p className="flex items-center gap-2 text-slate-500">
                    <span className={`h-1.5 w-1.5 rounded-full ${categoryDotColor[notice.category]}`} />
                    {notice.category} · {notice.date}
                  </p>
                  <p className="mt-1 truncate font-semibold text-slate-900">{notice.title}</p>
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>

      </div>
    </section>
  );
}

export function DashboardHomeRedesign() {
  const [calendarMonth, setCalendarMonth] = useState(getInitialScheduleMonth);
  const [scheduleEvents, setScheduleEvents] = useState<CalendarEvent[]>([]);
  const [monthlyProgramDetail, setMonthlyProgramDetail] = useState<MonthlyProgramDetail | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [pendingScheduleDecision, setPendingScheduleDecision] = useState<MonthlyProgramUploadResult | null>(null);
  const [scheduleDecisionBusy, setScheduleDecisionBusy] = useState(false);
  const [scheduleDeleteConfirmOpen, setScheduleDeleteConfirmOpen] = useState(false);
  const [scheduleDeleteBusy, setScheduleDeleteBusy] = useState(false);

  useEffect(() => {
    rememberScheduleMonth(calendarMonth);
  }, [calendarMonth]);

  useEffect(() => {
    let cancelled = false;
    setScheduleLoading(true);
    setScheduleError(null);

    void retryTransientFetch(() => getMonthlyProgram(formatMonthParam(calendarMonth)))
      .then((detail) => {
        if (cancelled) return;
        setMonthlyProgramDetail(detail);
        setScheduleEvents(monthlyProgramToEvents(detail));
      })
      .catch((error) => {
        if (cancelled) return;
        if (isMonthlyProgramMissing(error)) {
          setMonthlyProgramDetail(null);
          setScheduleEvents([]);
          return;
        }
        setScheduleError(getErrorMessage(error, "월간 프로그램 일정을 불러오지 못했습니다."));
      })
      .finally(() => {
        if (!cancelled) setScheduleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [calendarMonth]);

  const applyMonthlyProgramResult = async (result: MonthlyProgramUploadResult) => {
    const uploadedMonth = monthFromUploadResult(result);
    const monthToLoad = uploadedMonth ?? calendarMonth;
    const detail = await retryTransientFetch(() => getMonthlyProgram(formatMonthParam(monthToLoad)));
    setMonthlyProgramDetail(detail);
    setScheduleEvents(monthlyProgramToEvents(detail));
    setScheduleError(null);
    rememberScheduleMonth(monthToLoad);
    setCalendarMonth(monthToLoad);
  };

  const handleScheduleUpload = async (file: File) => {
    setScheduleError(null);
    const result = await uploadMonthlyPrograms(file);

    if (result.requiresDecision && result.pendingUploadId != null) {
      setPendingScheduleDecision(result);
      return false;
    }

    if (!result.processed) {
      throw new Error("월간 프로그램 업로드 처리가 중단되었습니다. 파일 양식을 확인해 주세요.");
    }

    await applyMonthlyProgramResult(result);
    return true;
  };

  const handleScheduleDecision = async (decision: "ACCEPT" | "REJECT") => {
    if (!pendingScheduleDecision?.pendingUploadId) return;
    setScheduleDecisionBusy(true);

    try {
      const finalized = await monthlyProgramDecision(pendingScheduleDecision.pendingUploadId, decision);
      if (decision === "ACCEPT" && finalized.processed) {
        await applyMonthlyProgramResult(finalized);
      }
      setPendingScheduleDecision(null);
    } catch (error) {
      setScheduleError(getErrorMessage(error, "월간 프로그램 중복 업로드 결정을 처리하지 못했습니다."));
      setPendingScheduleDecision(null);
    } finally {
      setScheduleDecisionBusy(false);
    }
  };

  const handleScheduleDelete = async () => {
    if (!monthlyProgramDetail || scheduleDeleteBusy) return;
    setScheduleDeleteBusy(true);
    setScheduleError(null);

    try {
      await deleteMonthlyProgram(monthlyProgramDetail.monthlyProgramId);
      setMonthlyProgramDetail(null);
      setScheduleEvents([]);
      setScheduleDeleteConfirmOpen(false);
    } catch (error) {
      setScheduleError(getErrorMessage(error, "프로그램 일정을 삭제하지 못했습니다."));
      setScheduleDeleteConfirmOpen(false);
    } finally {
      setScheduleDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <ScheduledReservationStatus />
      <PwaInstallButton />
      <HeroCards
        scheduleEvents={scheduleEvents}
        scheduleReady={monthlyProgramDetail !== null}
        scheduleErrorMessage={scheduleError}
        onScheduleUpload={handleScheduleUpload}
        onScheduleDelete={() => setScheduleDeleteConfirmOpen(true)}
        scheduleDeleting={scheduleDeleteBusy}
      />
      <MonthlyCalendar
        events={scheduleEvents}
        viewMonth={calendarMonth}
        onViewMonthChange={setCalendarMonth}
        loading={scheduleLoading}
        errorMessage={scheduleError}
        onAddEvent={(event) => setScheduleEvents((current) => [...current, event])}
        onDeleteEvent={(eventId) => setScheduleEvents((current) => current.filter((event) => event.id !== eventId))}
      />
      {pendingScheduleDecision ? (
        <ScheduleDuplicateDecisionModal
          targetPeriod={pendingScheduleDecision.targetPeriod}
          busy={scheduleDecisionBusy}
          onAccept={() => { void handleScheduleDecision("ACCEPT"); }}
          onReject={() => { void handleScheduleDecision("REJECT"); }}
        />
      ) : null}
      {scheduleDeleteConfirmOpen ? (
        <ScheduleDeleteConfirmModal
          monthTitle={formatMonthTitle(calendarMonth)}
          busy={scheduleDeleteBusy}
          onConfirm={() => { void handleScheduleDelete(); }}
          onCancel={() => {
            if (!scheduleDeleteBusy) setScheduleDeleteConfirmOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
