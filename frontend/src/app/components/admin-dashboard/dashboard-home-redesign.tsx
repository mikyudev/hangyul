import { useEffect, useState } from "react";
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
import { ScheduleDeleteConfirmModal, ScheduleDuplicateDecisionModal } from "./dashboard-schedule-modals";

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
