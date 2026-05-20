import { AlertTriangle, CheckCircle2, Info, UploadCloud, X } from "lucide-react";
import { formatScheduledSendLabel, type ScheduledSendSettings } from "../../lib/notification-settings";
import type { WorkflowStage } from "./workflow-cache";

export type WorkflowSentSummary = {
  totalSent: number;
  skipped: number;
  failed: number;
  scheduled: boolean;
  scheduledAtLabel: string | null;
};

export function WorkflowPageHeader({
  stage,
  subtitle,
  fileName,
  rowsLength,
  notableCount,
  errorCount,
  onReupload,
}: {
  stage: WorkflowStage;
  subtitle: string;
  fileName?: string;
  rowsLength: number;
  notableCount: number;
  errorCount: number;
  onReupload: () => void;
}) {
  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
          알림톡 발송
        </h1>
        {subtitle ? <p className="mt-1 text-[13px] text-[#677180]">{subtitle}</p> : null}
      </div>
      {stage === "results" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-1.5 text-[12px] text-[#4E5866]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6B48]" />
            <span className="max-w-[260px] truncate text-[#172033]" style={{ fontWeight: 720 }}>
              {fileName ?? "장기요양급여 제공기록지"}
            </span>
            <span className="text-[#C8CFD8]">·</span>
            <span>
              총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{rowsLength}명</span>
            </span>
            {notableCount > 0 ? (
              <>
                <span className="text-[#C8CFD8]">·</span>
                <span className="text-[#F59E0B]" style={{ fontWeight: 720 }}>특이사항 {notableCount}건</span>
              </>
            ) : null}
            {errorCount > 0 ? (
              <>
                <span className="text-[#C8CFD8]">·</span>
                <span className="text-[#DC2626]" style={{ fontWeight: 720 }}>오류 {errorCount}건</span>
              </>
            ) : null}
          </span>
          <button
            type="button"
            onClick={onReupload}
            className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 740 }}
          >
            <UploadCloud className="h-4 w-4" />
            다시 업로드
          </button>
        </div>
      ) : null}
    </header>
  );
}

export function WorkflowUploadErrorBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-2.5 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="flex-1 leading-relaxed">{message}</span>
      <button
        type="button"
        aria-label="닫기"
        onClick={onDismiss}
        className="flex h-5 w-5 shrink-0 items-center justify-center text-[#B91C1C] hover:opacity-70"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function WorkflowCompletedPanel({
  sentSummary,
  scheduleSettings,
  onReupload,
}: {
  sentSummary: WorkflowSentSummary;
  scheduleSettings: ScheduledSendSettings;
  onReupload: () => void;
}) {
  return (
    <div className="flex min-h-[480px] flex-1 items-center justify-center py-8">
      <div className="w-full max-w-[520px] border border-[#D8DEE8] bg-white p-10 text-center">
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
            sentSummary.totalSent > 0
              ? "bg-[#E9F1EC] text-[#2F6B48]"
              : "bg-[#FFF2DA] text-[#9A661F]"
          }`}
        >
          {sentSummary.totalSent > 0 ? (
            <CheckCircle2 className="h-9 w-9" />
          ) : (
            <AlertTriangle className="h-9 w-9" />
          )}
        </span>
        <h2 className="mt-4 text-[22px] text-[#172033]" style={{ fontWeight: 800 }}>
          {sentSummary.scheduled
            ? "예약이 등록되었습니다"
            : sentSummary.totalSent > 0
              ? "발송이 완료되었습니다"
              : "발송된 건이 없습니다"}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#4E5866]">
          <span className="text-[#172033]" style={{ fontWeight: 760 }}>{sentSummary.totalSent}명</span>
          {sentSummary.scheduled
            ? `의 보호자에게 ${sentSummary.scheduledAtLabel ?? formatScheduledSendLabel(scheduleSettings)}에 발송되도록 예약되었습니다.`
            : sentSummary.totalSent > 0
              ? "의 보호자에게 알림톡이 정상적으로 발송되었습니다."
              : "의 보호자에게 알림톡이 발송되었습니다. 미동의/실패 사유를 아래에서 확인해 주세요."}
        </p>

        {!sentSummary.scheduled ? (
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="border border-[#D8E8DD] bg-[#F4FAF6] px-3 py-2">
              <p className="text-[11px] text-[#3F7251]" style={{ fontWeight: 720 }}>발송 성공</p>
              <p className="mt-0.5 text-[18px] text-[#2F6B48]" style={{ fontWeight: 800 }}>
                {sentSummary.totalSent}
              </p>
            </div>
            <div className="border border-[#F0E1BE] bg-[#FFFBF1] px-3 py-2">
              <p className="text-[11px] text-[#9A661F]" style={{ fontWeight: 720 }}>미동의 건너뜀</p>
              <p className="mt-0.5 text-[18px] text-[#9A661F]" style={{ fontWeight: 800 }}>
                {sentSummary.skipped}
              </p>
            </div>
            <div className="border border-[#E8C8C6] bg-[#FCEEEE] px-3 py-2">
              <p className="text-[11px] text-[#B23A3A]" style={{ fontWeight: 720 }}>실패</p>
              <p className="mt-0.5 text-[18px] text-[#B23A3A]" style={{ fontWeight: 800 }}>
                {sentSummary.failed}
              </p>
            </div>
          </div>
        ) : null}

        {!sentSummary.scheduled && sentSummary.skipped > 0 ? (
          <p className="mt-3 text-[12px] leading-relaxed text-[#7A5C00]">
            미동의 건은{" "}
            <a href="/admin/residents" className="underline hover:text-[#5A4400]">
              입소자 관리
            </a>
            에서 각 보호자의 수신 상태를 "수신 승인"으로 변경한 뒤 재발송하세요.
          </p>
        ) : null}
        <button
          type="button"
          onClick={onReupload}
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[13.5px] text-white transition hover:bg-[#172033]"
          style={{ fontWeight: 760 }}
        >
          <UploadCloud className="h-4 w-4" />
          새 문서 업로드
        </button>
      </div>
    </div>
  );
}

export function WorkflowSetupRequiredModal({
  open,
  onClose,
  onGoDashboard,
}: {
  open: boolean;
  onClose: () => void;
  onGoDashboard: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[480px] overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_-24px_rgba(20,35,58,0.35)]"
      >
        <header className="flex items-center justify-between bg-[#F4F6F8] px-5 py-4">
          <div className="flex items-center gap-2 text-[#374151]">
            <Info className="h-5 w-5" />
            <h2 className="text-[15px]" style={{ fontWeight: 760 }}>
              입소자·보호자 등록 필요
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            돌봄기록을 업로드하려면 먼저 <span className="text-[#111827]" style={{ fontWeight: 700 }}>입소자</span>와{" "}
            <span className="text-[#111827]" style={{ fontWeight: 700 }}>보호자</span>가 등록되어 있어야 합니다.
          </p>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#6B7280]">
            1. 입소자 엑셀 등록 → 2. 보호자 엑셀 등록 → 3. 돌봄기록 업로드
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 700 }}
          >
            닫기
          </button>
          <button
            type="button"
            onClick={onGoDashboard}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151]"
            style={{ fontWeight: 760 }}
          >
            <UploadCloud className="h-4 w-4" />
            대시보드로 이동
          </button>
        </footer>
      </div>
    </div>
  );
}
