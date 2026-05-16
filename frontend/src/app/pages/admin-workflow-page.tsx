import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type RefObject,
} from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarClock,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  CircleSlash,
  FileSpreadsheet,
  Info,
  ListChecks,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { EvergreenLogoMark } from "../components/logo-text";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  formatScheduledAtLabel,
  formatScheduledSendLabel,
  getScheduledSendOffsetDateTime,
  getScheduledSendSettings,
  getTodayDateString,
  isScheduledSendInPast,
  normalizeScheduledSendSettings,
  saveScheduledReservationSummary,
  saveScheduledSendSettings,
  type ScheduledSendSettings,
} from "../lib/notification-settings";
import {
  clearWorkflowResultCache,
  readWorkflowResultCache,
  writeWorkflowResultCache,
  type ProgramUploadSnapshot,
  type SortDirection,
  type SortField,
  type WorkflowPhotoUploadSnapshot,
  type WorkflowResultCache,
  type WorkflowStage,
} from "../components/admin-workflow/workflow-cache";
import { listGuardians, listResidents } from "../lib/management-api";
import { ApiError } from "../lib/api-client";
import { sendNotifs } from "../lib/notif-api";
import {
  approveDecision,
  approveDrafts,
  careRecordsDecision,
  deleteProgramPhoto,
  getCareRecordsSseUrl,
  getDraftPreview,
  getDrafts,
  getProgramDetail,
  listPrograms,
  programUploadDecision,
  updateDraftText,
  uploadCareRecords,
  uploadProgramPhotos,
  uploadPrograms,
  type DraftSummary,
  type CareRecordUploadResult,
  type ProgramListItem,
  type ProgramUploadResult,
} from "../lib/records-api";
import kakaoSquare from "../../assets/kakao/kakao-square.svg";

type ReviewStatus = "정상" | "특이사항" | "오류";
type SendMode = "immediate" | "scheduled";
type SendPhotoSummary = {
  id: string;
  programName: string;
  targetCount: number;
  photoCount: number;
};

const SECTION_KEYS = ["health", "activity"] as const;
type SectionKey = (typeof SECTION_KEYS)[number];

type SectionState = {
  summary: string;
  notable: string;
};

type UploadRow = {
  draftId: number;
  residentId: number;
  id: string;
  name: string;
  room: string;
  floor: string;
  activityName: string;
  sections: Record<SectionKey, SectionState>;
  approvalStatus: string;
  status: ReviewStatus;
  updatedAt: string;
  selected: boolean;
};

type ProgramFilterOption = {
  value: string;
  label: string;
};

const pageSize = 8;

const sectionLabels: Record<SectionKey, string> = {
  health: "건강·간호",
  activity: "식사·신체활동",
};

const statusDotColor: Record<ReviewStatus, string> = {
  정상: "bg-[#16A34A]",
  특이사항: "bg-[#F59E0B]",
  오류: "bg-[#DC2626]",
};

// 백엔드(CareRecordPreviewTemplateService)는 특이사항이 비어 있을 때 아래 fallback 문장을 반환한다.
// 보호자 알림톡 본문에 빈 칸이 가지 않도록 백엔드가 채워 보내지만, 시설 직원 화면(편집/현황)에서는
// 이 fallback을 "실제 특이사항 없음"으로 인식해 정상/주황 색상과 편집 UI를 결정해야 한다.
const NO_SPECIAL_NOTE_FALLBACK = "오늘 특이하게 전달드릴 내용은 없었습니다.";

function isFallbackNoNotable(text: string): boolean {
  return text.trim() === NO_SPECIAL_NOTE_FALLBACK;
}

/** section.notable이 실제 의미 있는 특이사항을 담고 있는지 (백엔드 fallback 문장은 제외) */
function hasRealNotable(section: SectionState): boolean {
  const trimmed = section.notable.trim();
  if (trimmed.length === 0) return false;
  if (isFallbackNoNotable(trimmed)) return false;
  return true;
}

/** row의 두 영역(건강·간호 / 식사·신체활동) 중 하나라도 실제 특이사항이 있는지 */
function rowHasRealNotable(row: UploadRow): boolean {
  return SECTION_KEYS.some((key) => hasRealNotable(row.sections[key]));
}

/**
 * row 표시 상태:
 * - 백엔드 approvalStatus가 "오류"인 row는 그대로 빨강
 * - 그 외엔 두 영역 중 하나라도 실제 특이사항이 있으면 "특이사항"(주황), 모두 fallback이거나 비어있으면 "정상"(초록)
 */
function derivedStatus(row: UploadRow): ReviewStatus {
  if (row.status === "오류") return "오류";
  return rowHasRealNotable(row) ? "특이사항" : "정상";
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span
      role="img"
      aria-label={status}
      title={status}
      className={`inline-block h-2.5 w-2.5 rounded-full ${statusDotColor[status]}`}
    />
  );
}
function SectionStateBadge({
  section,
  disabled,
  withLabel = false,
}: {
  section: SectionState;
  disabled: boolean;
  withLabel?: boolean;
}) {
  if (disabled) {
    return <span className="text-[12px] text-[#A8B1BF]">—</span>;
  }
  const hasNotable = hasRealNotable(section);
  const label = hasNotable ? "특이사항" : "정상";
  const color = hasNotable ? statusDotColor["특이사항"] : statusDotColor["정상"];

  if (withLabel) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
        <span className="text-[13.5px] text-[#172033]" style={{ fontWeight: 720 }}>
          {label}
        </span>
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-block h-2.5 w-2.5 rounded-full ${color}`}
    />
  );
}

function SectionCell({ section, disabled }: { section: SectionState; disabled: boolean }) {
  if (disabled) {
    return <span className="text-[13px] text-[#A8B1BF]">—</span>;
  }
  return <SectionStateBadge section={section} disabled={false} />;
}

function SortableHeader({
  label,
  field,
  activeField,
  direction,
  onSort,
  className,
}: {
  label: string;
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  className?: string;
}) {
  const active = activeField === field;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;

  return (
    <th className={`border-r border-[#D8DEE8] px-2 py-2 ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="flex w-full items-center justify-between gap-1 text-left text-[12.5px] text-[#4F5968] transition hover:text-[#172033]"
        style={{ fontWeight: active ? 820 : 760 }}
      >
        <span className="whitespace-nowrap">{label}</span>
        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#263247]" : "text-[#9AA5B3]"}`} />
      </button>
    </th>
  );
}

function UploadProgressMeter({
  label,
  progress,
  tone = "neutral",
}: {
  label: string;
  progress: number;
  tone?: "neutral" | "success" | "warning";
}) {
  const barColor =
    tone === "success" ? "bg-[#3F7B52]" : tone === "warning" ? "bg-[#A06A16]" : "bg-[#263247]";

  return (
    <div className="mx-auto mt-4 w-full max-w-[260px]">
      <div className="mb-1.5 flex items-center justify-between text-[12px] text-[#5F6B7A]">
        <span style={{ fontWeight: 760 }}>{label}</span>
        <span className="text-[#172033]" style={{ fontWeight: 820 }}>
          {progress}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#E5EAF1]">
        <span
          className={`block h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(0, Math.min(progress, 100))}%` }}
        />
      </div>
    </div>
  );
}

function UploadHero({
  isDragging,
  isProgramDragging,
  careRecordChecking,
  careRecordVerified,
  inputRef,
  programInputRef,
  selectedCareRecordFileName,
  programFileName,
  programUploading,
  programUploadError,
  programUploadDone,
  canContinue,
  onDrop,
  onDragOver,
  onDragLeave,
  onProgramDrop,
  onProgramDragOver,
  onProgramDragLeave,
  onUploadClick,
  onInputChange,
  onProgramUploadClick,
  onProgramInputChange,
  onContinue,
}: {
  isDragging: boolean;
  isProgramDragging: boolean;
  careRecordChecking: boolean;
  careRecordVerified: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  programInputRef: RefObject<HTMLInputElement | null>;
  selectedCareRecordFileName?: string;
  programFileName?: string;
  programUploading: boolean;
  programUploadError: string | null;
  programUploadDone: boolean;
  canContinue: boolean;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onProgramDrop: (event: DragEvent<HTMLDivElement>) => void;
  onProgramDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onProgramDragLeave: () => void;
  onUploadClick: () => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProgramUploadClick: () => void;
  onProgramInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onContinue: () => void;
}) {
  const careRecordSelected = Boolean(selectedCareRecordFileName);
  const careRecordReady = careRecordVerified;
  const programReady = Boolean(programUploadDone);
  const careRecordProgress = careRecordReady ? 100 : careRecordChecking ? 48 : careRecordSelected ? 28 : isDragging ? 18 : 0;
  const [programProgress, setProgramProgress] = useState(0);

  useEffect(() => {
    if (programReady) {
      setProgramProgress(100);
      return undefined;
    }

    if (!programUploading) {
      setProgramProgress(programFileName ? 28 : 0);
      return undefined;
    }

    setProgramProgress(6);
    const timer = window.setInterval(() => {
      setProgramProgress((current) => Math.min(current + 11, 92));
    }, 260);

    return () => window.clearInterval(timer);
  }, [programFileName, programReady, programUploading]);

  return (
    <section className="px-1 py-2">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.pdf"
        className="sr-only"
        onChange={onInputChange}
      />
      <input
        ref={programInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={onProgramInputChange}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => {
            if (!careRecordChecking) {
              onUploadClick();
            }
          }}
          role="button"
          tabIndex={careRecordChecking ? -1 : 0}
          aria-disabled={careRecordChecking}
          onKeyDown={(event) => {
            if ((event.key === "Enter" || event.key === " ") && !careRecordChecking) {
              event.preventDefault();
              onUploadClick();
            }
          }}
          className={`group relative flex min-h-[420px] cursor-pointer flex-col justify-between overflow-hidden bg-white p-6 text-left shadow-[0_28px_70px_-48px_rgba(20,35,58,0.55)] ring-1 transition ${
            careRecordReady
              ? "bg-[#FBFEFC] ring-[#2F6B48]"
              : careRecordChecking || isDragging
                ? "ring-[#263247]"
                : "ring-[#E1E7EF] hover:-translate-y-0.5 hover:ring-[#A8B7CA]"
          }`}
        >
          {careRecordReady ? (
            <span
              className="absolute right-5 top-5 inline-flex items-center gap-1.5 bg-[#2F6B48] px-3 py-1.5 text-[12px] text-white shadow-[0_12px_24px_-16px_rgba(47,107,72,0.85)]"
              style={{ fontWeight: 820 }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              준비 완료
            </span>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center bg-[#EEF1F5] text-[#263247]">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
            </div>
            <h3 className="mt-4 text-[19px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
              장기요양급여 제공기록지
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#596371]">
              AI가 건강·간호 / 식사·신체활동 영역으로 나눠 보호자용 문구를 정제합니다.
            </p>
          </div>
          <div
            className={`mt-8 border-2 border-dashed px-5 py-7 text-center transition ${
              careRecordReady
                ? "border-solid border-[#2F6B48] bg-[#F0F8F2] shadow-[inset_0_0_0_1px_rgba(47,107,72,0.12),0_18px_40px_-34px_rgba(47,107,72,0.9)]"
                : isDragging
                  ? "border-[#263247] bg-[#F7F9FC]"
                  : "border-[#B8C2D0] bg-[#FAFBFC]"
            }`}
          >
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_18px_38px_-28px_rgba(20,35,58,0.7)] transition group-hover:-translate-y-1 ${
                careRecordReady ? "bg-[#2F6B48] text-white" : "bg-[#E9EEF6] text-[#263247]"
              }`}
            >
              {careRecordChecking ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : careRecordReady ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : (
                <UploadCloud className="h-8 w-8" />
              )}
            </div>
            {careRecordChecking ? (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-[#263247]" style={{ fontWeight: 760 }}>
                돌봄기록 중복 확인 중
              </p>
            ) : selectedCareRecordFileName ? (
              <div
                className="mx-auto mt-4 flex max-w-[340px] items-center justify-center gap-2 bg-white px-3 py-2 text-[13px] text-[#2F6B48] shadow-[0_14px_34px_-28px_rgba(47,107,72,0.95)] ring-1 ring-[#C8E0CD]"
                style={{ fontWeight: 820 }}
                aria-live="polite"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{selectedCareRecordFileName}</span>
              </div>
            ) : (
              <p className="mt-4 text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                파일을 끌어오거나 선택해 주세요
              </p>
            )}
            <p className="mt-1 text-[12px] text-[#7A8898]">.xlsx / .xls / .pdf</p>
            <UploadProgressMeter
              label={careRecordReady ? "확인 완료" : careRecordChecking ? "중복 확인 중" : "대기 중"}
              progress={careRecordProgress}
              tone={careRecordReady ? "success" : "neutral"}
            />
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (!careRecordChecking) {
                  onUploadClick();
                }
              }}
              disabled={careRecordChecking}
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 760 }}
            >
              <UploadCloud className="h-4 w-4" />
              {selectedCareRecordFileName ? "파일 변경" : "파일 선택"}
            </button>
          </div>
        </div>

        <div
          onDrop={onProgramDrop}
          onDragOver={onProgramDragOver}
          onDragLeave={onProgramDragLeave}
          onClick={() => {
            if (!programUploading) {
              onProgramUploadClick();
            }
          }}
          role="button"
          tabIndex={programUploading ? -1 : 0}
          aria-disabled={programUploading}
          onKeyDown={(event) => {
            if ((event.key === "Enter" || event.key === " ") && !programUploading) {
              event.preventDefault();
              onProgramUploadClick();
            }
          }}
          className={`group relative flex min-h-[420px] cursor-pointer flex-col justify-between overflow-hidden bg-white p-6 text-left shadow-[0_28px_70px_-48px_rgba(20,35,58,0.55)] ring-1 transition ${
            programReady
              ? "bg-[#FBFEFC] ring-[#2F6B48]"
              : isProgramDragging
                ? "ring-[#263247]"
              : programUploadError
                ? "ring-[#D7A3A3]"
                : "ring-[#E1E7EF] hover:-translate-y-0.5 hover:ring-[#A8B7CA]"
          }`}
        >
          {programReady ? (
            <span
              className="absolute right-5 top-5 inline-flex items-center gap-1.5 bg-[#2F6B48] px-3 py-1.5 text-[12px] text-white shadow-[0_12px_24px_-16px_rgba(47,107,72,0.85)]"
              style={{ fontWeight: 820 }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              업로드 완료
            </span>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center bg-[#EEF1F5] text-[#263247]">
                <ListChecks className="h-5 w-5" />
              </span>
            </div>
            <h3 className="mt-4 text-[19px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
              프로그램 등록
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#596371]">
              프로그램 운영기록 엑셀을 먼저 등록해 이후 필터와 사진 첨부 흐름을 바로 사용할 수 있게 합니다.
            </p>
          </div>
          <div
            className={`mt-8 border-2 border-dashed px-5 py-7 text-center transition ${
              programReady
                ? "border-solid border-[#2F6B48] bg-[#F0F8F2] shadow-[inset_0_0_0_1px_rgba(47,107,72,0.12),0_18px_40px_-34px_rgba(47,107,72,0.9)]"
                : isProgramDragging
                  ? "border-[#263247] bg-[#F7F9FC]"
                : programUploadError
                  ? "border-[#D7A3A3] bg-[#FFF8F8]"
                  : "border-[#B8C2D0] bg-[#FAFBFC]"
            }`}
          >
            <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_18px_38px_-28px_rgba(20,35,58,0.7)] transition group-hover:-translate-y-1 ${
                programReady
                  ? "bg-[#2F6B48] text-white"
                  : programUploading
                    ? "bg-[#E8EDF6] text-[#263247]"
                    : "bg-[#E9EEF6] text-[#263247]"
              }`}
            >
              {programUploading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : programReady ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : isProgramDragging ? (
                <UploadCloud className="h-8 w-8" />
              ) : (
                <ListChecks className="h-8 w-8" />
              )}
            </div>
            {programUploading ? (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-[#263247]" style={{ fontWeight: 760 }}>
                프로그램 파일 업로드 중
              </p>
            ) : programUploadDone ? (
              <div
                className="mx-auto mt-4 flex max-w-[340px] items-center justify-center gap-2 bg-white px-3 py-2 text-[13px] text-[#2F6B48] shadow-[0_14px_34px_-28px_rgba(47,107,72,0.95)] ring-1 ring-[#C8E0CD]"
                style={{ fontWeight: 820 }}
                aria-live="polite"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{programFileName ?? "업로드 완료"}</span>
              </div>
            ) : programFileName ? (
              <p className="mt-4 truncate text-[13px] text-[#7A5C00]" style={{ fontWeight: 720 }}>
                {programFileName}
              </p>
            ) : (
              <p className="mt-4 text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                엑셀 파일을 선택해 주세요
              </p>
            )}
            <p className="mt-1 text-[12px] text-[#7A8898]">.xlsx / .xls</p>
            <UploadProgressMeter
              label={programReady ? "업로드 완료" : programUploading ? "업로드 중" : "대기 중"}
              progress={programProgress}
              tone={programReady ? "success" : programUploadError ? "warning" : "neutral"}
            />
            {programUploadError ? (
              <p className="mt-2 text-[12px] leading-relaxed text-[#B91C1C]">{programUploadError}</p>
            ) : null}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (!programUploading) {
                  onProgramUploadClick();
                }
              }}
              disabled={programUploading}
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 760 }}
            >
              <UploadCloud className="h-4 w-4" />
              {programUploadDone ? "파일 변경" : "파일 선택"}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue}
          className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:bg-[#AEB8C8]"
          style={{ fontWeight: 800 }}
        >
          다음
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

function LoadingStage({
  fileName,
  progress,
}: {
  fileName?: string;
  progress: number;
}) {
  const safeProgress = Math.max(0, Math.min(progress, 100));

  return (
    <section className="border border-[#D8DEE8] bg-white p-8 sm:p-12">
      <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
        <div className="relative flex h-32 w-32 items-center justify-center" role="status" aria-label="문서 분석 중">
          <div className="absolute inset-0 rounded-full border-[10px] border-[#E8EDF4]" />
          <div className="absolute inset-0 animate-spin rounded-full border-[10px] border-transparent border-r-[#263247] border-t-[#263247]" />
          <div className="absolute inset-4 rounded-full bg-white shadow-[inset_0_0_0_1px_#E1E6ED]" />
          <span className="relative text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
            {safeProgress}%
          </span>
        </div>
        <h2 className="mt-5 text-[22px] leading-tight text-[#172033] sm:text-[24px]" style={{ fontWeight: 820 }}>
          문서를 분석하고 있습니다
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#687383]">
          {fileName ? (
            <>
              <span className="text-[#263247]" style={{ fontWeight: 720 }}>
                {fileName}
              </span>{" "}
              파일을 처리 중입니다. 잠시만 기다려 주세요.
            </>
          ) : (
            "잠시만 기다려 주세요."
          )}
        </p>

        <div className="mt-6 h-2 w-full overflow-hidden bg-[#E8EDF4]">
          <div
            className="h-full bg-[#263247] transition-all duration-300"
            style={{ width: `${safeProgress}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] text-[#7A8898]">{safeProgress}% 완료</p>
      </div>

    </section>
  );
}

function KakaoPreview({
  resident,
}: {
  resident?: UploadRow;
}) {
  const isError = resident?.status === "오류";
  const elderName = resident?.name ?? "OOO";
  const guardianName = "보호자";

  const renderSummary = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].summary;
  };

  const renderNotable = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].notable;
  };

  return (
    <div className="border border-[#D8DEE8] bg-[#DCE0E4] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white">
          <EvergreenLogoMark className="h-6 w-6" title="한결" />
        </span>
        <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
          한결 어르신 안부톡
        </p>
      </div>

      <div className="relative bg-white">
        <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#3A2D17] text-[9px] text-[#FCE96A]" style={{ fontWeight: 720 }}>
          kakao
        </span>
        <div className="bg-[#FCE96A] px-4 py-2">
          <p className="text-[13.5px] text-[#3A2D17]" style={{ fontWeight: 720 }}>
            알림톡 도착
          </p>
        </div>
        {isError ? (
          <div className="px-4 py-4 text-[13.5px]">
            <p className="text-[#B94A48]">원본 자료 오류로 발송되지 않습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-1.5 px-4 pb-2 pt-4">
              <CalendarHeart className="h-9 w-9 text-[#3A2D17]" strokeWidth={1.5} />
              <p className="text-[16px] text-[#172033]" style={{ fontWeight: 820 }}>
                오늘 어르신 소식
              </p>
            </div>
            <hr className="mx-4 border-t border-[#E3E7EE]" />
            <div className="space-y-2 px-4 py-3 text-[12.5px] leading-relaxed text-[#172033]">
              <p>
                <span style={{ fontWeight: 720 }}>{guardianName}</span>님, 오늘{" "}
                <span style={{ fontWeight: 720 }}>{elderName}</span> 어르신의 케어 내용입니다.
              </p>
              {SECTION_KEYS.map((key) => {
                const summary = renderSummary(key);
                const notable = renderNotable(key);
                return (
                  <div key={key}>
                    <p className="text-[#172033]" style={{ fontWeight: 720 }}>
                      ▶ {sectionLabels[key]}
                    </p>
                    {summary ? (
                      <p className="mt-0.5 text-[#263247]" style={{ fontWeight: 650 }}>
                        {summary}
                      </p>
                    ) : null}
                    {notable ? (
                      <p className="mt-0.5 text-[#9A3F00]" style={{ fontWeight: 760 }}>
                        {notable}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SectionEditorPanel({
  selectedResident,
  notablePosition,
  totalNotable,
  onPrevNotable,
  onNextNotable,
  onResidentSectionChange,
}: {
  selectedResident?: UploadRow;
  notablePosition: number;
  totalNotable: number;
  onPrevNotable: () => void;
  onNextNotable: () => void;
  onResidentSectionChange: (residentId: string, key: SectionKey, field: "summary" | "notable", value: string) => void;
}) {
  const isError = selectedResident?.status === "오류";
  const hasNav = totalNotable > 0;

  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="h-5 w-5 shrink-0 text-[#263247]" />
          <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
            알림톡 내용 편집
          </h2>
          {hasNav ? (
            <span className="text-[13px] tabular-nums text-[#687383]">
              · 특이사항 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{notablePosition || 0}</span> / {totalNotable}
            </span>
          ) : null}
        </div>
        {hasNav ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrevNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#C9D1DC] bg-white px-2.5 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
              style={{ fontWeight: 720 }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              이전
            </button>
            <button
              type="button"
              onClick={onNextNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#263247] bg-[#263247] px-2.5 text-[12px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 720 }}
            >
              다음
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </header>

      <div className="space-y-3 px-5 pb-5 pt-2">
        {!selectedResident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <CheckCircle2 className="h-9 w-9 text-[#3F7251]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              검토할 특이사항이 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              모든 입소자가 정상 상태입니다. 그대로 발송하시거나 표에서 다른 입소자를 직접 선택할 수 있습니다.
            </p>
          </div>
        ) : isError ? (
          <div className="border border-[#E8C8C6] bg-[#FCEEEE] p-4">
            <p className="text-[18px] text-[#172033]" style={{ fontWeight: 800 }}>
              {selectedResident.name}
            </p>
            <div className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-[#B94A48]">
              <CircleSlash className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                원본 자료에 오류가 있어 보호자에게 발송되지 않습니다. 문서를 다시 업로드해 주세요.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
                {selectedResident.name}
              </p>
              <div className="mt-2.5 space-y-2">
                {SECTION_KEYS.map((key) => {
                  const section = selectedResident.sections[key];
                  // 색상은 실제 특이사항(백엔드 fallback 제외) 유무로 결정.
                  // 텍스트박스는 항상 표시하며 버튼 없이 직접 수정만 허용.
                  const hasNotable = hasRealNotable(section);
                  return (
                    <section
                      key={key}
                      className={`border ${
                        hasNotable ? "border-[#E1B05A] bg-[#FFFAEC]" : "border-[#E3E7EE] bg-white"
                      }`}
                    >
                      <header className="flex items-center justify-between px-4 py-2.5">
                        <span className="text-[15px] text-[#172033]" style={{ fontWeight: 720 }}>
                          {sectionLabels[key]}
                        </span>
                        <SectionStateBadge section={section} disabled={false} withLabel />
                      </header>
                      <div className="space-y-3 border-t border-[#E3E7EE] bg-white p-4">
                        <div>
                          <span className="block text-[12.5px] text-[#7A8898]" style={{ fontWeight: 720 }}>
                            요약
                          </span>
                          <p className="mt-1 text-[14px] leading-relaxed text-[#4E5866]">
                            {section.summary}
                          </p>
                        </div>
                        <label className="block">
                          <span className="mb-1.5 block text-[12.5px] text-[#334155]" style={{ fontWeight: 800 }}>
                            특이사항 (직접 수정 가능)
                          </span>
                          <textarea
                            value={section.notable}
                            onChange={(event) =>
                              onResidentSectionChange(
                                selectedResident.id,
                                key,
                                "notable",
                                event.target.value,
                              )
                            }
                            className="min-h-[96px] w-full resize-none border-2 border-[#475569] bg-white p-2.5 text-[14px] leading-relaxed text-[#182235] outline-none transition focus:border-[#1F2937] focus:ring-2 focus:ring-[#1F2937]/15"
                            style={{ fontWeight: 700 }}
                          />
                        </label>
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function KakaoPreviewPanel({ resident }: { resident?: UploadRow }) {
  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <img src={kakaoSquare} alt="" aria-hidden className="h-5 w-5 shrink-0" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          카카오톡 미리보기
        </h2>
        {resident ? (
          <span className="truncate text-[13px] text-[#687383]">
            · {resident.name} 보호자님께 발송
          </span>
        ) : null}
      </header>
      <div className="px-5 pb-5 pt-2">
        {!resident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <Send className="h-8 w-8 text-[#9AA5B3]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              미리볼 입소자가 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              왼쪽 표에서 입소자를 선택하면 여기에 발송 메시지가 표시됩니다.
            </p>
          </div>
        ) : (
          <KakaoPreview resident={resident} />
        )}
      </div>
    </section>
  );
}

function ResultPanel({
  filteredCount,
  pagedRows,
  selectedId,
  sortField,
  sortDirection,
  page,
  pageCount,
  bulkPhotoTargetCount,
  bulkPhotoInputRef,
  photoUploadHistory,
  photoHistoryOpen,
  expandedPhotoUploadIds,
  photoDeletingIds,
  photoUploading,
  activityFilter,
  activityOptions,
  selectedCount,
  sendableCount,
  programParticipantsLoading,
  onActivityChange,
  onSelectRow,
  onToggleRowChecked,
  onToggleAllChecked,
  onSort,
  onPageChange,
  onBulkPhotoClick,
  onBulkPhotoChange,
  onTogglePhotoHistory,
  onTogglePhotoUpload,
  onDeletePhotoUpload,
  onDeletePhotoFile,
  photoUploadEnabled,
  photoError,
  onDismissPhotoError,
}: {
  filteredCount: number;
  pagedRows: UploadRow[];
  selectedId?: string;
  sortField: SortField;
  sortDirection: SortDirection;
  page: number;
  pageCount: number;
  bulkPhotoTargetCount: number;
  bulkPhotoInputRef: RefObject<HTMLInputElement | null>;
  photoUploadHistory: WorkflowPhotoUploadSnapshot[];
  photoHistoryOpen: boolean;
  expandedPhotoUploadIds: Set<string>;
  photoDeletingIds: Set<string>;
  photoUploading: boolean;
  activityFilter: string;
  activityOptions: ProgramFilterOption[];
  selectedCount: number;
  sendableCount: number;
  programParticipantsLoading: boolean;
  onActivityChange: (value: string) => void;
  onSelectRow: (id: string) => void;
  onToggleRowChecked: (id: string) => void;
  onToggleAllChecked: () => void;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onBulkPhotoClick: () => void;
  onBulkPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onTogglePhotoHistory: () => void;
  onTogglePhotoUpload: (uploadId: string) => void;
  onDeletePhotoUpload: (uploadId: string) => void;
  onDeletePhotoFile: (uploadId: string, fileId: string) => void;
  photoUploadEnabled: boolean;
  photoError: string | null;
  onDismissPhotoError: () => void;
}) {
  const bulkButtonDisabled = programParticipantsLoading || bulkPhotoTargetCount === 0 || !photoUploadEnabled;
  const bulkButtonTitle =
    activityFilter === "전체"
      ? "먼저 프로그램을 선택해 주세요"
      : programParticipantsLoading
        ? "프로그램 참가자 정보를 확인하는 중입니다"
        : bulkPhotoTargetCount === 0
          ? "선택한 프로그램의 사진 첨부 대상이 없습니다"
          : undefined;
  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <ListChecks className="h-5 w-5 shrink-0 text-[#263247]" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          입소자별 결과
        </h2>
        <span className="text-[13px] text-[#687383]">
          · 총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{filteredCount}명</span>
        </span>
      </header>

      <div className="flex items-center justify-between gap-3 border-b border-[#E3E7EE] bg-white px-5 py-3">
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <span className="shrink-0 whitespace-nowrap text-[11.5px] text-[#707A89]" style={{ fontWeight: 720 }}>
            프로그램
          </span>
          <select
            value={activityFilter}
            onChange={(event) => onActivityChange(event.target.value)}
            className="h-9 min-w-0 flex-1 appearance-none border border-[#CAD3DF] bg-white px-2.5 pr-7 text-[12.5px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
          >
            {activityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onBulkPhotoClick}
          disabled={bulkButtonDisabled}
          title={bulkButtonTitle}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
          style={{ fontWeight: 720 }}
        >
          <Camera className="h-4 w-4" />
          {photoUploading ? "사진 첨부 중" : programParticipantsLoading ? "참가자 확인 중" : `${bulkPhotoTargetCount}명에게 사진 첨부`}
        </button>
        <input
          ref={bulkPhotoInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={onBulkPhotoChange}
          className="hidden"
        />
      </div>

      {photoError ? (
        <div className="flex items-center justify-between gap-2 border-b border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2">
          <p className="text-[12.5px] text-[#B91C1C]">{photoError}</p>
          <button
            type="button"
            onClick={onDismissPhotoError}
            aria-label="닫기"
            className="flex h-5 w-5 items-center justify-center text-[#B91C1C] hover:opacity-70"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {photoUploadHistory.length > 0 ? (
        <div className="border-b border-[#D8DEE8] bg-[#F3F5F8]">
          <button
            type="button"
            onClick={onTogglePhotoHistory}
            className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition hover:bg-[#E8EDF4]"
            aria-expanded={photoHistoryOpen}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#263247]" />
              <span className="min-w-0 truncate text-[12px] text-[#263247]" style={{ fontWeight: 760 }}>
                사진 첨부 내역 {photoUploadHistory.length}건
              </span>
            </span>
            {photoHistoryOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#687383]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#687383]" />
            )}
          </button>
          {photoHistoryOpen ? (
            <ul className="border-t border-[#D8DEE8] bg-white">
              {photoUploadHistory.map((upload) => {
                const uploadFiles = upload.files ?? [];
                const visiblePhotoCount = uploadFiles.length || upload.photoCount;
                const uploadOpen = expandedPhotoUploadIds.has(upload.id);
                const uploadDeleting = uploadFiles.some((file) => photoDeletingIds.has(`${upload.id}:${file.id}`));
                return (
                  <li key={upload.id} className="border-b border-[#E3E7EE] last:border-b-0 text-[12px] text-[#263247]">
                    <div className="flex items-center gap-1 px-3 py-1.5 transition hover:bg-[#F7FAFE]">
                      <button
                        type="button"
                        onClick={() => onTogglePhotoUpload(upload.id)}
                        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-left"
                        aria-expanded={uploadOpen}
                      >
                        <span className="min-w-0 truncate" style={{ fontWeight: 720 }}>
                          {upload.programName}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-[#687383]">
                          {upload.targetCount}명 · 사진 {visiblePhotoCount}장
                        </span>
                        {uploadOpen ? (
                          <ChevronUp className="h-3 w-3 shrink-0 text-[#7A8898]" />
                        ) : (
                          <ChevronDown className="h-3 w-3 shrink-0 text-[#7A8898]" />
                        )}
                      </button>
                    </div>
                    {uploadOpen ? (
                      <div className="border-t border-[#EEF1F5] bg-[#FAFBFC] px-3 py-1.5">
                        {uploadFiles.length > 1 ? (
                          <div className="mb-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => onDeletePhotoUpload(upload.id)}
                              disabled={uploadDeleting}
                              className="inline-flex h-5 items-center gap-1 border border-[#E5B8B8] bg-white px-1.5 text-[10.5px] text-[#B23A3A] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-50"
                              title="이 첨부 내역의 사진 전체 삭제"
                            >
                              {uploadDeleting ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Trash2 className="h-2.5 w-2.5" />}
                              전체삭제
                            </button>
                          </div>
                        ) : null}
                        <ul className="flex flex-wrap gap-1.5">
                          {uploadFiles.map((file) => {
                            const deletingKey = `${upload.id}:${file.id}`;
                            const deleting = photoDeletingIds.has(deletingKey);
                            return (
                              <li
                                key={file.id}
                                className="inline-flex h-6 max-w-full items-center gap-1 border border-[#D8DEE8] bg-white pl-2 pr-1 text-[11.5px] text-[#4E5866]"
                              >
                                <span className="max-w-[180px] truncate" title={file.fileName}>
                                  {file.fileName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeletePhotoFile(upload.id, file.id)}
                                  disabled={deleting}
                                  className="inline-flex h-4 w-4 items-center justify-center text-[#B23A3A] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-50"
                                  aria-label={`${file.fileName} 삭제`}
                                  title="첨부 사진 삭제"
                                >
                                  {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-hidden">
        {pagedRows.length > 0 ? (
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#EEF1F5] text-[13px] text-[#4F5968]">
              <tr>
                <th className="w-[40px] border-r border-[#D8DEE8] px-1 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="전체 선택"
                    checked={sendableCount > 0 && selectedCount === sendableCount}
                    ref={(node) => {
                      if (node) node.indeterminate = selectedCount > 0 && selectedCount < sendableCount;
                    }}
                    onChange={onToggleAllChecked}
                    disabled={sendableCount === 0}
                    className="h-4 w-4 cursor-pointer accent-[#263247] disabled:cursor-not-allowed"
                  />
                </th>
                <SortableHeader label="이름 / 호실" field="name" activeField={sortField} direction={sortDirection} onSort={onSort} className="w-auto" />
                <th className="w-[44px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  건강
                </th>
                <th className="w-[60px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  식사·활동
                </th>
                <SortableHeader label="발송" field="status" activeField={sortField} direction={sortDirection} onSort={onSort} className="w-[56px]" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7EE] border-t border-[#E3E7EE]">
              {pagedRows.map((row) => {
                const isError = row.status === "오류";
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`cursor-pointer text-[14px] transition hover:bg-[#F7FAFE] ${
                      selectedId === row.id ? "bg-[#EEF4FF]" : "bg-white"
                    }`}
                  >
                    <td
                      className="border-r border-[#E3E7EE] px-1 py-2.5 text-center"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${row.name} 선택`}
                        checked={row.selected}
                        onChange={() => onToggleRowChecked(row.id)}
                        disabled={isError}
                        className="h-4 w-4 cursor-pointer accent-[#263247] disabled:cursor-not-allowed disabled:opacity-40"
                      />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5">
                      <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 800 }}>
                        {row.name}
                      </p>
                      {(row.floor || row.room) ? (
                        <p className="mt-0.5 truncate text-[12px] text-[#687383]">
                          {[row.floor, row.room].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-1.5 text-center">
                      <SectionCell section={row.sections.health} disabled={isError} />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-1.5 text-center">
                      <SectionCell section={row.sections.activity} disabled={isError} />
                    </td>
                    <td className="px-1 py-1.5 text-center">
                      <StatusBadge status={derivedStatus(row)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full items-center justify-center p-10 text-center text-[14px] text-[#687383]">
            {programParticipantsLoading
              ? "프로그램 참가자를 불러오는 중입니다."
              : "조건에 맞는 결과가 없습니다. 필터를 조정해 주세요."}
          </div>
        )}
      </div>

      {pagedRows.length > 0 ? (
        <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />
      ) : null}
    </section>
  );
}

function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Array.from({ length: Math.min(pageCount, 5) }, (_, index) => index + 1);

  return (
    <div className="flex items-center justify-center gap-2 bg-white px-4 py-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={`h-8 w-8 border text-[12.5px] ${
              page === item
                ? "border-[#263247] bg-[#263247] text-white"
                : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page === pageCount}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ProgramUploadModal({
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

function DuplicateUploadWarningModal({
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

function ProgramDuplicateWarningModal({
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

function ScheduleDateTimePicker({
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

function SendConfirmModal({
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

function ActionBar({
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

// ─── Backend mapping helpers ─────────────────────────────────────────────────

function mapApprovalStatus(approvalStatus: string): ReviewStatus {
  // 백엔드 enum: DRAFT | APPROVED | PUBLISHED. REJECTED는 안전망(미래 확장 대비).
  if (approvalStatus === "APPROVED" || approvalStatus === "PUBLISHED") return "정상";
  if (approvalStatus === "REJECTED") return "오류";
  return "특이사항"; // DRAFT or unknown → needs review
}

function mapDraftToRow(draft: DraftSummary): UploadRow {
  // 주의: draft.previewText는 백엔드에서 RefinedRecord.currentText(JSON 문자열)을 그대로 보내주고 있어
  // 사용자에게 그대로 노출하면 raw JSON이 보인다. 섹션별 요약/특이사항은 row 선택 시
  // getDraftPreview(draftId) 응답으로 채워지므로 초기값은 모두 빈 문자열로 둔다.
  return {
    draftId: draft.draftId,
    residentId: draft.residentId,
    id: String(draft.draftId),
    name: draft.residentName,
    room: "",
    floor: "",
    activityName: "",
    sections: {
      health: { summary: "", notable: "" },
      activity: { summary: "", notable: "" },
    },
    approvalStatus: draft.approvalStatus,
    status: mapApprovalStatus(draft.approvalStatus),
    updatedAt: draft.updatedAt,
    selected: false,
  };
}
function buildNotablePatch(key: SectionKey, value: string): string {
  const patch =
    key === "health"
      ? {
          sections: {
            healthNursing: { specialNote: value },
            cognitiveCommunication: { specialNote: "" },
          },
        }
      : {
          sections: {
            physicalSupport: { specialNote: value },
            functionalRecovery: { specialNote: "" },
          },
        };
  return JSON.stringify(patch);
}

// ─── Page component ───────────────────────────────────────────────────────────

export function AdminWorkflowPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const draftSaveTimers = useRef<Record<string, number>>({});
  const pendingDraftSaves = useRef<Record<string, { draftId: number; payload: string }>>({});
  const loadedDraftIds = useRef<Set<string>>(new Set());
  const workflowCacheReady = useRef(false);
  const workflowRestoringFromCache = useRef(false);
  const sendInFlightRef = useRef(false);
  const [stage, setStage] = useState<WorkflowStage>("idle");
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProgramDragging, setIsProgramDragging] = useState(false);
  const [careRecordPrechecking, setCareRecordPrechecking] = useState(false);
  const [careRecordPrecheckResult, setCareRecordPrecheckResult] = useState<CareRecordUploadResult | null>(null);
  const [careRecordDuplicateConfirmed, setCareRecordDuplicateConfirmed] = useState(false);
  const [careRecordFileName, setCareRecordFileName] = useState<string>();
  const [activeCareRecordUploadId, setActiveCareRecordUploadId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string>();
  const [selectedCareRecordFile, setSelectedCareRecordFile] = useState<File | null>(null);
  const [sortField, setSortField] = useState<SortField>("status");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [activityFilter, setActivityFilter] = useState("전체");
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const [lastPhotoUpload, setLastPhotoUpload] = useState<WorkflowPhotoUploadSnapshot | null>(null);
  const [photoUploadHistory, setPhotoUploadHistory] = useState<WorkflowPhotoUploadSnapshot[]>([]);
  const [photoHistoryOpen, setPhotoHistoryOpen] = useState(false);
  const [expandedPhotoUploadIds, setExpandedPhotoUploadIds] = useState<Set<string>>(() => new Set());
  const [photoDeletingIds, setPhotoDeletingIds] = useState<Set<string>>(() => new Set());
  const [programs, setPrograms] = useState<ProgramListItem[]>([]);
  const [uploadedProgramDates, setUploadedProgramDates] = useState<string[]>([]);
  const [programParticipantIds, setProgramParticipantIds] = useState<Set<number> | null>(null);
  const [programParticipantsLoading, setProgramParticipantsLoading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [programUploading, setProgramUploading] = useState(false);
  const [programUploadError, setProgramUploadError] = useState<string | null>(null);
  const [programFileName, setProgramFileName] = useState<string>();
  const [programUploadResult, setProgramUploadResult] = useState<ProgramUploadSnapshot | null>(null);
  const programUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [scheduleSettings, setScheduleSettings] = useState(() => getScheduledSendSettings());
  const [confirmMode, setConfirmMode] = useState<SendMode | null>(null);
  const [confirmScheduleError, setConfirmScheduleError] = useState<string | null>(null);

  const updateScheduleSettings = (next: ScheduledSendSettings) => {
    const normalized = normalizeScheduledSendSettings(next);
    setScheduleSettings(normalized);
    saveScheduledSendSettings(normalized);
    setConfirmScheduleError(null);
  };
  const [sendingNotifs, setSendingNotifs] = useState(false);
  const [sentSummary, setSentSummary] = useState<{
    totalSent: number;
    skipped: number;
    failed: number;
    scheduled: boolean;
    scheduledAtLabel: string | null;
  } | null>(null);
  // pendingUploadId: 중복 업로드 결정 대기 중인 ID
  const [duplicateWarning, setDuplicateWarning] = useState<{
    pendingFileName: string;
    targetPeriod: string;
    pendingUploadId: number | null;
  } | null>(null);
  const [programDuplicateWarning, setProgramDuplicateWarning] = useState<{
    pendingFileName: string;
    targetPeriod: string;
    overlappingDates: string[];
    pendingUploadId: number | null;
  } | null>(null);
  // 업로드/API 오류 메시지
  const [uploadError, setUploadError] = useState<string | null>(null);
  // 입소자/보호자 미등록 경고 모달
  const [setupRequiredOpen, setSetupRequiredOpen] = useState(false);

  const persistWorkflowCache = (overrides: Partial<Omit<WorkflowResultCache, "version" | "savedAt">> = {}) => {
    const nextStage = overrides.stage ?? (stage === "completed" ? "idle" : stage);
    writeWorkflowResultCache({
      stage: nextStage,
      careRecordFileName,
      careRecordPrecheckResult,
      careRecordDuplicateConfirmed,
      careRecordUploadId: activeCareRecordUploadId,
      fileName,
      progress,
      programFileName,
      programUploadResult,
      uploadedProgramDates,
      lastPhotoUpload,
      photoUploadHistory,
      activityFilter,
      selectedId,
      page,
      sortField,
      sortDirection,
      ...overrides,
    });
  };

  useEffect(() => {
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
      for (const [residentId, timer] of Object.entries(draftSaveTimers.current)) {
        window.clearTimeout(timer);
        const pending = pendingDraftSaves.current[residentId];
        if (pending) {
          void updateDraftText(pending.draftId, pending.payload);
          delete pendingDraftSaves.current[residentId];
        }
      }
      draftSaveTimers.current = {};
    };
  }, []);

  const refreshPrograms = async (targetDates = uploadedProgramDates) => {
    const dates = Array.from(new Set(targetDates)).sort();
    if (dates.length === 0) {
      setPrograms([]);
      return;
    }

    const targetDateSet = new Set(dates);
    try {
      const result = await listPrograms({ from: dates[0], to: dates[dates.length - 1] });
      setPrograms(result.programs.filter((program) => targetDateSet.has(program.targetDate)));
    } catch {
      setPrograms([]);
    }
  };

  const completeProgramUpload = async (result: ProgramUploadResult) => {
    const targetDates = result.targetDates ?? [];
    setProgramUploadResult({
      createdCount: result.createdProgramCount,
      matched: result.matchedParticipantCount,
      unmatched: result.unmatchedParticipantCount,
    });
    setUploadedProgramDates(targetDates);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramUploadError(null);
    await refreshPrograms(targetDates);
  };

  useEffect(() => {
    if (stage !== "results") return;
    void refreshPrograms(uploadedProgramDates);
  }, [stage, uploadedProgramDates]);

  const uploadProgramFile = async (file: File) => {
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setProgramFileName(file.name);
      setProgramUploadResult(null);
      setUploadedProgramDates([]);
      setPrograms([]);
      setActivityFilter("전체");
      setProgramParticipantIds(null);
      setProgramParticipantsLoading(false);
      setProgramDuplicateWarning(null);
      setProgramUploadError("프로그램 등록 파일은 .xlsx 또는 .xls 파일만 업로드할 수 있습니다.");
      return;
    }

    setProgramFileName(file.name);
    setProgramUploading(true);
    setProgramUploadError(null);
    setProgramUploadResult(null);
    setUploadedProgramDates([]);
    setPrograms([]);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    setProgramDuplicateWarning(null);
    try {
      const result = await uploadPrograms(file);
      if (result.requiresDecision) {
        setProgramDuplicateWarning({
          pendingFileName: file.name,
          targetPeriod: result.targetPeriod,
          overlappingDates: result.overlappingDates,
          pendingUploadId: result.pendingUploadId,
        });
        return;
      }
      if (!result.processed) {
        setProgramUploadError("업로드 처리가 완료되지 않았습니다.");
      } else {
        await completeProgramUpload(result);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "프로그램 업로드에 실패했습니다.";
      setProgramUploadError(msg);
    } finally {
      setProgramUploading(false);
    }
  };

  const handleProgramFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await uploadProgramFile(file);
  };

  // 단일 row의 preview를 백엔드에서 받아 sections에 적용 (selectRow와 자동 로드 양쪽에서 공유)
  const handleProgramDuplicateConfirm = async () => {
    if (!programDuplicateWarning) return;
    const { pendingUploadId, pendingFileName } = programDuplicateWarning;
    setProgramDuplicateWarning(null);

    if (pendingUploadId === null) {
      setProgramUploadError("중복 처리 대기 정보를 찾을 수 없습니다. 파일을 다시 선택해 주세요.");
      return;
    }

    setProgramFileName(pendingFileName);
    setProgramUploading(true);
    setProgramUploadError(null);
    setProgramUploadResult(null);
    setUploadedProgramDates([]);
    setPrograms([]);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);

    try {
      const result = await programUploadDecision(pendingUploadId, "ACCEPT");
      if (!result.processed) {
        setProgramUploadError("프로그램 중복 업로드 처리가 완료되지 않았습니다.");
        return;
      }
      await completeProgramUpload(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "프로그램 중복 처리에 실패했습니다.";
      setProgramUploadError(msg);
    } finally {
      setProgramUploading(false);
    }
  };

  const loadPreviewForRow = (id: string, draftId: number) => {
    if (loadedDraftIds.current.has(id)) return;
    loadedDraftIds.current.add(id);
    void getDraftPreview(draftId)
      .then((preview) => {
        setRows((current) =>
          current.map((r) =>
            r.id === id
              ? {
                  ...r,
                  sections: {
                    health: {
                      summary: preview.healthSummary ?? "",
                      notable: preview.healthSpecial ?? "",
                    },
                    activity: {
                      summary: preview.mealSummary ?? "",
                      notable: preview.mealSpecial ?? "",
                    },
                  },
                }
              : r,
          ),
        );
      })
      .catch(() => {
        loadedDraftIds.current.delete(id);
      });
  };

  // 업로드 완료 후 초안 목록을 가져와 결과 화면으로 전환.
  // 색상(정상/특이사항) 판정은 각 row의 sections에 들어가는 healthSpecial/mealSpecial 값으로 결정되므로,
  // 결과 화면 진입 즉시 정확한 색이 보이도록 모든 row의 preview를 병렬로 미리 로드해 한 번에 sections를 채운다.
  const fetchDraftsAndSetRows = async (restore?: {
    activityFilter?: string;
    selectedId?: string;
    page?: number;
  }) => {
    try {
      setActivityFilter(restore?.activityFilter ?? "전체");
      setProgramParticipantIds(null);
      setProgramParticipantsLoading(false);
      setPage(restore?.page ?? 1);
      const { drafts } = await getDrafts();
      loadedDraftIds.current.clear();

      // 1) 빈 sections로 초기 row 생성 (raw JSON 노출 방지를 위해 mapDraftToRow가 빈 문자열로 둠)
      const initialRows = drafts.map(mapDraftToRow);

      // 2) 모든 draft의 preview를 병렬 fetch — 색상 판정/네비게이션이 정확하려면 모든 row가 채워져 있어야 함
      const previews = await Promise.all(
        drafts.map((draft) =>
          getDraftPreview(draft.draftId).catch(() => null),
        ),
      );

      // 3) sections 채워서 한 번에 row 상태 업데이트
      const populatedRows = initialRows.map((row, idx) => {
        const preview = previews[idx];
        if (!preview) return row;
        loadedDraftIds.current.add(row.id);
        return {
          ...row,
          sections: {
            health: {
              summary: preview.healthSummary ?? "",
              notable: preview.healthSpecial ?? "",
            },
            activity: {
              summary: preview.mealSummary ?? "",
              notable: preview.mealSpecial ?? "",
            },
          },
        };
      });
      setRows(populatedRows);

      // 4) 자동 선택 — 실제 특이사항이 있는 첫 row(없으면 첫 row)
      const firstReal = populatedRows.find((r) => derivedStatus(r) === "특이사항");
      const autoSelected = firstReal ?? populatedRows[0];
      const restoredSelected = restore?.selectedId
        ? populatedRows.find((row) => row.id === restore.selectedId)
        : null;
      setSelectedId(restoredSelected?.id ?? autoSelected?.id);
      workflowRestoringFromCache.current = false;
      setStage("results");
    } catch (err) {
      workflowRestoringFromCache.current = false;
      const msg = err instanceof Error ? err.message : "초안 목록을 불러오지 못했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  useEffect(() => {
    if (workflowCacheReady.current) return;
    workflowCacheReady.current = true;

    const cache = readWorkflowResultCache();
    if (!cache) return;
    const restoredUploadId = cache.careRecordUploadId ?? cache.careRecordPrecheckResult?.uploadId ?? null;

    setFileName(cache.fileName);
    setCareRecordFileName(cache.careRecordFileName ?? cache.fileName);
    setCareRecordPrecheckResult(cache.careRecordPrecheckResult ?? null);
    setCareRecordDuplicateConfirmed(cache.careRecordDuplicateConfirmed ?? false);
    setActiveCareRecordUploadId(restoredUploadId);
    setProgramFileName(cache.programFileName);
    setProgramUploadResult(cache.programUploadResult);
    setUploadedProgramDates(cache.uploadedProgramDates);
    setLastPhotoUpload(cache.lastPhotoUpload ?? null);
    setPhotoUploadHistory(cache.photoUploadHistory ?? []);
    setPhotoHistoryOpen((cache.photoUploadHistory ?? []).length > 0);
    setExpandedPhotoUploadIds(new Set());
    setActivityFilter(cache.activityFilter);
    setSelectedId(cache.selectedId);
    setPage(cache.page);
    setSortField(cache.sortField);
    setSortDirection(cache.sortDirection);
    setProgress(cache.progress ?? (cache.stage === "results" ? 100 : 0));
    void refreshPrograms(cache.uploadedProgramDates);

    if (cache.stage === "results") {
      workflowRestoringFromCache.current = true;
      void fetchDraftsAndSetRows({
        activityFilter: cache.activityFilter,
        selectedId: cache.selectedId,
        page: cache.page,
      });
      return;
    }

    if (cache.stage === "loading" && restoredUploadId != null) {
      setStage("loading");
      subscribeToSse(restoredUploadId);
      return;
    }

    setStage("idle");
    if (cache.careRecordPrecheckResult?.requiresDecision && !cache.careRecordDuplicateConfirmed) {
      setDuplicateWarning({
        pendingFileName: cache.careRecordFileName,
        targetPeriod: cache.careRecordPrecheckResult.targetPeriod ?? "",
        pendingUploadId: cache.careRecordPrecheckResult.pendingUploadId,
      });
    }
  }, []);

  useEffect(() => {
    if (!workflowCacheReady.current) return;

    if (workflowRestoringFromCache.current) return;

    if (stage === "completed") {
      clearWorkflowResultCache();
      return;
    }

    const hasWorkflowState =
      stage !== "idle" ||
      Boolean(careRecordPrecheckResult) ||
      Boolean(careRecordFileName) ||
      Boolean(programUploadResult) ||
      Boolean(programFileName);

    if (!hasWorkflowState) {
      clearWorkflowResultCache();
      return;
    }

    writeWorkflowResultCache({
      stage,
      careRecordFileName,
      careRecordPrecheckResult,
      careRecordDuplicateConfirmed,
      careRecordUploadId: activeCareRecordUploadId,
      fileName,
      progress,
      programFileName,
      programUploadResult,
      uploadedProgramDates,
      lastPhotoUpload,
      photoUploadHistory,
      activityFilter,
      selectedId,
      page,
      sortField,
      sortDirection,
    });
  }, [
    activityFilter,
    activeCareRecordUploadId,
    careRecordDuplicateConfirmed,
    careRecordFileName,
    careRecordPrecheckResult,
    fileName,
    lastPhotoUpload,
    page,
    photoUploadHistory,
    progress,
    programFileName,
    programUploadResult,
    selectedId,
    sortDirection,
    sortField,
    stage,
    uploadedProgramDates,
  ]);

  // SSE 구독: 백엔드(CareRecordUploadSseService)가 실제로 발행하는 이벤트 이름을 기준으로 진행 상태/완료를 처리한다.
  // 이전 구현은 "progress"/"complete"를 listen 했지만 백엔드는 그런 이름의 이벤트를 보내지 않아서
  // 정제 결과가 도착해도 프론트가 받지 못해 로딩이 멈추던 병목을 발생시켰다. 이를 다음 이벤트로 교정.
  // - UPLOAD_ACCEPTED          → 파일 수신 완료 (loadingStep "파일 검증" 통과)
  // - REFINE_REQUEST_PUBLISHED → 매칭/섹션 분류 끝, Kafka 정제 요청 발행 ("AI 정제" 단계 진입)
  // - REFINE_ITEM_PROCESSED    → 개별 정제 결과 도착 (processedCount/expectedCount로 비율 계산)
  // - REFINE_COMPLETED         → 모든 정제 완료 → drafts 다시 받아 결과 화면 전환
  // - UPLOAD_FAILED            → 업로드 실패 → 에러 표시
  const subscribeToSse = (uploadId: number) => {
    if (sseRef.current) sseRef.current.close();
    setActiveCareRecordUploadId(uploadId);
    const sse = new EventSource(getCareRecordsSseUrl(uploadId), { withCredentials: true });
    sseRef.current = sse;

    sse.addEventListener("UPLOAD_ACCEPTED", () => {
      setProgress((p) => Math.max(p, 22));
    });

    sse.addEventListener("REFINE_REQUEST_PUBLISHED", (event) => {
      try {
        const data = JSON.parse(event.data) as { expectedCount?: number };
        // expectedCount가 0이면 백엔드가 곧바로 REFINE_COMPLETED를 emit하므로 그걸 기다림
        if (typeof data.expectedCount === "number" && data.expectedCount > 0) {
          setProgress((p) => Math.max(p, 74));
        }
      } catch { /* non-JSON 이벤트 무시 */ }
    });

    sse.addEventListener("REFINE_ITEM_PROCESSED", (event) => {
      try {
        const data = JSON.parse(event.data) as { processedCount?: number; expectedCount?: number };
        const processed = data.processedCount ?? 0;
        const expected = data.expectedCount ?? 0;
        if (expected > 0) {
          // AI 정제 단계(74%~99%)에 정제 진행률을 비례 매핑. 마지막 1%는 REFINE_COMPLETED에서 100%로 처리.
          const ratio = Math.min(1, processed / expected);
          setProgress(Math.min(99, Math.round(74 + ratio * 25)));
        }
      } catch { /* non-JSON 이벤트 무시 */ }
    });

    sse.addEventListener("REFINE_COMPLETED", () => {
      sse.close();
      sseRef.current = null;
      setProgress(100);
      void fetchDraftsAndSetRows();
    });

    sse.addEventListener("UPLOAD_FAILED", (event) => {
      sse.close();
      sseRef.current = null;
      let detail = "업로드 처리 중 오류가 발생했습니다.";
      try {
        const data = JSON.parse(event.data) as { detail?: string };
        if (data.detail) detail = data.detail;
      } catch { /* ignore */ }
      setUploadError(detail);
      setStage("idle");
    });

    // SSE 연결 오류 시 폴링 대신 일정 시간 후 초안 목록 직접 조회
    sse.onerror = () => {
      sse.close();
      sseRef.current = null;
      window.setTimeout(() => { void fetchDraftsAndSetRows(); }, 3000);
    };
  };

  const startUpload = async (file: File) => {
    // 입소자/보호자 미등록 시 업로드를 진행하지 않고 경고 모달 표시
    try {
      const [resResult, guaResult] = await Promise.all([listResidents(), listGuardians()]);
      if (resResult.totalCount === 0 || guaResult.totalCount === 0) {
        setSetupRequiredOpen(true);
        return;
      }
    } catch {
      // API 호출 실패 시 체크를 건너뛰고 업로드 진행
    }

    if (sseRef.current) sseRef.current.close();

    setFileName(file.name);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    setLastPhotoUpload(null);

    setUploadError(null);
    try {
      const result = await uploadCareRecords(file);

      if (result.requiresDecision && result.pendingUploadId != null) {
        setDuplicateWarning({
          pendingFileName: file.name,
          targetPeriod: result.targetPeriod ?? "",
          pendingUploadId: result.pendingUploadId,
        });
        setStage("idle");
        return;
      }

      if (result.uploadId == null) {
        setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
        setStage("idle");
        return;
      }

      if (result.processed && result.matchedResidentCount === 0) {
        setUploadError(
          "제공기록지의 어르신 이름이 입소자 명단과 매칭되지 않아 발송 대상을 만들지 못했습니다. 입소자 명단과 제공기록지 이름을 확인해 주세요.",
        );
        setStage("idle");
        return;
      }

      subscribeToSse(result.uploadId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "업로드 중 오류가 발생했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  const prepareCareRecordFile = async (file: File) => {
    if (!/\.(xlsx|xls|pdf)$/i.test(file.name)) {
      setSelectedCareRecordFile(null);
      setCareRecordFileName(undefined);
      setCareRecordPrecheckResult(null);
      setCareRecordDuplicateConfirmed(false);
      setActiveCareRecordUploadId(null);
      setDuplicateWarning(null);
      setUploadError("장기요양급여 제공기록지는 .xlsx, .xls, .pdf 파일만 업로드할 수 있습니다.");
      return;
    }

    setSelectedCareRecordFile(file);
    setCareRecordFileName(file.name);
    setCareRecordPrechecking(true);
    setCareRecordPrecheckResult(null);
    setCareRecordDuplicateConfirmed(false);
    setActiveCareRecordUploadId(null);
    setDuplicateWarning(null);
    setUploadError(null);
    try {
      const [resResult, guaResult] = await Promise.all([listResidents(), listGuardians()]);
      if (resResult.totalCount === 0 || guaResult.totalCount === 0) {
        setSelectedCareRecordFile(null);
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setCareRecordDuplicateConfirmed(false);
        setActiveCareRecordUploadId(null);
        setSetupRequiredOpen(true);
        return;
      }

      const result = await uploadCareRecords(file);
      setCareRecordPrecheckResult(result);
      setActiveCareRecordUploadId(result.uploadId ?? null);
      persistWorkflowCache({
        stage: "idle",
        careRecordFileName: file.name,
        careRecordPrecheckResult: result,
        careRecordDuplicateConfirmed: false,
        careRecordUploadId: result.uploadId ?? null,
      });
      if (result.requiresDecision && result.pendingUploadId != null) {
        setCareRecordPrecheckResult(result);
        setCareRecordDuplicateConfirmed(false);
        setDuplicateWarning({
          pendingFileName: file.name,
          targetPeriod: result.targetPeriod ?? "",
          pendingUploadId: result.pendingUploadId,
        });
        return;
      }

      if (result.uploadId == null) {
        setSelectedCareRecordFile(null);
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setActiveCareRecordUploadId(null);
        setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
        return;
      }

      if (result.processed && result.matchedResidentCount === 0) {
        setSelectedCareRecordFile(null);
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setActiveCareRecordUploadId(null);
        setUploadError(
          "제공기록지의 어르신 이름이 입소자 명단과 매칭되지 않아 발송 대상을 만들지 못했습니다. 입소자 명단과 제공기록지 이름을 확인해 주세요.",
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "돌봄기록 확인에 실패했습니다.";
      setSelectedCareRecordFile(null);
      setCareRecordFileName(undefined);
      setCareRecordPrecheckResult(null);
      setCareRecordDuplicateConfirmed(false);
      setActiveCareRecordUploadId(null);
      setUploadError(msg);
    } finally {
      setCareRecordPrechecking(false);
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    if (careRecordPrechecking) return;
    void prepareCareRecordFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (careRecordPrechecking) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void prepareCareRecordFile(file);
    }
  };

  const handleProgramDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsProgramDragging(false);
    if (programUploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadProgramFile(file);
    }
  };

  const startDuplicateUpload = async (pendingUploadId: number, pendingFileName: string) => {
    try {
      const [resResult, guaResult] = await Promise.all([listResidents(), listGuardians()]);
      if (resResult.totalCount === 0 || guaResult.totalCount === 0) {
        setSetupRequiredOpen(true);
        return;
      }
    } catch {
      // API 호출 실패 시 기존 업로드 흐름처럼 업로드를 계속 진행한다.
    }

    if (sseRef.current) sseRef.current.close();

    setFileName(pendingFileName);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    setLastPhotoUpload(null);
    setUploadError(null);

    try {
      const result = await careRecordsDecision(pendingUploadId, "ACCEPT");
      if (result.uploadId == null) {
        setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
        setStage("idle");
        return;
      }
      if (result.processed && result.matchedResidentCount === 0) {
        setUploadError(
          "제공기록지의 이름이 입소자 명단과 매칭되지 않아 발송 대상을 만들지 못했습니다. 입소자 명단과 제공기록지 이름을 확인해 주세요.",
        );
        setStage("idle");
        return;
      }
      setActiveCareRecordUploadId(result.uploadId);
      persistWorkflowCache({
        stage: "loading",
        careRecordFileName: pendingFileName,
        careRecordPrecheckResult: result,
        careRecordDuplicateConfirmed: true,
        careRecordUploadId: result.uploadId,
        fileName: pendingFileName,
        progress: 8,
      });
      subscribeToSse(result.uploadId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "업로드 처리 중 오류가 발생했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  const handleStartPreparedUpload = () => {
    const preparedCareRecordFileName = careRecordFileName ?? selectedCareRecordFile?.name ?? fileName;
    if (!preparedCareRecordFileName) {
      setUploadError("장기요양급여 제공기록지를 먼저 선택해 주세요.");
      return;
    }
    if (careRecordPrechecking) {
      setUploadError("돌봄기록 중복 확인이 끝난 뒤 다시 시도해 주세요.");
      return;
    }
    if (!careRecordPrecheckResult) {
      setUploadError("장기요양급여 제공기록지를 다시 선택해 중복 확인을 완료해 주세요.");
      return;
    }
    if (!programUploadResult) {
      setProgramUploadError("프로그램 등록 파일을 먼저 업로드해 주세요.");
      return;
    }
    if (careRecordPrecheckResult.requiresDecision) {
      if (!careRecordDuplicateConfirmed) {
        setDuplicateWarning({
          pendingFileName: preparedCareRecordFileName,
          targetPeriod: careRecordPrecheckResult.targetPeriod ?? "",
          pendingUploadId: careRecordPrecheckResult.pendingUploadId,
        });
        return;
      }
      if (careRecordPrecheckResult.pendingUploadId == null) {
        setUploadError("중복 확인 대기 정보를 찾을 수 없습니다. 파일을 다시 선택해 주세요.");
        return;
      }
      void startDuplicateUpload(careRecordPrecheckResult.pendingUploadId, preparedCareRecordFileName);
      return;
    }
    if (careRecordPrecheckResult.uploadId == null) {
      setUploadError("업로드 처리 응답이 올바르지 않습니다. 파일을 다시 선택해 주세요.");
      return;
    }
    setFileName(preparedCareRecordFileName);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    setLastPhotoUpload(null);
    setUploadError(null);
    setActiveCareRecordUploadId(careRecordPrecheckResult.uploadId);
    persistWorkflowCache({
      stage: "loading",
      careRecordFileName: preparedCareRecordFileName,
      careRecordUploadId: careRecordPrecheckResult.uploadId,
      fileName: preparedCareRecordFileName,
      progress: 8,
    });
    subscribeToSse(careRecordPrecheckResult.uploadId);
  };

  const handleDuplicateCancel = () => {
    const pendingUploadId = duplicateWarning?.pendingUploadId;
    setDuplicateWarning(null);
    setCareRecordDuplicateConfirmed(false);
    setCareRecordPrecheckResult(null);
    setSelectedCareRecordFile(null);
    setCareRecordFileName(undefined);
    setActiveCareRecordUploadId(null);
    setUploadError(null);
    if (pendingUploadId != null) {
      void careRecordsDecision(pendingUploadId, "REJECT").catch(() => undefined);
    }
  };

  const handleDuplicateConfirm = () => {
    if (!duplicateWarning) return;
    const confirmedPendingUploadId = duplicateWarning.pendingUploadId;
    const confirmedTargetPeriod = duplicateWarning.targetPeriod;
    setDuplicateWarning(null);

    if (confirmedPendingUploadId == null) {
      return;
    }

    setCareRecordDuplicateConfirmed(true);
    setCareRecordPrecheckResult((current) =>
      current ?? {
        uploadId: null,
        pendingUploadId: confirmedPendingUploadId,
        targetPeriod: confirmedTargetPeriod,
        duplicateDetected: true,
        processed: false,
        requiresDecision: true,
        decisionStatus: "PENDING",
        pendingTtlSeconds: null,
        totalSheets: 0,
        matchedResidentCount: 0,
        unmatchedResidentCount: 0,
        createdRawRecordCount: 0,
        createdRefinedRecordCount: 0,
        publishedItemCount: 0,
      },
    );
    setUploadError(null);
    persistWorkflowCache({
      stage: "idle",
      careRecordDuplicateConfirmed: true,
      careRecordUploadId: confirmedPendingUploadId,
    });
  };

  const handleReupload = () => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setStage("idle");
    setProgress(0);
    setFileName(undefined);
    setSelectedCareRecordFile(null);
    setCareRecordFileName(undefined);
    setCareRecordPrecheckResult(null);
    setCareRecordDuplicateConfirmed(false);
    setCareRecordPrechecking(false);
    setActiveCareRecordUploadId(null);
    setProgramFileName(undefined);
    setProgramUploadResult(null);
    setProgramUploadError(null);
    setProgramUploading(false);
    setProgramDuplicateWarning(null);
    setUploadedProgramDates([]);
    setPrograms([]);
    setRows([]);
    setSelectedId(undefined);
    setLastPhotoUpload(null);
    setPage(1);
    setSentSummary(null);
    setConfirmMode(null);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
  };

  const selectedRow = rows.find((row) => row.id === selectedId);
  // derivedStatus 기반 카운트 — 정상/특이사항은 실제 특이사항 유무로 판정 (백엔드 fallback 문장 제외)
  const normalCount = rows.filter((row) => derivedStatus(row) === "정상").length;
  const notableCount = rows.filter((row) => derivedStatus(row) === "특이사항").length;
  const errorCount = rows.filter((row) => row.status === "오류").length;
  const selectedCount = rows.filter((row) => row.selected).length;
  const sendableCount = rows.filter((row) => row.status !== "오류").length;
  const selectedSendRows = rows.filter((row) => row.selected && row.status !== "오류");
  const selectedRecipientNames = selectedSendRows.map((row) => row.name);
  const sendPhotoSummaries: SendPhotoSummary[] = photoUploadHistory.map((upload) => ({
    id: upload.id,
    programName: upload.programName,
    targetCount: upload.targetCount,
    photoCount: (upload.files ?? []).length || upload.photoCount,
  }));
  const toggleRowChecked = (id: string) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        if (row.status === "오류") return row;
        return { ...row, selected: !row.selected };
      }),
    );
  };

  const clearSelection = () => {
    setRows((current) => current.map((row) => (row.selected ? { ...row, selected: false } : row)));
  };

  const activityOptions = useMemo<ProgramFilterOption[]>(() => {
    const nameCounts = programs.reduce((counts, program) => {
      const name = program.programName?.trim() || "이름 없는 프로그램";
      counts.set(name, (counts.get(name) ?? 0) + 1);
      return counts;
    }, new Map<string, number>());

    return [
      { value: "전체", label: "전체" },
      ...programs.map((program) => {
        const name = program.programName?.trim() || "이름 없는 프로그램";
        const hasDuplicateName = (nameCounts.get(name) ?? 0) > 1;
        const details = hasDuplicateName ? [program.targetDate, program.programGroup].filter(Boolean) : [];
        return {
          value: String(program.programId),
          label: details.length > 0 ? `${name} · ${details.join(" · ")}` : name,
        };
      }),
    ];
  }, [programs]);

  const selectedProgramId = useMemo(() => {
    if (activityFilter === "전체") return null;
    const programId = Number(activityFilter);
    if (!Number.isFinite(programId)) return null;
    return programs.some((program) => program.programId === programId) ? programId : null;
  }, [activityFilter, programs]);

  // 프로그램 필터 변경 시 해당 프로그램의 참가자 residentId 집합을 가져온다.
  // "전체"이면 null로 두어 모든 row가 보이게 한다.
  useEffect(() => {
    if (selectedProgramId === null) {
      setProgramParticipantIds(null);
      setProgramParticipantsLoading(false);
      return;
    }
    let cancelled = false;
    setProgramParticipantsLoading(true);
    setProgramParticipantIds(new Set());
    getProgramDetail(selectedProgramId)
      .then((detail) => {
        if (cancelled) return;
        const ids = new Set<number>();
        detail.participants.forEach((participant) => {
          if (participant.attended && participant.residentId != null) {
            ids.add(participant.residentId);
          }
        });
        setProgramParticipantIds(ids);
      })
      .catch(() => {
        if (cancelled) return;
        setProgramParticipantIds(new Set());
        setPhotoError("프로그램 참가자 정보를 불러오지 못했습니다. 다시 선택해 주세요.");
      })
      .finally(() => {
        if (!cancelled) setProgramParticipantsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProgramId]);

  const filteredRows = useMemo(() => {
    if (stage !== "results") return [];

    const matched = rows.filter((row) => {
      if (programParticipantIds === null) return true;
      return programParticipantIds.has(row.residentId);
    });

    const statusOrder: Record<ReviewStatus, number> = { 특이사항: 0, 정상: 1, 오류: 2 };
    const getSortValue = (row: UploadRow) => {
      if (sortField === "name") return `${row.name} ${row.room}`;
      if (sortField === "status") return statusOrder[derivedStatus(row)];
      return row.updatedAt;
    };

    return matched.sort((a, b) => {
      const aValue = getSortValue(a);
      const bValue = getSortValue(b);
      const compared =
        typeof aValue === "number" && typeof bValue === "number"
          ? aValue - bValue
          : String(aValue).localeCompare(String(bValue), "ko");
      return sortDirection === "asc" ? compared : compared * -1;
    });
  }, [rows, programParticipantIds, sortDirection, sortField, stage]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filteredSendableRows = filteredRows.filter((row) => row.status !== "오류");
  const filteredSendableCount = filteredSendableRows.length;
  const filteredSelectedCount = filteredSendableRows.filter((row) => row.selected).length;

  const toggleAllChecked = () => {
    const targetIds = new Set(filteredSendableRows.map((row) => row.id));
    const allSelected =
      filteredSendableCount > 0 && filteredSelectedCount === filteredSendableCount;

    setRows((current) =>
      current.map((row) => {
        if (!targetIds.has(row.id)) return row;
        return { ...row, selected: !allSelected };
      }),
    );
  };

  const updateRowSection = (
    residentId: string,
    key: SectionKey,
    field: "summary" | "notable",
    value: string,
  ) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== residentId) return row;
        const section = row.sections[key];
        return {
          ...row,
          sections: {
            ...row.sections,
            [key]: { ...section, [field]: value },
          },
        };
      }),
    );

    // notable 편집 시 백엔드 PATCH 디바운스 (800ms)
    // 백엔드의 mergeObjectPatch는 JSON 패치를 기대하므로 sections.{...}.specialNote 형태로 감싼다.
    // health(건강·간호)는 백엔드가 healthNursing + cognitiveCommunication 두 sub-section의 specialNote를 합쳐 반환하므로,
    // 사용자가 편집한 단일 텍스트가 그대로 다음 미리보기에 반영되도록 한쪽에 저장하고 다른 쪽은 빈 문자열로 클리어한다.
    if (field === "notable") {
      const row = rows.find((r) => r.id === residentId);
      if (row?.draftId) {
        const payload = buildNotablePatch(key, value);
        window.clearTimeout(draftSaveTimers.current[residentId]);
        pendingDraftSaves.current[residentId] = { draftId: row.draftId, payload };
        draftSaveTimers.current[residentId] = window.setTimeout(() => {
          const pending = pendingDraftSaves.current[residentId];
          if (!pending) return;
          delete pendingDraftSaves.current[residentId];
          delete draftSaveTimers.current[residentId];
          void updateDraftText(pending.draftId, pending.payload);
        }, 800);
      }
    }
  };

  const selectRow = (id: string) => {
    setSelectedId(id);
    // preview API: 백엔드의 buildTemplateVariables 결과를 그대로 받음
    // health.summary ← healthSummary (건강·간호 요약)
    // health.notable ← healthSpecial (건강·간호 특이사항)
    // activity.summary ← mealSummary (식사·신체활동 요약)
    // activity.notable ← mealSpecial (식사·신체활동 특이사항)
    const row = rows.find((r) => r.id === id);
    if (row?.draftId) {
      loadPreviewForRow(id, row.draftId);
    }
  };

  // 알림톡 내용 편집 패널의 이전/다음 navigation은 실제 특이사항이 있는 row만 대상으로 한다.
  // (백엔드 fallback "오늘 특이하게 전달드릴 내용은 없었습니다."만 들어있는 row는 navigation에서 제외)
  const notableIds = useMemo(
    () => rows.filter((row) => derivedStatus(row) === "특이사항").map((row) => row.id),
    [rows],
  );
  const totalNotable = notableIds.length;
  const currentNotableIdx = selectedId ? notableIds.indexOf(selectedId) : -1;
  const notablePosition = currentNotableIdx >= 0 ? currentNotableIdx + 1 : 0;

  const goToPrevNotable = () => {
    if (totalNotable === 0) return;
    const base = currentNotableIdx >= 0 ? currentNotableIdx : 0;
    const prev = base > 0 ? base - 1 : totalNotable - 1;
    setSelectedId(notableIds[prev]);
  };

  const goToNextNotable = () => {
    if (totalNotable === 0) return;
    const base = currentNotableIdx >= 0 ? currentNotableIdx : -1;
    const next = base < totalNotable - 1 ? base + 1 : 0;
    setSelectedId(notableIds[next]);
  };

  const updateSort = (field: SortField) => {
    const nextDirection =
      sortField === field
        ? sortDirection === "asc"
          ? "desc"
          : "asc"
        : field === "updatedAt"
          ? "desc"
          : "asc";
    setSortField(field);
    setSortDirection(nextDirection);
    setPage(1);
  };

  // ─── Send flow (발송 단계) ───────────────────────────────────────────────────
  // 선택한 row만 발송 대상으로 삼는다. 오류 row는 선택할 수 없으므로 제외된다.

  const handleOpenSendSelected = (mode: SendMode) => {
    if (selectedCount === 0 || sendingNotifs) return;
    setConfirmScheduleError(null);
    setConfirmMode(mode);
  };

  const handleSend = async (mode: SendMode) => {
    if (sendInFlightRef.current) return;
    const targetRows = rows.filter((r) => r.selected && r.status !== "오류");
    const draftIds = targetRows.map((r) => r.draftId).filter((id): id is number => Number.isFinite(id) && id > 0);

    if (draftIds.length === 0) {
      setUploadError("발송할 입소자를 선택해 주세요.");
      setConfirmMode(null);
      return;
    }

    const isScheduledSend = mode === "scheduled";
    const effectiveScheduleSettings = normalizeScheduledSendSettings({
      ...scheduleSettings,
      enabled: isScheduledSend,
    });

    if (isScheduledSend && isScheduledSendInPast(effectiveScheduleSettings)) {
      setConfirmScheduleError("현재 시간보다 이전 시간은 예약할 수 없습니다. 현재 이후의 날짜와 시간을 선택해 주세요.");
      return;
    }

    setUploadError(null);
    setConfirmScheduleError(null);
    sendInFlightRef.current = true;
    setSendingNotifs(true);
    let notifRequestStarted = false;
    try {
      const draftIdsToApprove = targetRows
        .filter((row) => row.approvalStatus !== "APPROVED" && row.approvalStatus !== "PUBLISHED")
        .map((row) => row.draftId);

      if (draftIdsToApprove.length > 0) {
        let approveResult = await approveDrafts(draftIdsToApprove);

        if (approveResult.requiresDecision && approveResult.pendingApprovalId != null) {
          approveResult = await approveDecision(approveResult.pendingApprovalId, "ACCEPT");
        }

        if (!approveResult.processed) {
          setUploadError("선택한 입소자 기록을 발송 가능한 상태로 처리하지 못했습니다. 다시 시도해 주세요.");
          setConfirmMode(null);
          return;
        }

        const approvedIds = new Set(approveResult.approvedDraftIds);
        setRows((current) =>
          current.map((row) =>
            approvedIds.has(row.draftId)
              ? {
                  ...row,
                  approvalStatus: "APPROVED",
                }
              : row,
          ),
        );
      }

      notifRequestStarted = true;
      const notifResult = await sendNotifs(draftIds, {
        deliveryMode: isScheduledSend ? "SCHEDULED" : "IMMEDIATE",
        sendTime: isScheduledSend ? effectiveScheduleSettings.sendTime : undefined,
        scheduledAt: isScheduledSend ? getScheduledSendOffsetDateTime(effectiveScheduleSettings) : undefined,
      });
      setConfirmMode(null);
      if (isScheduledSend) {
        setScheduleSettings(effectiveScheduleSettings);
        saveScheduledSendSettings(effectiveScheduleSettings);
      }
      const successfulRecordIds = new Set(
        notifResult.perRecord
          .filter((record) => (isScheduledSend ? record.scheduled : record.dispatched) > 0)
          .map((record) => record.refinedRecordId),
      );
      const processedCount = isScheduledSend ? notifResult.scheduled : notifResult.dispatched;

      // 백엔드는 dispatched/skipped/failed 3개 카운트를 모두 반환한다.
      // - dispatched: 실제 보호자에게 전송된 건수
      // - skipped: 보호자 수신 동의(ConsentStatus.CONSENTED)가 없어 건너뛴 record 수
      // - failed: SOLAPI 호출 후 실패 처리된 건수
      // dispatched=0이면 사용자가 "왜 발송 안 됐지" 정확히 알 수 있도록 원인을 분기 안내.
      if (processedCount === 0) {
        if (notifResult.skipped > 0 && notifResult.failed === 0) {
          setUploadError(
            `${draftIds.length}명을 발송 시도했지만 모두 보호자 수신 동의가 없어 발송되지 않았습니다. ` +
              `[입소자 관리]에서 각 입소자의 보호자 수신 상태를 "수신 승인"으로 변경한 뒤 다시 시도해 주세요.`,
          );
        } else if (notifResult.failed > 0 && notifResult.skipped === 0) {
          setUploadError(
            `발송 ${notifResult.failed}건 모두 실패했습니다. 보호자 연락처 형식 또는 알림톡 발송 설정을 확인해 주세요.`,
          );
        } else if (notifResult.skipped > 0 && notifResult.failed > 0) {
          setUploadError(
            `발송 0건. 미동의 ${notifResult.skipped}건, 실패 ${notifResult.failed}건. 보호자 수신 동의 및 발송 설정을 확인해 주세요.`,
          );
        } else {
          setUploadError("발송 대상이 없습니다. 입소자/보호자 등록 상태를 확인해 주세요.");
        }
        setSentSummary(null);
        return;
      } else if (notifResult.failed > 0 || notifResult.skipped > 0) {
        // 부분 성공 시 어떤 건이 빠졌는지 요약 안내
        const parts: string[] = [];
        if (notifResult.skipped > 0) parts.push(`미동의로 건너뜀 ${notifResult.skipped}건`);
        if (notifResult.failed > 0) parts.push(`실패 ${notifResult.failed}건`);
        setUploadError(
          `${isScheduledSend ? "예약" : "발송"} ${processedCount}건 성공 / ${parts.join(", ")}. 자세한 내역은 [발송 내역]에서 확인해 주세요.`,
        );
      }

      const scheduledAt = isScheduledSend
        ? notifResult.scheduledAt ?? getScheduledSendOffsetDateTime(effectiveScheduleSettings)
        : null;
      const scheduledAtLabel = isScheduledSend
        ? formatScheduledAtLabel(scheduledAt) ?? formatScheduledSendLabel(effectiveScheduleSettings)
        : null;

      if (isScheduledSend && scheduledAt && scheduledAtLabel) {
        saveScheduledReservationSummary({
          recipientCount: processedCount,
          scheduledAt,
          scheduledAtLabel,
        });
      }

      setSentSummary({
        totalSent: processedCount,
        skipped: notifResult.skipped,
        failed: notifResult.failed,
        scheduled: isScheduledSend,
        scheduledAtLabel,
      });
      setRows((current) =>
        current.map((row) =>
          successfulRecordIds.has(row.draftId)
            ? {
                ...row,
                approvalStatus: "PUBLISHED",
              }
            : row,
        ),
      );
      setStage("completed");
    } catch (err) {
      if (
        isScheduledSend &&
        notifRequestStarted &&
        err instanceof ApiError &&
        err.status === 409 &&
        /데이터 상태가 변경/.test(err.message)
      ) {
        setConfirmMode(null);
        setUploadError(null);
        setScheduleSettings(effectiveScheduleSettings);
        saveScheduledSendSettings(effectiveScheduleSettings);
        saveScheduledReservationSummary({
          recipientCount: draftIds.length,
          scheduledAt: getScheduledSendOffsetDateTime(effectiveScheduleSettings),
          scheduledAtLabel: formatScheduledSendLabel(effectiveScheduleSettings),
        });
        setSentSummary({
          totalSent: draftIds.length,
          skipped: 0,
          failed: 0,
          scheduled: true,
          scheduledAtLabel: formatScheduledSendLabel(effectiveScheduleSettings),
        });
        setRows((current) =>
          current.map((row) =>
            draftIds.includes(row.draftId)
              ? {
                  ...row,
                  approvalStatus: "PUBLISHED",
                }
              : row,
          ),
        );
        setStage("completed");
        return;
      }
      const msg = err instanceof Error ? err.message : "알림톡 발송 중 오류가 발생했습니다.";
      setUploadError(msg);
      setConfirmMode(null);
    } finally {
      sendInFlightRef.current = false;
      setSendingNotifs(false);
    }
  };

  const togglePhotoUpload = (uploadId: string) => {
    setExpandedPhotoUploadIds((current) => {
      const next = new Set(current);
      if (next.has(uploadId)) {
        next.delete(uploadId);
      } else {
        next.add(uploadId);
      }
      return next;
    });
  };

  const deletePhotoFile = async (uploadId: string, fileId: string) => {
    const upload = photoUploadHistory.find((item) => item.id === uploadId);
    const file = (upload?.files ?? []).find((item) => item.id === fileId);
    if (!upload || !file) return;

    const deletingKey = `${uploadId}:${fileId}`;
    setPhotoDeletingIds((current) => new Set(current).add(deletingKey));
    setPhotoError(null);

    try {
      if (typeof file.photoId === "number") {
        await deleteProgramPhoto(upload.programId, file.photoId);
      }

      setPhotoUploadHistory((current) => {
        const next = current
          .map((item) => {
            if (item.id !== uploadId) return item;
            const files = (item.files ?? []).filter((photoFile) => photoFile.id !== fileId);
            if (files.length === 0) return null;
            return {
              ...item,
              files,
              photoCount: files.length,
            } satisfies WorkflowPhotoUploadSnapshot;
          })
          .filter((item): item is WorkflowPhotoUploadSnapshot => Boolean(item));

        setLastPhotoUpload((lastUpload) => {
          if (!lastUpload) return null;
          return next.find((item) => item.id === lastUpload.id) ?? next.at(-1) ?? null;
        });
        setExpandedPhotoUploadIds((currentOpen) => {
          const nextOpen = new Set(currentOpen);
          if (!next.some((item) => item.id === uploadId)) {
            nextOpen.delete(uploadId);
          }
          return nextOpen;
        });
        if (next.length === 0) {
          setPhotoHistoryOpen(false);
        }
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "첨부 사진 삭제에 실패했습니다.";
      setPhotoError(msg);
    } finally {
      setPhotoDeletingIds((current) => {
        const next = new Set(current);
        next.delete(deletingKey);
        return next;
      });
    }
  };

  const deletePhotoUpload = async (uploadId: string) => {
    const upload = photoUploadHistory.find((item) => item.id === uploadId);
    const files = upload?.files ?? [];
    if (!upload || files.length === 0) return;

    const deletingKeys = files.map((file) => `${uploadId}:${file.id}`);
    setPhotoDeletingIds((current) => {
      const next = new Set(current);
      deletingKeys.forEach((key) => next.add(key));
      return next;
    });
    setPhotoError(null);

    try {
      await Promise.all(
        files.flatMap((file) =>
          typeof file.photoId === "number" ? [deleteProgramPhoto(upload.programId, file.photoId)] : [],
        ),
      );

      setPhotoUploadHistory((current) => {
        const next = current.filter((item) => item.id !== uploadId);
        setLastPhotoUpload((lastUpload) => {
          if (!lastUpload) return null;
          return next.find((item) => item.id === lastUpload.id) ?? next.at(-1) ?? null;
        });
        setExpandedPhotoUploadIds((currentOpen) => {
          const nextOpen = new Set(currentOpen);
          nextOpen.delete(uploadId);
          return nextOpen;
        });
        if (next.length === 0) {
          setPhotoHistoryOpen(false);
        }
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "첨부 사진 전체 삭제에 실패했습니다.";
      setPhotoError(msg);
    } finally {
      setPhotoDeletingIds((current) => {
        const next = new Set(current);
        deletingKeys.forEach((key) => next.delete(key));
        return next;
      });
    }
  };

  const handleBulkPhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    if (selectedProgramId === null) {
      setPhotoError("먼저 상단 필터에서 프로그램을 선택해 주세요.");
      event.target.value = "";
      return;
    }
    if (programParticipantsLoading) {
      setPhotoError("프로그램 참가자 정보를 확인하는 중입니다. 잠시 후 다시 시도해 주세요.");
      event.target.value = "";
      return;
    }
    const targetCount = filteredRows.filter((row) => row.status !== "오류").length;
    if (targetCount === 0) {
      event.target.value = "";
      return;
    }
    const fileArray = Array.from(files);
    setPhotoUploading(true);
    setPhotoError(null);
    try {
      const selectedProgram = programs.find((program) => program.programId === selectedProgramId);
      const programLabel =
        activityOptions.find((option) => option.value === String(selectedProgramId))?.label ??
        selectedProgram?.programName?.trim() ??
        "선택한 프로그램";
      const uploadedAt = new Date().toISOString();
      const uploadId = `photo-upload-${selectedProgramId}-${Date.now()}`;
      const uploadedFiles: WorkflowPhotoUploadSnapshot["files"] = [];
      const failedFiles: string[] = [];

      for (const [index, file] of fileArray.entries()) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 45000);
        try {
          const result = await uploadProgramPhotos(selectedProgramId, [file], { signal: controller.signal });
          const uploadedPhoto = result.photos[0];
          uploadedFiles.push({
            id:
              typeof uploadedPhoto?.photoId === "number"
                ? `photo-${uploadedPhoto.photoId}`
                : `photo-${selectedProgramId}-${Date.now()}-${index}`,
            fileName: file.name,
            photoId: uploadedPhoto?.photoId,
            photoUrl: uploadedPhoto?.photoUrl,
            uploadedAt: uploadedPhoto?.uploadedAt ?? uploadedAt,
          });
        } catch {
          failedFiles.push(file.name);
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      if (uploadedFiles.length > 0) {
        const uploadSnapshot: WorkflowPhotoUploadSnapshot = {
          id: uploadId,
          programId: selectedProgramId,
          programName: programLabel,
          photoCount: uploadedFiles.length,
          targetCount,
          uploadedAt,
          files: uploadedFiles,
        };
        setLastPhotoUpload(uploadSnapshot);
        setPhotoUploadHistory((current) => [...current, uploadSnapshot]);
        setPhotoHistoryOpen(true);
        setExpandedPhotoUploadIds((current) => new Set(current).add(uploadSnapshot.id));
      }

      if (failedFiles.length > 0) {
        const previewNames = failedFiles.slice(0, 2).join(", ");
        const suffix = failedFiles.length > 2 ? ` 외 ${failedFiles.length - 2}개` : "";
        setPhotoError(`사진 ${failedFiles.length}장을 첨부하지 못했습니다. ${previewNames}${suffix}`);
      }

      if (uploadedFiles.length === 0 && failedFiles.length > 0) {
        throw new Error("사진 업로드에 실패했습니다.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "사진 업로드에 실패했습니다.";
      setPhotoError(msg);
    } finally {
      setPhotoUploading(false);
      event.target.value = "";
    }
  };

  const bulkPhotoTargetCount = filteredRows.filter((row) => row.status !== "오류").length;
  const photoUploadEnabled = selectedProgramId !== null && !photoUploading && !programParticipantsLoading;
  const careRecordUploadReady = Boolean(
    careRecordFileName &&
      careRecordPrecheckResult &&
      !careRecordPrechecking &&
      (!careRecordPrecheckResult.requiresDecision || careRecordDuplicateConfirmed),
  );
  const uploadReady = Boolean(careRecordUploadReady && programUploadResult && !programUploading);

  const subtitle =
    stage === "idle"
      ? ""
      : stage === "loading"
        ? "AI가 업로드된 문서를 분석하고 있습니다. 완료되면 입소자별 결과가 표시됩니다."
        : stage === "completed"
          ? sentSummary?.scheduled
            ? "예약 발송이 등록되었습니다."
            : "보호자에게 알림톡이 발송되었습니다."
          : "섹션별 요약과 특이사항을 검토한 뒤 보호자에게 발송하세요.";

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)]">
        <AdminSidebar />
        <main className="flex flex-1 min-w-0 flex-col">
          <div className="mx-auto flex w-full max-w-[1840px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-7 lg:py-7">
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
                    <span className="truncate max-w-[260px] text-[#172033]" style={{ fontWeight: 720 }}>
                      {fileName ?? "장기요양급여 제공기록지"}
                    </span>
                    <span className="text-[#C8CFD8]">·</span>
                    <span>총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{rows.length}명</span></span>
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
                    onClick={handleReupload}
                    className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
                    style={{ fontWeight: 740 }}
                  >
                    <UploadCloud className="h-4 w-4" />
                    다시 업로드
                  </button>
                </div>
              ) : null}
            </header>

            <div className="mt-4 flex flex-1 flex-col gap-3">
            {uploadError ? (
              <div className="flex items-start gap-2.5 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="flex-1 leading-relaxed">{uploadError}</span>
                <button
                  type="button"
                  aria-label="닫기"
                  onClick={() => setUploadError(null)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center text-[#B91C1C] hover:opacity-70"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {stage === "idle" ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-[1080px] min-[1800px]:max-w-[1280px]">
                  <UploadHero
                    isDragging={isDragging}
                    isProgramDragging={isProgramDragging}
                    careRecordChecking={careRecordPrechecking}
                    careRecordVerified={careRecordUploadReady}
                    inputRef={inputRef}
                    programInputRef={programUploadInputRef}
                    selectedCareRecordFileName={careRecordFileName}
                    programFileName={programFileName}
                    programUploading={programUploading}
                    programUploadError={programUploadError}
                    programUploadDone={Boolean(programUploadResult)}
                    canContinue={uploadReady}
                    onDrop={handleDrop}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!careRecordPrechecking) {
                        setIsDragging(true);
                      }
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onProgramDrop={handleProgramDrop}
                    onProgramDragOver={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (!programUploading) {
                        setIsProgramDragging(true);
                      }
                    }}
                    onProgramDragLeave={() => setIsProgramDragging(false)}
                    onUploadClick={() => {
                      if (!careRecordPrechecking) {
                        inputRef.current?.click();
                      }
                    }}
                    onInputChange={handleInputChange}
                    onProgramUploadClick={() => {
                      if (!programUploading) {
                        programUploadInputRef.current?.click();
                      }
                    }}
                    onProgramInputChange={handleProgramFileChange}
                    onContinue={handleStartPreparedUpload}
                  />
                </div>
              </div>
            ) : null}

            {stage === "loading" ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-[760px]">
                  <LoadingStage fileName={fileName} progress={progress} />
                </div>
              </div>
            ) : null}

            {stage === "results" ? (
              <div className="flex flex-col gap-2 pb-28">
                <div className="grid min-w-[860px] grid-cols-[minmax(280px,0.95fr)_minmax(320px,1.2fr)_minmax(260px,0.85fr)] items-start gap-3 bg-white">
                  <ResultPanel
                    filteredCount={filteredRows.length}
                    pagedRows={pagedRows}
                    selectedId={selectedId}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    page={currentPage}
                    pageCount={pageCount}
                    bulkPhotoTargetCount={bulkPhotoTargetCount}
                    bulkPhotoInputRef={bulkPhotoInputRef}
                    photoUploadHistory={photoUploadHistory}
                    photoHistoryOpen={photoHistoryOpen}
                    expandedPhotoUploadIds={expandedPhotoUploadIds}
                    photoDeletingIds={photoDeletingIds}
                    photoUploading={photoUploading}
                    activityFilter={activityFilter}
                    activityOptions={activityOptions}
                    selectedCount={filteredSelectedCount}
                    sendableCount={filteredSendableCount}
                    programParticipantsLoading={programParticipantsLoading}
                    onActivityChange={(value) => {
                      setActivityFilter(value);
                      setPage(1);
                      setPhotoError(null);
                    }}
                    onSelectRow={selectRow}
                    onToggleRowChecked={toggleRowChecked}
                    onToggleAllChecked={toggleAllChecked}
                    onSort={updateSort}
                    onPageChange={setPage}
                    onBulkPhotoClick={() => {
                      if (selectedProgramId === null) {
                        setPhotoError("먼저 상단 필터에서 프로그램을 선택해 주세요.");
                        return;
                      }
                      if (programParticipantsLoading) {
                        setPhotoError("프로그램 참가자 정보를 확인하는 중입니다. 잠시 후 다시 시도해 주세요.");
                        return;
                      }
                      setPhotoError(null);
                      bulkPhotoInputRef.current?.click();
                    }}
                    onBulkPhotoChange={handleBulkPhotoChange}
                    onTogglePhotoHistory={() => setPhotoHistoryOpen((current) => !current)}
                    onTogglePhotoUpload={togglePhotoUpload}
                    onDeletePhotoUpload={(uploadId) => {
                      void deletePhotoUpload(uploadId);
                    }}
                    onDeletePhotoFile={(uploadId, fileId) => {
                      void deletePhotoFile(uploadId, fileId);
                    }}
                    photoUploadEnabled={photoUploadEnabled}
                    photoError={photoError}
                    onDismissPhotoError={() => setPhotoError(null)}
                  />

                  <SectionEditorPanel
                    selectedResident={selectedRow}
                    notablePosition={notablePosition}
                    totalNotable={totalNotable}
                    onPrevNotable={goToPrevNotable}
                    onNextNotable={goToNextNotable}
                    onResidentSectionChange={updateRowSection}
                  />

                  <KakaoPreviewPanel resident={selectedRow} />
                </div>

                <ActionBar
                  activeMode={confirmMode}
                  selectedCount={selectedCount}
                  sendableCount={sendableCount}
                  onImmediateSend={() => handleOpenSendSelected("immediate")}
                  onScheduledSend={() => handleOpenSendSelected("scheduled")}
                  onClearSelection={clearSelection}
                />
              </div>
            ) : null}

            {stage === "completed" && sentSummary ? (
              <div className="flex flex-1 items-center justify-center min-h-[480px] py-8">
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

                  {/* 백엔드 NotifSendResponse의 dispatched/skipped/failed 카운트를 모두 표시 */}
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

                  {/* 보호자 수신 동의가 없어 미발송이 발생한 경우, 입소자 관리 화면으로 이동하는 단축 링크 안내 */}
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
                    onClick={handleReupload}
                    className="mt-6 inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[13.5px] text-white transition hover:bg-[#172033]"
                    style={{ fontWeight: 760 }}
                  >
                    <UploadCloud className="h-4 w-4" />
                    새 문서 업로드
                  </button>
                </div>
              </div>
            ) : null}
            </div>
          </div>

          <SendConfirmModal
            open={confirmMode !== null}
            mode={confirmMode ?? "immediate"}
            targetCount={selectedCount}
            selectedNames={selectedRecipientNames}
            photoSummaries={sendPhotoSummaries}
            scheduleSettings={scheduleSettings}
            scheduleError={confirmScheduleError}
            confirming={sendingNotifs}
            onScheduleChange={updateScheduleSettings}
            onCancel={() => {
              if (!sendingNotifs) setConfirmMode(null);
            }}
            onConfirm={() => {
              if (confirmMode) void handleSend(confirmMode);
            }}
          />

          <DuplicateUploadWarningModal
            open={duplicateWarning !== null}
            targetPeriod={duplicateWarning?.targetPeriod ?? ""}
            pendingFileName={duplicateWarning?.pendingFileName}
            confirmLabel="덮어쓰기 확인"
            onCancel={handleDuplicateCancel}
            onConfirm={() => { void handleDuplicateConfirm(); }}
          />

          {/* 프로그램 중복 등록 경고 모달 */}
          <ProgramDuplicateWarningModal
            open={programDuplicateWarning !== null}
            targetPeriod={programDuplicateWarning?.targetPeriod ?? ""}
            pendingFileName={programDuplicateWarning?.pendingFileName}
            overlappingDates={programDuplicateWarning?.overlappingDates ?? []}
            onCancel={() => {
              setProgramDuplicateWarning(null);
              setProgramFileName(undefined);
            }}
            onConfirm={() => { void handleProgramDuplicateConfirm(); }}
          />

          {/* 입소자/보호자 미등록 경고 모달 */}
          {setupRequiredOpen ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
              onClick={() => setSetupRequiredOpen(false)}
              role="dialog"
              aria-modal="true"
            >
              <div
                onClick={(e) => e.stopPropagation()}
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
                    onClick={() => setSetupRequiredOpen(false)}
                    aria-label="닫기"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </header>
                <div className="px-5 py-5 space-y-3 text-[13.5px] leading-relaxed text-[#4B5563]">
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
                    onClick={() => setSetupRequiredOpen(false)}
                    className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8]"
                    style={{ fontWeight: 700 }}
                  >
                    닫기
                  </button>
                  <button
                    type="button"
                    onClick={() => { window.location.href = "/admin/dashboard"; }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151]"
                    style={{ fontWeight: 760 }}
                  >
                    <UploadCloud className="h-4 w-4" />
                    대시보드로 이동
                  </button>
                </footer>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
