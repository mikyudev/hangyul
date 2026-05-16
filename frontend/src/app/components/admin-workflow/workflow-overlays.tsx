import {
  useEffect,
  useState,
  type ChangeEvent,
  type RefObject,
} from "react";
import {
  ArrowRight,
  CalendarClock,
  Info,
  Loader2,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { formatScheduledSendLabel, type ScheduledSendSettings } from "../../lib/notification-settings";
import { ScheduleDateTimePicker } from "./schedule-date-time-picker";
import { type SendMode, type SendPhotoSummary } from "./workflow-row-utils";
export function ProgramUploadModal({
  open,
  uploading,
  error,
  result,
  inputRef,
  onClose,
  onFileChange,
}: {
  open: boolean;
  uploading: boolean;
  error: string | null;
  result: { createdCount: number; matched: number; unmatched: number } | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !uploading) onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, uploading, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={() => {
        if (!uploading) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#263247]" />
            <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 800 }}>
              프로그램 운영기록 업로드
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#4E5866] transition hover:bg-[#EEF1F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4E5866]">
          <p>
            프로그램 운영기록 엑셀 파일을 업로드하면 프로그램과 참여자가 한 번에 등록됩니다.
            업로드 후 상단 필터 드롭다운에 해당 프로그램이 나타납니다.
          </p>

          {result ? (
            <div className="border border-[#D8E8DD] bg-[#F4FAF6] px-3 py-2.5 text-[12.5px] text-[#2F6B48]">
              <p style={{ fontWeight: 760 }}>업로드가 완료되었습니다.</p>
              <p className="mt-1">
                생성된 프로그램 {result.createdCount}건 · 매칭된 참여자 {result.matched}명
                {result.unmatched > 0 ? ` · 미매칭 ${result.unmatched}명` : ""}
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="border border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#B91C1C]">
              {error}
            </div>
          ) : null}

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={onFileChange}
            className="hidden"
          />
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 760 }}
          >
            {result ? "닫기" : "취소"}
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 800 }}
          >
            <UploadCloud className="h-4 w-4" />
            {uploading ? "업로드 중..." : result ? "다시 업로드" : "엑셀 파일 선택"}
          </button>
        </footer>
      </div>
    </div>
  );
}

export function DuplicateUploadWarningModal({
  open,
  targetPeriod,
  pendingFileName,
  confirmLabel = "그대로 업로드 진행",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  targetPeriod: string;
  pendingFileName?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  // targetPeriod는 백엔드에서 ISO 날짜 문자열(YYYY-MM-DD)로 옴 — 사용자에게는 점 형식으로 표시
  const displayDate = targetPeriod ? targetPeriod.replaceAll("-", ".") : "-";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onCancel}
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
              돌봄기록 중복 확인
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            <span className="text-[#111827]" style={{ fontWeight: 700 }}>{displayDate}</span> 날짜의 돌봄기록이 이미 등록되어 있습니다.
          </p>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#374151]">
            <p style={{ fontWeight: 680 }}>그대로 진행하면 기존 정제본을 덮어쓰고 AI가 다시 정제합니다.</p>
            <p className="mt-1 text-[#6B7280]">덮어쓰기 후 이전 정제본/편집 내용은 복구되지 않습니다.</p>
          </div>

          {pendingFileName ? (
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
              <p className="text-[11px] text-[#6B7280]" style={{ fontWeight: 720 }}>업로드한 파일</p>
              <p className="mt-1 truncate text-[13px] text-[#111827]" style={{ fontWeight: 700 }}>{pendingFileName}</p>
            </div>
          ) : null}
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 700 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151]"
            style={{ fontWeight: 760 }}
          >
            <UploadCloud className="h-4 w-4" />
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}

export function ProgramDuplicateWarningModal({
  open,
  targetPeriod,
  pendingFileName,
  overlappingDates,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  targetPeriod: string;
  pendingFileName?: string;
  overlappingDates: string[];
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  const displayPeriod = targetPeriod ? targetPeriod.replaceAll("-", ".") : "-";
  const displayDates = overlappingDates.slice(0, 5).map((date) => date.replaceAll("-", "."));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onCancel}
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
              프로그램 중복 확인
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            <span className="text-[#111827]" style={{ fontWeight: 700 }}>{displayPeriod}</span> 기간의 프로그램 기록이 이미 있습니다. 그대로 진행하면 새 파일 기준으로 다시 등록합니다.
          </p>
          {displayDates.length > 0 ? (
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#374151]">
              <p style={{ fontWeight: 680 }}>겹치는 날짜</p>
              <p className="mt-1 text-[#6B7280]">{displayDates.join(", ")}</p>
            </div>
          ) : null}
          {pendingFileName ? (
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
              <p className="text-[11px] text-[#6B7280]" style={{ fontWeight: 720 }}>업로드한 파일</p>
              <p className="mt-1 truncate text-[13px] text-[#111827]" style={{ fontWeight: 700 }}>{pendingFileName}</p>
            </div>
          ) : null}
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 700 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151]"
            style={{ fontWeight: 760 }}
          >
            <UploadCloud className="h-4 w-4" />
            그대로 등록 진행
          </button>
        </footer>
      </div>
    </div>
  );
}

export function SendConfirmModal({
  open,
  mode,
  targetCount,
  selectedNames,
  photoSummaries,
  scheduleSettings,
  scheduleError,
  confirming,
  onScheduleChange,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  mode: SendMode;
  targetCount: number;
  selectedNames: string[];
  photoSummaries: SendPhotoSummary[];
  scheduleSettings: ScheduledSendSettings;
  scheduleError: string | null;
  confirming: boolean;
  onScheduleChange: (next: ScheduledSendSettings) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [targetsExpanded, setTargetsExpanded] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  useEffect(() => {
    if (open) setTargetsExpanded(false);
  }, [open]);

  if (!open) return null;

  const sendCount = targetCount;
  const scheduleEnabled = mode === "scheduled";
  const scheduledLabel = formatScheduledSendLabel(scheduleSettings);
  const headerTitle = scheduleEnabled ? "예약 발송 확인" : "즉시 발송 확인";
  const visibleNames = targetsExpanded ? selectedNames : selectedNames.slice(0, 8);
  const hiddenNameCount = Math.max(0, selectedNames.length - 8);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(20,35,58,0.48)] px-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[calc(100vh-48px)] w-full max-w-[720px] overflow-y-auto overflow-x-hidden border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2">
            {scheduleEnabled ? (
              <CalendarClock className="h-4 w-4 text-[#263247]" />
            ) : (
              <Send className="h-4 w-4 text-[#263247]" />
            )}
            <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 780 }}>
              {headerTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#4E5866] transition hover:bg-[#F4F6F8] hover:text-[#172033]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 px-5 py-5">
          <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
            선택한{" "}
            <span className="text-[#172033]" style={{ fontWeight: 800 }}>{sendCount}명</span>
            의 보호자에게 알림톡이 {scheduleEnabled ? `${scheduledLabel}에 예약됩니다.` : "즉시 발송됩니다."}
          </p>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#374151]">
            <p style={{ fontWeight: 680 }}>중복 발송 주의</p>
            <p className="mt-1 leading-relaxed text-[#6B7280]">
              같은 날짜에 이미 알림톡을 받은 보호자가 포함되어 있으면 같은 내용이 다시 발송될 수 있습니다.
            </p>
          </div>

          <div className="border border-[#D8DEE8] bg-white px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] text-[#677180]" style={{ fontWeight: 760 }}>
                발송 대상
              </p>
              {hiddenNameCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setTargetsExpanded((current) => !current)}
                  className="inline-flex h-7 items-center border border-[#D8DEE8] bg-[#F8FAFC] px-2 text-[12px] text-[#263247] transition hover:bg-[#EEF2F7]"
                  style={{ fontWeight: 760 }}
                >
                  {targetsExpanded ? "접기" : `+${hiddenNameCount}`}
                </button>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {visibleNames.map((name, index) => (
                <span key={`${name}-${index}`} className="border border-[#D8DEE8] bg-[#F8FAFC] px-2 py-1 text-[12px] text-[#172033]">
                  {name}
                </span>
              ))}
            </div>
          </div>

          <div className="border border-[#D8DEE8] bg-white px-3.5 py-3">
            <p className="text-[12px] text-[#677180]" style={{ fontWeight: 760 }}>
              첨부 사진 확인
            </p>
            {photoSummaries.length > 0 ? (
              <div className="mt-2 space-y-1.5">
                {photoSummaries.map((summary) => (
                  <div
                    key={summary.id}
                    className="flex flex-wrap items-center justify-between gap-2 border border-[#E5E7EB] bg-[#FAFBFC] px-3 py-2 text-[12.5px]"
                  >
                    <span className="text-[#172033]" style={{ fontWeight: 760 }}>
                      {summary.programName}
                    </span>
                    <span className="text-[#4E5866]">
                      {summary.targetCount}명 · 사진 {summary.photoCount}장
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[12.5px] text-[#7A8898]">이번 발송에 첨부된 프로그램 사진은 없습니다.</p>
            )}
          </div>

          <div className="border border-[#D8DEE8] bg-[#FAFBFC] px-4 py-3">
            <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
              {scheduleEnabled ? "예약" : "즉시 발송"}
            </p>

            {scheduleEnabled ? (
              <ScheduleDateTimePicker
                settings={scheduleSettings}
                errorMessage={scheduleError}
                onChange={onScheduleChange}
              />
            ) : (
              <p className="mt-2 text-[11.5px] text-[#7A8898]">확인 후 바로 보호자에게 알림톡이 발송됩니다.</p>
            )}
          </div>
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:bg-[#8E98A8]"
            style={{ fontWeight: 760 }}
          >
            {confirming ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                처리 중
              </>
            ) : scheduleEnabled ? (
              <>
                <CalendarClock className="h-4 w-4" />
                예약 등록
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                발송
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}

export function ActionBar({
  activeMode,
  selectedCount,
  sendableCount,
  onImmediateSend,
  onScheduledSend,
  onClearSelection,
}: {
  activeMode: SendMode | null;
  selectedCount: number;
  sendableCount: number;
  onImmediateSend: () => void;
  onScheduledSend: () => void;
  onClearSelection: () => void;
}) {
  const hasSelection = selectedCount > 0;
  const immediateActive = activeMode === "immediate";
  const scheduledActive = activeMode === "scheduled";

  return (
    <div className="pointer-events-none fixed bottom-0 left-[84px] right-0 z-40 bg-transparent px-4 py-3 sm:px-6 lg:px-7">
      <div className="pointer-events-none mx-auto flex w-full max-w-[1840px] flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {hasSelection ? (
            <div className="flex min-w-[240px] flex-1 flex-wrap items-center gap-2 border border-[#CAD3DF] bg-[#F4F6F8] px-3 py-2 text-[12.5px] text-[#172033]">
              <span style={{ fontWeight: 760 }}>
                <span className="text-[#263247]">{selectedCount}명</span> 선택됨
              </span>
              <span className="text-[#7A8898]">/ 발송 가능 {sendableCount}명</span>
              <button
                type="button"
                onClick={onClearSelection}
                className="ml-auto whitespace-nowrap text-[12px] text-[#4E5866] underline-offset-2 hover:underline"
                style={{ fontWeight: 720 }}
              >
                선택 해제
              </button>
            </div>
          ) : (
            <div className="flex min-w-[240px] flex-1 items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-2 text-[12.5px] text-[#4E5866]">
              <span style={{ fontWeight: 720 }}>발송할 입소자를 선택해 주세요</span>
              <span className="text-[#7A8898]">/ 발송 가능 {sendableCount}명</span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onImmediateSend}
            disabled={!hasSelection}
            className={`group relative inline-flex h-12 items-center gap-2 overflow-hidden border border-[#263247] px-5 text-[14px] shadow-[0_14px_28px_-18px_rgba(20,35,58,0.35)] transition disabled:cursor-not-allowed disabled:border-[#C7D0DC] disabled:text-[#9AA5B3] disabled:shadow-none ${
              immediateActive ? "bg-[#263247] text-white" : "bg-white text-[#263247]"
            }`}
            style={{ fontWeight: 800 }}
          >
            <span aria-hidden className={`absolute inset-x-0 bottom-0 bg-[#263247] transition-all duration-300 ease-out group-hover:h-full ${immediateActive ? "h-full" : "h-0"}`} />
            <span className="relative z-10 inline-flex items-center gap-2 transition-colors group-hover:text-white">
              <Send className="h-4 w-4" />
              즉시 발송
            </span>
          </button>
          <button
            type="button"
            onClick={onScheduledSend}
            disabled={!hasSelection}
            className={`group relative inline-flex h-12 items-center gap-2 overflow-hidden border border-[#263247] px-5 text-[14px] shadow-[0_14px_28px_-18px_rgba(20,35,58,0.35)] transition disabled:cursor-not-allowed disabled:border-[#C7D0DC] disabled:text-[#9AA5B3] disabled:shadow-none ${
              scheduledActive ? "bg-[#263247] text-white" : "bg-white text-[#263247]"
            }`}
            style={{ fontWeight: 800 }}
          >
            <span aria-hidden className={`absolute inset-x-0 bottom-0 bg-[#263247] transition-all duration-300 ease-out group-hover:h-full ${scheduledActive ? "h-full" : "h-0"}`} />
            <span className="relative z-10 inline-flex items-center gap-2 transition-colors group-hover:text-white">
              <CalendarClock className="h-4 w-4" />
              예약 발송
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
