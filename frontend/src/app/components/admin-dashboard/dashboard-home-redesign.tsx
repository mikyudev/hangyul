import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  HeartPulse,
  Loader2,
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
  type MonthlyProgramUploadResult,
  type ResidentBaseUploadResult,
} from "../../lib/records-api";
import { listGuardians, listResidents } from "../../lib/management-api";
import { ApiError } from "../../lib/api-client";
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
import { readDashboardUploadResults, writeDashboardUploadResults } from "./dashboard-upload-results-cache";
import {
  MonthlyCalendar,
  compareCalendarEvents,
  formatDateKey,
  formatMonthParam,
  formatMonthTitle,
  getInitialScheduleMonth,
  monthFromUploadResult,
  monthlyProgramToEvents,
  rememberScheduleMonth,
  type CalendarEvent,
} from "./dashboard-schedule-calendar";
import { PwaInstallButton } from "./pwa-install-button";
import { ScheduledReservationStatus } from "./scheduled-reservation-status";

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
