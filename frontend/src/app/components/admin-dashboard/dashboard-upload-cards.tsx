import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  FileSpreadsheet,
  Loader2,
  Trash2,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import {
  guardiansUploadDecision,
  residentsUploadDecision,
  uploadGuardians,
  uploadResidents,
  type GuardianBaseUploadResult,
  type ResidentBaseUploadResult,
} from "../../lib/records-api";
import { listGuardians, listResidents } from "../../lib/management-api";
import { ApiError } from "../../lib/api-client";
import { DuplicateDecisionModal } from "../admin-setup/duplicate-decision-modal";
import { useCountUp } from "./dashboard-count-up";
import { readDashboardUploadResults, writeDashboardUploadResults } from "./dashboard-upload-results-cache";
import { compareCalendarEvents, formatDateKey, retryTransientFetch, type CalendarEvent } from "./dashboard-schedule-calendar";
type UploadKey = "residents" | "guardians" | "schedule";
type BaseUploadKey = Exclude<UploadKey, "schedule">;
type HeroCardConfig = {
  id: UploadKey;
  title: string;
  desc: string;
  required: string;
  icon: LucideIcon;
};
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
  const stats: Array<{ label: string; value: number; accent?: boolean; muted?: boolean }> | null = uploadResult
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
  const stats: Array<{ label: string; value: number; accent?: boolean; muted?: boolean }> | null = uploadResult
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

function formatScheduleTime(event: CalendarEvent) {
  if (!event.time) return "종일";
  return event.endTime ? `${event.time}~${event.endTime}` : event.time;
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
            <span className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-500">{formatScheduleTime(event)}</span>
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

export function HeroCards({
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
