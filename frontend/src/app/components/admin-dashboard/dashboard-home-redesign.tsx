import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteMonthlyProgram,
  getMonthlyProgram,
  monthlyProgramDecision,
  uploadMonthlyPrograms,
  type MonthlyProgramDetail,
  type MonthlyProgramUploadResult,
} from "../../lib/records-api";
import {
  MonthlyCalendar,
  formatMonthParam,
  formatMonthTitle,
  getInitialScheduleMonth,
  getErrorMessage,
  isMonthlyProgramMissing,
  monthFromUploadResult,
  monthlyProgramToEvents,
  rememberScheduleMonth,
  retryTransientFetch,
  type CalendarEvent,
} from "./dashboard-schedule-calendar";
import { PwaInstallButton } from "./pwa-install-button";
import { ScheduledReservationStatus } from "./scheduled-reservation-status";
import { WidgetCatalog } from "./dashboard-widget-catalog";
import { HeroCards } from "./dashboard-upload-cards";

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
