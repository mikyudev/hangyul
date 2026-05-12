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
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleSlash,
  FileSpreadsheet,
  ListChecks,
  Loader2,
  MessageCircle,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { EvergreenLogoMark } from "../components/logo-text";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  getScheduledSendSettings,
  saveScheduledSendSettings,
  type ScheduledSendSettings,
} from "../lib/notification-settings";
import { isGuardianSetupComplete, isResidentSetupComplete } from "../lib/setup-state";
import { sendNotifs } from "../lib/notif-api";
import {
  approveDrafts,
  approveDecision,
  careRecordsDecision,
  getCareRecordsSseUrl,
  getDraftPreview,
  getDrafts,
  getProgramDetail,
  listPrograms,
  updateDraftText,
  uploadCareRecords,
  uploadProgramPhotos,
  uploadPrograms,
  type ApproveDuplicateTarget,
  type DraftSummary,
  type ProgramListItem,
} from "../lib/records-api";
import kakaoSquare from "../../assets/kakao/kakao-square.svg";

type ReviewStatus = "정상" | "특이사항" | "오류";
type SortField = "name" | "status" | "updatedAt";
type SortDirection = "asc" | "desc";
type WorkflowStage = "idle" | "loading" | "results" | "completed";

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
  status: ReviewStatus;
  updatedAt: string;
  selected: boolean;
  /** 승인 완료 여부 — true가 되면 "발송" 단계에서 대상 후보에 포함된다. */
  approved: boolean;
};

const pageSize = 8;

const sectionLabels: Record<SectionKey, string> = {
  health: "건강·간호",
  activity: "식사·신체활동",
};

const initialSectionSummaries: Record<SectionKey, string> = {
  health: "혈압·체온 안정, 활력 양호",
  activity: "식사 양호, 산책·체조 등 일상 활동 무리 없이 참여",
};

const sectionNotableMessages: Record<SectionKey, readonly string[]> = {
  health: [
    "오전에 가벼운 어지러움을 호소하셨으나 충분한 휴식 후 회복되셨고 오후 활동에는 무리 없이 참여하셨습니다.",
    "복약 시간 조정이 필요할 수 있어 다음 회진에서 담당 간호사가 다시 확인드릴 예정입니다.",
    "혈압 수치가 평소보다 약간 높게 측정되어 다음 측정 일정을 잡았습니다. 전반적인 컨디션은 안정적이십니다.",
    "체온이 평소보다 약간 높아 모니터링 중이며, 식사와 수면은 평소처럼 유지되고 계십니다.",
    "보호자님께 공유드릴 상담 사항이 있어 직원이 일정 조율 후 별도로 연락드리겠습니다.",
  ],
  activity: [
    "최근 점심 식사량이 평소보다 적으셨으나, 저녁 식사는 안정적으로 드셨고 직원이 컨디션을 가까이에서 살피고 있습니다.",
    "오후 산책 중 잠시 무릎 통증을 호소하셔서 짧게 휴식을 가졌으며, 현재는 편안하게 지내고 계십니다.",
    "수면 시간이 평소보다 짧으셔서 낮 시간 졸음을 살피고 있고, 식사 참여에는 큰 영향이 없으셨습니다.",
    "수분 섭취량이 평소보다 적어 보여 자주 권해드리고 있으며, 다른 컨디션은 안정적이십니다.",
  ],
};

const residentSeed = [
  ["김영숙", "3층", "301호", "정상", "2026.04.28 10:31"],
  ["김옥자", "2층", "207호", "특이사항", "2026.04.28 10:18"],
  ["박영수", "3층", "318호", "오류", "2026.04.28 10:02"],
  ["최말순", "4층", "405호", "특이사항", "2026.04.28 09:46"],
  ["이순례", "2층", "214호", "정상", "2026.04.28 09:31"],
  ["정복례", "치매안심", "A-12", "정상", "2026.04.28 09:15"],
  ["강태순", "2층", "203호", "특이사항", "2026.04.27 17:55"],
  ["문정호", "2층", "206호", "오류", "2026.04.27 17:21"],
  ["송미자", "3층", "312호", "특이사항", "2026.04.27 16:48"],
  ["오길자", "3층", "307호", "정상", "2026.04.27 16:12"],
  ["서기철", "2층", "201호", "정상", "2026.04.27 15:40"],
  ["윤말례", "3층", "317호", "특이사항", "2026.04.27 15:06"],
  ["배순자", "2층", "209호", "정상", "2026.04.27 14:45"],
  ["정순희", "4층", "402호", "특이사항", "2026.04.27 14:11"],
  ["고순자", "4층", "405호", "정상", "2026.04.27 13:42"],
  ["이만복", "4층", "408호", "정상", "2026.04.27 13:08"],
  ["조명자", "4층", "411호", "오류", "2026.04.26 17:34"],
  ["허분자", "4층", "416호", "정상", "2026.04.26 16:58"],
  ["한정희", "2층", "202호", "정상", "2026.04.26 16:22"],
  ["전말례", "3층", "315호", "특이사항", "2026.04.26 15:50"],
  ["나금순", "3층", "308호", "정상", "2026.04.26 15:13"],
  ["유정자", "4층", "418호", "정상", "2026.04.26 14:51"],
  ["민경자", "3층", "310호", "특이사항", "2026.04.26 14:15"],
  ["심복순", "2층", "212호", "정상", "2026.04.26 13:48"],
  ["홍길례", "4층", "420호", "오류", "2026.04.25 17:41"],
  ["권영자", "3층", "319호", "정상", "2026.04.25 17:08"],
  ["장춘자", "2층", "215호", "특이사항", "2026.04.25 16:37"],
  ["남기순", "치매안심", "A-08", "정상", "2026.04.25 16:05"],
  ["임복례", "4층", "409호", "정상", "2026.04.25 15:34"],
  ["차경자", "3층", "304호", "특이사항", "2026.04.25 14:58"],
  ["신말자", "2층", "218호", "정상", "2026.04.25 14:22"],
  ["백영수", "4층", "414호", "오류", "2026.04.25 13:51"],
  ["마순옥", "3층", "303호", "정상", "2026.04.24 17:10"],
  ["노정례", "2층", "220호", "특이사항", "2026.04.24 16:43"],
  ["곽정자", "3층", "321호", "정상", "2026.04.24 16:08"],
  ["양귀례", "4층", "417호", "정상", "2026.04.24 15:29"],
] as const;

const statusDotColor: Record<ReviewStatus, string> = {
  정상: "bg-[#16A34A]",
  특이사항: "bg-[#F59E0B]",
  오류: "bg-[#DC2626]",
};

const activityNames = ["원예 활동", "미술 프로그램", "음악 감상", "인지 놀이", "오전 체조", "산책"];


const loadingSteps = [
  { threshold: 22, label: "파일 검증", desc: "엑셀 형식과 필수 컬럼을 확인합니다." },
  { threshold: 48, label: "입소자 매칭", desc: "이름·호실 기준으로 입소자를 연결합니다." },
  { threshold: 74, label: "섹션 분류", desc: "건강·간호 / 식사·신체활동 영역으로 기록을 나눕니다." },
  { threshold: 100, label: "AI 정제", desc: "각 섹션의 특이사항을 보호자용 문구로 다듬습니다." },
] as const;

function buildEmptySection(): SectionState {
  return { summary: "", notable: "" };
}

function createUploadRows(): UploadRow[] {
  const sectionMessageIdx: Record<SectionKey, number> = { health: 0, activity: 0 };
  let sectionCursor = 0;

  return residentSeed.map(([name, floor, room, status, updatedAt], index) => {
    const overallStatus = status as ReviewStatus;
    const activityName = activityNames[index % activityNames.length];

    const notableSet = new Set<SectionKey>();
    if (overallStatus === "특이사항") {
      const primary = SECTION_KEYS[sectionCursor % SECTION_KEYS.length];
      sectionCursor += 1;
      notableSet.add(primary);
      if (index % 6 === 0) {
        const secondary = SECTION_KEYS[sectionCursor % SECTION_KEYS.length];
        sectionCursor += 1;
        notableSet.add(secondary);
      }
    }

    const buildSection = (key: SectionKey): SectionState => {
      if (overallStatus === "오류") {
        return buildEmptySection();
      }
      if (notableSet.has(key)) {
        const messages = sectionNotableMessages[key];
        const idx = sectionMessageIdx[key];
        sectionMessageIdx[key] = idx + 1;
        return {
          summary: initialSectionSummaries[key],
          notable: messages[idx % messages.length],
        };
      }
      return {
        summary: initialSectionSummaries[key],
        notable: "",
      };
    };

    return {
      draftId: index + 1,
      residentId: index + 1,
      id: `upload-row-${index + 1}`,
      name,
      room,
      floor,
      activityName,
      sections: {
        health: buildSection("health"),
        activity: buildSection("activity"),
      },
      status: overallStatus,
      updatedAt,
      selected: false,
      approved: false,
    };
  });
}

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

function UploadHero({
  isDragging,
  inputRef,
  onDrop,
  onDragOver,
  onDragLeave,
  onUploadClick,
  onInputChange,
}: {
  isDragging: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onUploadClick: () => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-5 py-7 sm:px-8 sm:py-10">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.pdf"
        className="sr-only"
        onChange={onInputChange}
      />
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={onUploadClick}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onUploadClick();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-4 border-2 border-dashed px-6 py-12 text-center transition sm:py-14 ${
          isDragging
            ? "border-[#263247] bg-[#EEF1F5]"
            : "border-[#B8C2D0] bg-[#FAFBFC] hover:border-[#586A91] hover:bg-[#F4F6F8]"
        }`}
      >
        <span className="flex h-16 w-16 items-center justify-center bg-[#EEF1F5] text-[#263247]">
          <UploadCloud className="h-8 w-8" />
        </span>
        <div className="space-y-2">
          <h2 className="text-[24px] leading-tight text-[#172033] sm:text-[26px]" style={{ fontWeight: 820 }}>
            장기요양급여 제공기록지를 업로드해 주세요
          </h2>
          <p className="mx-auto max-w-[560px] text-[14px] leading-relaxed text-[#596371]">
            엑셀 또는 PDF로 작성된 <span style={{ fontWeight: 720 }}>장기요양급여 제공기록지</span>를 끌어다 놓거나 아래 버튼을 눌러 선택하면, AI가 <span style={{ fontWeight: 720 }}>건강·간호 / 식사·신체활동</span> 두 영역으로 나누어 보호자용 문구를 정제해 드립니다.
          </p>
          <p className="text-[12px] text-[#7A8898]">지원 형식: .xlsx, .xls, .pdf</p>
        </div>
        <div className="flex flex-col items-center gap-2 sm:flex-row">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onUploadClick();
            }}
            className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            <FileSpreadsheet className="h-5 w-5" />
            파일 선택
          </button>
          <span className="text-[12px] text-[#8B98A8]">또는 이 영역에 파일을 끌어다 놓으세요</span>
        </div>
      </div>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { step: "1", title: "업로드", desc: "장기요양급여 제공기록지를 올립니다." },
          { step: "2", title: "AI 섹션 정제", desc: "3개 영역의 요약과 특이사항을 자동 작성합니다." },
          { step: "3", title: "검토 후 발송", desc: "기본 요약은 일괄, 특이사항은 개별 검토 후 발송합니다." },
        ].map((item) => (
          <li key={item.step} className="flex items-start gap-3 border border-[#E3E7EE] bg-[#FAFBFC] px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#263247] text-[12px] text-white" style={{ fontWeight: 760 }}>
              {item.step}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
                {item.title}
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-[#687383]">{item.desc}</p>
            </div>
          </li>
        ))}
      </ol>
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
  const firstUnreached = loadingSteps.findIndex((step) => progress < step.threshold);
  const activeIndex = firstUnreached === -1 ? loadingSteps.length - 1 : firstUnreached;

  return (
    <section className="border border-[#D8DEE8] bg-white p-6 sm:p-10">
      <div className="mx-auto flex max-w-[640px] flex-col items-center text-center">
        <span className="flex h-16 w-16 items-center justify-center bg-[#EEF1F5] text-[#263247]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </span>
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
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] text-[#7A8898]">{progress}% 완료</p>
      </div>

      <ol className="mx-auto mt-6 grid max-w-[720px] gap-2 sm:grid-cols-2">
        {loadingSteps.map((step, index) => {
          const complete = index < activeIndex;
          const active = index === activeIndex;
          return (
            <li
              key={step.label}
              className={`flex items-start gap-3 border p-3 transition ${
                complete
                  ? "border-[#D9EADD] bg-[#F4FBF6]"
                  : active
                    ? "border-[#9FC4EA] bg-[#EEF6FF]"
                    : "border-[#E2EAF3] bg-white"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  complete
                    ? "bg-[#E9F1EC] text-[#3F7251]"
                    : active
                      ? "bg-[#263247] text-white"
                      : "bg-[#F2F5F8] text-[#8A98A8]"
                }`}
              >
                {complete ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : active ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="text-[11px]" style={{ fontWeight: 760 }}>
                    {index + 1}
                  </span>
                )}
              </span>
              <div className="min-w-0 text-left">
                <p
                  className={`text-[13px] ${active ? "text-[#172033]" : complete ? "text-[#3F7251]" : "text-[#667486]"}`}
                  style={{ fontWeight: 760 }}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#7A8898]">{step.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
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
    if (!resident) return initialSectionSummaries[key];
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
                    {summary ? <p className="mt-0.5 text-[#4E5866]">{summary}</p> : null}
                    {notable ? <p className="mt-0.5 text-[#7A4310]">{notable}</p> : null}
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
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white">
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

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-5 pt-2">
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
              {selectedResident.name}{" "}
              <span className="text-[13px] text-[#7A8898]" style={{ fontWeight: 540 }}>
                · {selectedResident.floor} {selectedResident.room} · {selectedResident.activityName}
              </span>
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
                {selectedResident.name}{" "}
                <span className="text-[13px] text-[#7A8898]" style={{ fontWeight: 540 }}>
                  · {selectedResident.floor} {selectedResident.room} · {selectedResident.activityName}
                </span>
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
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white">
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
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-2">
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
  lastUpload,
  activityFilter,
  activityOptions,
  selectedCount,
  sendableCount,
  onActivityChange,
  onSelectRow,
  onToggleRowChecked,
  onToggleAllChecked,
  onSort,
  onPageChange,
  onBulkPhotoClick,
  onBulkPhotoChange,
  onDismissUploadToast,
  photoUploadEnabled,
  photoError,
  onDismissPhotoError,
  onOpenProgramUpload,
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
  lastUpload: { count: number; total: number } | null;
  activityFilter: string;
  activityOptions: string[];
  selectedCount: number;
  sendableCount: number;
  onActivityChange: (value: string) => void;
  onSelectRow: (id: string) => void;
  onToggleRowChecked: (id: string) => void;
  onToggleAllChecked: () => void;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onBulkPhotoClick: () => void;
  onBulkPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDismissUploadToast: () => void;
  photoUploadEnabled: boolean;
  photoError: string | null;
  onDismissPhotoError: () => void;
  onOpenProgramUpload: () => void;
}) {
  const bulkButtonDisabled = bulkPhotoTargetCount === 0 || !photoUploadEnabled;
  return (
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <ListChecks className="h-5 w-5 shrink-0 text-[#263247]" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          입소자별 결과
        </h2>
        <span className="text-[13px] text-[#687383]">
          · 총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{filteredCount}명</span>
        </span>
      </header>

      <div className="border-b border-[#E3E7EE] bg-white px-5 py-2">
        <button
          type="button"
          onClick={onOpenProgramUpload}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#C9D1DC] bg-white px-2.5 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          <UploadCloud className="h-3.5 w-3.5" />
          프로그램 등록
        </button>
      </div>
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
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onBulkPhotoClick}
          disabled={bulkButtonDisabled}
          title={!photoUploadEnabled ? "먼저 프로그램을 선택해 주세요" : undefined}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
          style={{ fontWeight: 720 }}
        >
          <Camera className="h-4 w-4" />
          {bulkPhotoTargetCount}명에게 사진 첨부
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

      {lastUpload ? (
        <div className="flex items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#EEF1F5] px-3 py-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#263247]" />
            <p className="text-[12.5px] text-[#263247]">
              <span style={{ fontWeight: 760 }}>{lastUpload.total}명</span>에게 사진{" "}
              <span style={{ fontWeight: 760 }}>{lastUpload.count}장</span>을 일괄 첨부했습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissUploadToast}
            aria-label="닫기"
            className="flex h-5 w-5 items-center justify-center text-[#263247] hover:bg-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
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
                      <span className="inline-flex items-center gap-1">
                        <StatusBadge status={derivedStatus(row)} />
                        {row.approved ? (
                          <span
                            title="승인됨"
                            aria-label="승인됨"
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#16A34A] text-white"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                          </span>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full items-center justify-center p-10 text-center text-[14px] text-[#687383]">
            조건에 맞는 결과가 없습니다. 필터를 조정해 주세요.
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
    <div className="flex items-center justify-center gap-2 border-t border-[#D8DEE8] bg-white px-4 py-1.5">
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
  onCancel,
  onConfirm,
}: {
  open: boolean;
  targetPeriod: string;
  pendingFileName?: string;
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
        className="w-full max-w-[540px] border-2 border-[#F5E94B] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between bg-[#F5E94B] px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#3F3000]" />
            <h2 className="text-[16px] text-[#3F3000]" style={{ fontWeight: 800 }}>
              같은 날짜의 돌봄기록이 이미 등록되어 있습니다
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#3F3000] transition hover:bg-[#3F3000]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 px-5 py-5 text-[13.5px] leading-relaxed text-[#4E5866]">
          <p>
            <span className="text-[#172033]" style={{ fontWeight: 760 }}>{displayDate}</span> 날짜의 돌봄기록이 이미 등록되어 있습니다.
          </p>
          <p>
            그대로 진행하면 해당 날짜의 기존 정제본을 새 파일 내용으로{" "}
            <span className="text-[#7A5C00]" style={{ fontWeight: 720 }}>덮어쓰고 AI가 다시 정제</span>합니다.
          </p>
          <div className="border border-[#F0E1BE] bg-[#FFFBF1] px-3 py-2.5 text-[12.5px] text-[#7A5C00]">
            <p style={{ fontWeight: 720 }}>주의</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>같은 날짜에 대해 이미 알림톡을 발송했다면 보호자에게 또 발송될 수 있습니다.</li>
              <li>덮어쓰기 후엔 이전 정제본/편집 내용은 복구되지 않습니다.</li>
            </ul>
          </div>

          {pendingFileName ? (
            <div className="border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-2.5">
              <p className="text-[11px] text-[#707A89]" style={{ fontWeight: 720 }}>
                업로드한 파일
              </p>
              <p className="mt-1 truncate text-[13px] text-[#172033]" style={{ fontWeight: 720 }}>
                {pendingFileName}
              </p>
            </div>
          ) : null}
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
            className="inline-flex h-10 items-center gap-1.5 bg-[#F5E94B] px-5 text-[13px] text-[#3F3000] transition hover:bg-[#E8DC30]"
            style={{ fontWeight: 800 }}
          >
            <UploadCloud className="h-4 w-4" />
            그대로 업로드 진행
          </button>
        </footer>
      </div>
    </div>
  );
}

function SendConfirmModal({
  open,
  action,
  mode,
  totalCount,
  normalCount,
  notableCount,
  errorCount,
  /** action="send"일 때 실제 발송 대상 수(승인된+오류 제외). action="approve"일 때 무시. */
  targetCount,
  scheduleEnabled,
  scheduleSendTime,
  onScheduleChange,
  onCancel,
  onApprove,
}: {
  open: boolean;
  action: "approve" | "send";
  mode: "all" | "selected";
  totalCount: number;
  normalCount: number;
  notableCount: number;
  errorCount: number;
  targetCount: number;
  scheduleEnabled: boolean;
  scheduleSendTime: string;
  onScheduleChange: (next: ScheduledSendSettings) => void;
  onCancel: () => void;
  onApprove: () => void;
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

  const isSelectedMode = mode === "selected";
  const isApprove = action === "approve";
  // 승인 모드: 오류 제외한 모든 row가 대상.
  // 발송 모드: 부모에서 전달한 targetCount(승인된 row 중 오류 제외)가 실제 대상.
  const sendCount = isApprove ? totalCount - errorCount : targetCount;
  const subjectLabel = isApprove ? "승인" : scheduleEnabled ? "예약 발송" : "발송";
  const headerTitle = isSelectedMode ? `선택 ${subjectLabel} 확인` : `${subjectLabel} 확인`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[560px] border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4 text-[#263247]" />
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
          {isApprove ? (
            isSelectedMode ? (
              <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
                선택한{" "}
                <span className="text-[#172033]" style={{ fontWeight: 800 }}>{sendCount}명</span>
                을 승인합니다. 승인 후 <span className="text-[#172033]" style={{ fontWeight: 720 }}>"발송"</span> 버튼을 누르면 보호자에게 알림톡이 발송됩니다.
              </p>
            ) : (
              <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
                총{" "}
                <span className="text-[#172033]" style={{ fontWeight: 760 }}>{totalCount}명</span>
                의 입소자 중 오류{" "}
                <span className="text-[#DC2626]" style={{ fontWeight: 720 }}>{errorCount}명</span>
                을 제외한{" "}
                <span className="text-[#172033]" style={{ fontWeight: 800 }}>{sendCount}명</span>
                을 승인합니다. 승인 후 <span className="text-[#172033]" style={{ fontWeight: 720 }}>"발송"</span> 버튼을 눌러야 알림톡이 발송됩니다.
              </p>
            )
          ) : isSelectedMode ? (
            <>
              <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
                선택한 행 중 <span className="text-[#172033]" style={{ fontWeight: 720 }}>승인된</span>{" "}
                <span className="text-[#172033]" style={{ fontWeight: 800 }}>{sendCount}명</span>
                의 보호자에게 알림톡이 발송됩니다.
              </p>
              <div className="border border-[#F0E1BE] bg-[#FFFBF1] px-3 py-2.5 text-[12.5px] text-[#7A5C00]">
                <p style={{ fontWeight: 720 }}>중복 발송 주의</p>
                <p className="mt-1 leading-relaxed">
                  같은 날짜에 이미 알림톡을 받은 보호자가 포함되어 있으면 같은 내용이 다시 발송될 수 있습니다. 발송 전에 한 번 더 확인해 주세요.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
                <span className="text-[#172033]" style={{ fontWeight: 720 }}>승인된</span>{" "}
                <span className="text-[#172033]" style={{ fontWeight: 800 }}>{sendCount}명</span>
                의 보호자에게 알림톡이 발송됩니다. (전체 {totalCount}명 중 미승인·오류 제외)
              </p>
              <div className="border border-[#F0E1BE] bg-[#FFFBF1] px-3 py-2.5 text-[12.5px] text-[#7A5C00]">
                <p style={{ fontWeight: 720 }}>중복 발송 주의</p>
                <p className="mt-1 leading-relaxed">
                  같은 날짜에 이미 알림톡을 받은 보호자가 포함되어 있으면 같은 내용이 다시 발송될 수 있습니다. 발송 전에 한 번 더 확인해 주세요.
                </p>
              </div>
            </>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="border border-[#D8DEE8] bg-white px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
                <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#16A34A]" />
                정상
              </p>
              <p className="mt-0.5 text-[18px] text-[#16A34A]" style={{ fontWeight: 800 }}>
                {normalCount}명
              </p>
            </div>
            <div className="border border-[#D8DEE8] bg-white px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
                <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#F59E0B]" />
                특이사항
              </p>
              <p className="mt-0.5 text-[18px] text-[#F59E0B]" style={{ fontWeight: 800 }}>
                {notableCount}명
              </p>
            </div>
            {isSelectedMode ? (
              <div className="border border-[#263247] bg-[#F4F6F8] px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-[#4E5866]" style={{ fontWeight: 720 }}>
                  <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#263247]" />
                  선택 발송
                </p>
                <p className="mt-0.5 text-[18px] text-[#172033]" style={{ fontWeight: 800 }}>
                  {sendCount}명
                </p>
              </div>
            ) : (
              <div className="border border-[#D8DEE8] bg-white px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
                  <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#DC2626]" />
                  오류 (제외)
                </p>
                <p className="mt-0.5 text-[18px] text-[#DC2626]" style={{ fontWeight: 800 }}>
                  {errorCount}명
                </p>
              </div>
            )}
          </div>

          {!isApprove ? (
            <div className="border border-[#D8DEE8] bg-[#FAFBFC] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-[#172033]" style={{ fontWeight: 720 }}>
                    예약 발송
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#677180]">
                    켜두면 매일 정해진 시각에 자동 발송됩니다.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 shrink-0">
                  <span className="text-[12px] text-[#4E5866]">
                    {scheduleEnabled ? "사용" : "사용 안 함"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={scheduleEnabled}
                    onClick={() =>
                      onScheduleChange({ enabled: !scheduleEnabled, sendTime: scheduleSendTime })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                      scheduleEnabled ? "bg-[#263247]" : "bg-[#C4CCD8]"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ${
                        scheduleEnabled ? "translate-x-[22px]" : "translate-x-[2px]"
                      }`}
                    />
                  </button>
                </label>
              </div>

              {scheduleEnabled ? (
                <div className="mt-3 flex items-center gap-2.5">
                  <span className="text-[12px] text-[#677180]" style={{ fontWeight: 720 }}>
                    발송 시각
                  </span>
                  <input
                    type="time"
                    value={scheduleSendTime}
                    onChange={(event) =>
                      onScheduleChange({ enabled: true, sendTime: event.target.value })
                    }
                    className="h-9 border border-[#CAD3DF] bg-white px-3 text-[13px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
                  />
                </div>
              ) : (
                <p className="mt-2 text-[11.5px] text-[#7A8898]">
                  사용 안 함 상태에서 발송하면 즉시 알림톡이 보호자에게 발송됩니다.
                </p>
              )}
            </div>
          ) : null}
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
            onClick={onApprove}
            className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            {isApprove ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                승인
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
  scheduleEnabled,
  scheduleSendTime,
  selectedCount,
  sendableCount,
  approvedCount,
  selectedApprovedCount,
  onApproveAll,
  onApproveSelected,
  onSendAll,
  onSendSelected,
  onClearSelection,
}: {
  scheduleEnabled: boolean;
  scheduleSendTime: string;
  selectedCount: number;
  sendableCount: number;
  approvedCount: number;
  selectedApprovedCount: number;
  onApproveAll: () => void;
  onApproveSelected: () => void;
  onSendAll: () => void;
  onSendSelected: () => void;
  onClearSelection: () => void;
}) {
  const hasSelection = selectedCount > 0;
  const sendAllDisabled = approvedCount === 0;
  const sendSelectedDisabled = !hasSelection || selectedApprovedCount === 0;

  return (
    <div className="flex flex-col items-stretch gap-2 px-1 pt-3">
      <div className="flex min-w-0 items-center justify-between gap-2">
        {hasSelection ? (
          <div className="flex flex-1 flex-wrap items-center gap-2 border border-[#CAD3DF] bg-[#F4F6F8] px-3 py-2 text-[12.5px] text-[#172033]">
            <span style={{ fontWeight: 760 }}>
              <span className="text-[#263247]">{selectedCount}명</span> 선택됨
            </span>
            <span className="text-[#7A8898]">
              / 발송 가능 {sendableCount}명 · 승인 완료 {approvedCount}명
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="ml-auto text-[12px] text-[#4E5866] underline-offset-2 hover:underline"
              style={{ fontWeight: 720 }}
            >
              선택 해제
            </button>
          </div>
        ) : scheduleEnabled ? (
          <div className="flex flex-1 items-start gap-2 border border-[#D7E5D8] bg-[#F1F7F2] px-3 py-2 text-[12.5px] text-[#3F7251]">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              예약 발송이 켜져 있어{" "}
              <span style={{ fontWeight: 760 }}>매일 {scheduleSendTime}</span>에 알림톡이 자동 발송됩니다.{" "}
              <a href="/admin/mypage" className="underline hover:text-[#2F6B48]">
                마이페이지
              </a>
            </p>
          </div>
        ) : (
          <div className="flex flex-1 items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-2 text-[12.5px] text-[#4E5866]">
            <span style={{ fontWeight: 720 }}>승인 완료 {approvedCount}명</span>
            <span className="text-[#7A8898]">/ 발송 가능 {sendableCount}명</span>
          </div>
        )}
      </div>

      {/* 승인 단계: 선택 승인 / 전체 승인 */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onApproveSelected}
          disabled={!hasSelection}
          className="inline-flex h-11 items-center gap-2 border border-[#263247] bg-white px-4 text-[13.5px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:border-[#C9D1DC] disabled:text-[#9AA5B3]"
          style={{ fontWeight: 760 }}
        >
          <CheckCircle2 className="h-4 w-4" />
          {hasSelection ? `선택한 ${selectedCount}명 승인` : "선택 승인"}
        </button>
        <button
          type="button"
          onClick={onApproveAll}
          className="inline-flex h-11 items-center gap-2 border border-[#263247] bg-[#EEF1F5] px-4 text-[13.5px] text-[#263247] transition hover:bg-[#E2E8EF]"
          style={{ fontWeight: 760 }}
        >
          <CheckCircle2 className="h-4 w-4" />
          전체 {sendableCount}명 승인
        </button>
      </div>

      {/* 발송 단계: 선택 발송 / 전체 발송 — 승인된 row가 있어야 활성 */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onSendSelected}
          disabled={sendSelectedDisabled}
          className="inline-flex h-12 items-center gap-2 border border-[#263247] bg-white px-5 text-[14px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:border-[#C9D1DC] disabled:text-[#9AA5B3]"
          style={{ fontWeight: 800 }}
          title={sendSelectedDisabled ? "승인된 행을 선택해야 발송할 수 있어요" : undefined}
        >
          <Send className="h-4 w-4" />
          {hasSelection ? `선택한 ${selectedApprovedCount}명 발송` : "선택 발송"}
        </button>
        <button
          type="button"
          onClick={onSendAll}
          disabled={sendAllDisabled}
          className="inline-flex h-12 items-center gap-2 bg-[#263247] px-6 text-[14px] text-white shadow-[0_14px_28px_-18px_rgba(20,35,58,0.55)] transition hover:bg-[#172033] hover:shadow-[0_18px_32px_-18px_rgba(20,35,58,0.65)] disabled:cursor-not-allowed disabled:bg-[#9AA5B3] disabled:shadow-none"
          style={{ fontWeight: 800 }}
          title={sendAllDisabled ? "먼저 '승인'을 눌러 주세요" : undefined}
        >
          {scheduleEnabled ? (
            <>
              <CalendarClock className="h-4 w-4" />
              {scheduleSendTime} 전체 예약
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              승인된 {approvedCount}명 발송
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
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
    status: mapApprovalStatus(draft.approvalStatus),
    updatedAt: draft.updatedAt,
    selected: false,
    // 백엔드 approvalStatus가 APPROVED/PUBLISHED면 이미 승인된 row로 간주 (다시 승인 불필요)
    approved: draft.approvalStatus === "APPROVED" || draft.approvalStatus === "PUBLISHED",
  };
}

// ─── Page component ───────────────────────────────────────────────────────────

export function AdminWorkflowPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const draftSaveTimers = useRef<Record<string, number>>({});
  const loadedDraftIds = useRef<Set<string>>(new Set());
  const [stage, setStage] = useState<WorkflowStage>("idle");
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string>();
  const [sortField, setSortField] = useState<SortField>("status");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [activityFilter, setActivityFilter] = useState("전체");
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const [lastPhotoUpload, setLastPhotoUpload] = useState<{ count: number; total: number } | null>(null);
  const [programs, setPrograms] = useState<ProgramListItem[]>([]);
  const [programParticipantIds, setProgramParticipantIds] = useState<Set<number> | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [programUploadModalOpen, setProgramUploadModalOpen] = useState(false);
  const [programUploading, setProgramUploading] = useState(false);
  const [programUploadError, setProgramUploadError] = useState<string | null>(null);
  const [programUploadResult, setProgramUploadResult] = useState<{
    createdCount: number;
    matched: number;
    unmatched: number;
  } | null>(null);
  const programUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [scheduleSettings, setScheduleSettings] = useState(() => getScheduledSendSettings());

  const updateScheduleSettings = (next: ScheduledSendSettings) => {
    setScheduleSettings(next);
    saveScheduledSendSettings(next);
  };
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"approve" | "send">("approve");
  const [sendMode, setSendMode] = useState<"all" | "selected">("all");
  const [sentSummary, setSentSummary] = useState<{
    totalSent: number;
    skipped: number;
    failed: number;
    scheduled: boolean;
  } | null>(null);
  // pendingUploadId: 중복 업로드 결정 대기 중인 ID
  const [duplicateWarning, setDuplicateWarning] = useState<{
    pendingFileName: string;
    targetPeriod: string;
    pendingUploadId: number | null;
  } | null>(null);
  // 업로드/API 오류 메시지
  const [uploadError, setUploadError] = useState<string | null>(null);
  // 입소자/보호자 미등록 경고 모달
  const [setupRequiredOpen, setSetupRequiredOpen] = useState(false);
  // 승인 중복 결정 대기
  const [pendingApprovalId, setPendingApprovalId] = useState<number | null>(null);
  const [approvalDuplicateOpen, setApprovalDuplicateOpen] = useState(false);
  const [approvalDuplicateTargets, setApprovalDuplicateTargets] = useState<ApproveDuplicateTarget[]>([]);

  useEffect(() => {
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
      for (const timer of Object.values(draftSaveTimers.current)) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const refreshPrograms = () => {
    return listPrograms()
      .then((result) => setPrograms(result.programs))
      .catch(() => {
        setPrograms([]);
      });
  };

  useEffect(() => {
    if (stage !== "results") return;
    void refreshPrograms();
  }, [stage]);

  const handleProgramFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProgramUploading(true);
    setProgramUploadError(null);
    setProgramUploadResult(null);
    try {
      const result = await uploadPrograms(file);
      if (result.requiresDecision) {
        setProgramUploadError(
          "동일 기간 프로그램이 이미 등록되어 있습니다. 관리자에게 중복 처리 결정을 요청해 주세요.",
        );
      } else if (!result.processed) {
        setProgramUploadError("업로드 처리가 완료되지 않았습니다.");
      } else {
        setProgramUploadResult({
          createdCount: result.createdProgramCount,
          matched: result.matchedParticipantCount,
          unmatched: result.unmatchedParticipantCount,
        });
        await refreshPrograms();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "프로그램 업로드에 실패했습니다.";
      setProgramUploadError(msg);
    } finally {
      setProgramUploading(false);
    }
  };

  const closeProgramUploadModal = () => {
    if (programUploading) return;
    setProgramUploadModalOpen(false);
    setProgramUploadError(null);
    setProgramUploadResult(null);
  };

  // 단일 row의 preview를 백엔드에서 받아 sections에 적용 (selectRow와 자동 로드 양쪽에서 공유)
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
  const fetchDraftsAndSetRows = async () => {
    try {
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
      setSelectedId(autoSelected?.id);
      setStage("results");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "초안 목록을 불러오지 못했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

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
    if (!isResidentSetupComplete() || !isGuardianSetupComplete()) {
      setSetupRequiredOpen(true);
      return;
    }

    if (sseRef.current) sseRef.current.close();

    setFileName(file.name);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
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

      subscribeToSse(result.uploadId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "업로드 중 오류가 발생했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    void startUpload(file);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void startUpload(file);
  };

  const handleDuplicateConfirm = async () => {
    if (!duplicateWarning) return;
    const { pendingFileName, pendingUploadId } = duplicateWarning;
    setDuplicateWarning(null);

    if (pendingUploadId != null) {
      setFileName(pendingFileName);
      setStage("loading");
      setProgress(8);
      setUploadError(null);
      try {
        const result = await careRecordsDecision(pendingUploadId, "ACCEPT");
        if (result.uploadId == null) {
          setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
          setStage("idle");
          return;
        }
        subscribeToSse(result.uploadId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "업로드 처리 중 오류가 발생했습니다.";
        setUploadError(msg);
        setStage("idle");
      }
    }
  };

  const handleReupload = () => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setStage("idle");
    setProgress(0);
    setFileName(undefined);
    setRows([]);
    setSelectedId(undefined);
    setLastPhotoUpload(null);
    setPage(1);
    setSentSummary(null);
    setConfirmOpen(false);
    setActivityFilter("전체");
  };

  const selectedRow = rows.find((row) => row.id === selectedId);
  // derivedStatus 기반 카운트 — 정상/특이사항은 실제 특이사항 유무로 판정 (백엔드 fallback 문장 제외)
  const normalCount = rows.filter((row) => derivedStatus(row) === "정상").length;
  const notableCount = rows.filter((row) => derivedStatus(row) === "특이사항").length;
  const errorCount = rows.filter((row) => row.status === "오류").length;
  const selectedCount = rows.filter((row) => row.selected).length;
  const sendableCount = rows.filter((row) => row.status !== "오류").length;
  const selectedNormalCount = rows.filter((row) => row.selected && derivedStatus(row) === "정상").length;
  const selectedNotableCount = rows.filter((row) => row.selected && derivedStatus(row) === "특이사항").length;
  // 발송 가능한(오류 제외) row 중 이미 승인된 수 / 그중 선택된 수
  const approvedCount = rows.filter((row) => row.approved && row.status !== "오류").length;
  const selectedApprovedCount = rows.filter((row) => row.selected && row.approved && row.status !== "오류").length;

  const toggleRowChecked = (id: string) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        if (row.status === "오류") return row;
        return { ...row, selected: !row.selected };
      }),
    );
  };

  const toggleAllChecked = () => {
    const allSelected = sendableCount > 0 && selectedCount === sendableCount;
    setRows((current) =>
      current.map((row) => {
        if (row.status === "오류") return row;
        return { ...row, selected: !allSelected };
      }),
    );
  };

  const clearSelection = () => {
    setRows((current) => current.map((row) => (row.selected ? { ...row, selected: false } : row)));
  };

  const activityOptions = useMemo(
    () => ["전체", ...Array.from(new Set(programs.map((program) => program.programName)))],
    [programs],
  );

  const selectedProgramId = useMemo(() => {
    if (activityFilter === "전체") return null;
    return programs.find((program) => program.programName === activityFilter)?.programId ?? null;
  }, [activityFilter, programs]);

  // 프로그램 필터 변경 시 해당 프로그램의 참가자 residentId 집합을 가져온다.
  // "전체"이면 null로 두어 모든 row가 보이게 한다.
  useEffect(() => {
    if (selectedProgramId === null) {
      setProgramParticipantIds(null);
      return;
    }
    let cancelled = false;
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
        window.clearTimeout(draftSaveTimers.current[residentId]);
        draftSaveTimers.current[residentId] = window.setTimeout(() => {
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
          void updateDraftText(row.draftId, JSON.stringify(patch));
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

  // ─── Approve flow (승인 단계) ─────────────────────────────────────────────────
  // 사용자가 "승인" 버튼을 누르면 호출. 백엔드 PATCH /api/records/drafts/approve.
  // 같은 날짜 발송 이력이 감지되면 백엔드가 requiresDecision=true로 응답 → 중복 승인 결정 모달 노출.

  const handleOpenApproveAll = () => {
    setConfirmAction("approve");
    setSendMode("all");
    setConfirmOpen(true);
  };

  const handleOpenApproveSelected = () => {
    if (selectedCount === 0) return;
    setConfirmAction("approve");
    setSendMode("selected");
    setConfirmOpen(true);
  };

  // 백엔드가 반환한 approvedDraftIds로 row의 approved 플래그를 true로 갱신
  const markRowsApproved = (draftIds: number[] | null | undefined) => {
    if (!draftIds || draftIds.length === 0) {
      // 백엔드가 빈 배열을 돌려준 경우 — 발송 버튼이 활성화되지 않으니 사용자에게 명확히 안내
      setUploadError("승인된 초안이 없습니다. 백엔드가 처리한 결과가 비어 있어요. 다시 시도해 주세요.");
      return;
    }
    const idSet = new Set(draftIds);
    setRows((current) =>
      current.map((row) => (idSet.has(row.draftId) ? { ...row, approved: true } : row)),
    );
  };

  const handleApprove = async () => {
    // 이미 승인된 row는 다시 승인 요청하지 않음 (중복 호출 방지)
    const targetRows =
      sendMode === "selected"
        ? rows.filter((r) => r.selected && r.status !== "오류" && !r.approved)
        : rows.filter((r) => r.status !== "오류" && !r.approved);
    const draftIds = targetRows.map((r) => r.draftId).filter((id): id is number => Number.isFinite(id) && id > 0);

    if (draftIds.length === 0) {
      setUploadError("승인할 초안이 없습니다.");
      setConfirmOpen(false);
      return;
    }

    setUploadError(null);
    try {
      const result = await approveDrafts(draftIds);

      if (result.requiresDecision && result.pendingApprovalId != null) {
        // 백엔드가 같은 날짜에 이미 발송 이력이 있는 보호자를 감지 → 중복 승인 결정 모달 노출
        setPendingApprovalId(result.pendingApprovalId);
        setApprovalDuplicateTargets(result.duplicateTargets ?? []);
        setApprovalDuplicateOpen(true);
        setConfirmOpen(false);
        return;
      }

      markRowsApproved(result.approvedDraftIds);
      setConfirmOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "승인 처리 중 오류가 발생했습니다.";
      setUploadError(msg);
      setConfirmOpen(false);
    }
  };

  const handleApprovalDecision = async (decision: "ACCEPT" | "REJECT") => {
    if (pendingApprovalId == null) return;
    setApprovalDuplicateOpen(false);
    setUploadError(null);
    try {
      const result = await approveDecision(pendingApprovalId, decision);
      if (decision === "ACCEPT") {
        markRowsApproved(result.approvedDraftIds);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "승인 결정 처리 중 오류가 발생했습니다.";
      setUploadError(msg);
    }
    setPendingApprovalId(null);
    setApprovalDuplicateTargets([]);
  };

  // ─── Send flow (발송 단계) ───────────────────────────────────────────────────
  // 승인된 row만 발송 대상. 중복 발송 가능성에 대한 경고는 SendConfirmModal 본문에서 안내.

  const handleOpenSendAll = () => {
    setConfirmAction("send");
    setSendMode("all");
    setConfirmOpen(true);
  };

  const handleOpenSendSelected = () => {
    if (selectedCount === 0) return;
    setConfirmAction("send");
    setSendMode("selected");
    setConfirmOpen(true);
  };

  const handleSend = async () => {
    // 발송 대상은 승인된 row만. 선택 모드면 선택된 row 중 승인된 것만.
    const targetRows =
      sendMode === "selected"
        ? rows.filter((r) => r.selected && r.approved && r.status !== "오류")
        : rows.filter((r) => r.approved && r.status !== "오류");
    const draftIds = targetRows.map((r) => r.draftId).filter((id): id is number => Number.isFinite(id) && id > 0);

    if (draftIds.length === 0) {
      setUploadError("발송할 승인된 초안이 없습니다. 먼저 '승인'을 눌러 주세요.");
      setConfirmOpen(false);
      return;
    }

    setUploadError(null);
    try {
      const notifResult = await sendNotifs(draftIds);
      setConfirmOpen(false);

      // 백엔드는 dispatched/skipped/failed 3개 카운트를 모두 반환한다.
      // - dispatched: 실제 보호자에게 전송된 건수
      // - skipped: 보호자 수신 동의(ConsentStatus.CONSENTED)가 없어 건너뛴 record 수
      // - failed: SOLAPI 호출 후 실패 처리된 건수
      // dispatched=0이면 사용자가 "왜 발송 안 됐지" 정확히 알 수 있도록 원인을 분기 안내.
      if (notifResult.dispatched === 0) {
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
      } else if (notifResult.failed > 0 || notifResult.skipped > 0) {
        // 부분 성공 시 어떤 건이 빠졌는지 요약 안내
        const parts: string[] = [];
        if (notifResult.skipped > 0) parts.push(`미동의로 건너뜀 ${notifResult.skipped}건`);
        if (notifResult.failed > 0) parts.push(`실패 ${notifResult.failed}건`);
        setUploadError(
          `발송 ${notifResult.dispatched}건 성공 / ${parts.join(", ")}. 자세한 내역은 [발송 내역]에서 확인해 주세요.`,
        );
      }

      setSentSummary({
        totalSent: notifResult.dispatched,
        skipped: notifResult.skipped,
        failed: notifResult.failed,
        scheduled: scheduleSettings.enabled,
      });
      setStage("completed");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "알림톡 발송 중 오류가 발생했습니다.";
      setUploadError(msg);
      setConfirmOpen(false);
    }
  };

  // confirmAction에 따라 분기
  const handleConfirmAction = () => {
    if (confirmAction === "approve") {
      void handleApprove();
    } else {
      void handleSend();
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
    const targetCount = filteredRows.filter((row) => row.status !== "오류").length;
    if (targetCount === 0) {
      event.target.value = "";
      return;
    }
    const fileArray = Array.from(files);
    setPhotoUploading(true);
    setPhotoError(null);
    try {
      const result = await uploadProgramPhotos(selectedProgramId, fileArray);
      setLastPhotoUpload({ count: result.uploadedCount, total: targetCount });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "사진 업로드에 실패했습니다.";
      setPhotoError(msg);
    } finally {
      setPhotoUploading(false);
      event.target.value = "";
    }
  };

  const bulkPhotoTargetCount = filteredRows.filter((row) => row.status !== "오류").length;
  const photoUploadEnabled = selectedProgramId !== null && !photoUploading;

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
    <div className="h-[var(--app-vh)] overflow-hidden bg-white text-[#172033]">
      <div className="flex h-full">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex flex-1 min-w-0 flex-col">
          <div className="mx-auto flex w-full max-w-[1840px] flex-1 min-h-0 flex-col px-4 py-5 sm:px-6 lg:px-7 lg:py-7">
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

            <div className="mt-4 flex flex-1 min-h-0 flex-col gap-3">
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
                <div className="w-full max-w-[860px]">
                  <UploadHero
                    isDragging={isDragging}
                    inputRef={inputRef}
                    onDrop={handleDrop}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onUploadClick={() => inputRef.current?.click()}
                    onInputChange={handleInputChange}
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
              <div className="flex flex-1 min-h-0 flex-col gap-2">
                <div className="grid flex-1 min-h-0 overflow-hidden bg-white lg:grid-cols-[420px_minmax(0,1.5fr)_minmax(300px,1fr)] lg:divide-x lg:divide-[#E3E7EE]">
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
                    lastUpload={lastPhotoUpload}
                    activityFilter={activityFilter}
                    activityOptions={activityOptions}
                    selectedCount={selectedCount}
                    sendableCount={sendableCount}
                    onActivityChange={(value) => {
                      setActivityFilter(value);
                      setPage(1);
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
                      setPhotoError(null);
                      bulkPhotoInputRef.current?.click();
                    }}
                    onBulkPhotoChange={handleBulkPhotoChange}
                    onDismissUploadToast={() => setLastPhotoUpload(null)}
                    photoUploadEnabled={photoUploadEnabled}
                    photoError={photoError}
                    onDismissPhotoError={() => setPhotoError(null)}
                    onOpenProgramUpload={() => setProgramUploadModalOpen(true)}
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
                  scheduleEnabled={scheduleSettings.enabled}
                  scheduleSendTime={scheduleSettings.sendTime}
                  selectedCount={selectedCount}
                  sendableCount={sendableCount}
                  approvedCount={approvedCount}
                  selectedApprovedCount={selectedApprovedCount}
                  onApproveAll={handleOpenApproveAll}
                  onApproveSelected={handleOpenApproveSelected}
                  onSendAll={handleOpenSendAll}
                  onSendSelected={handleOpenSendSelected}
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
                      ? `의 보호자에게 매일 ${scheduleSettings.sendTime}에 자동 발송되도록 예약되었습니다.`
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
            open={confirmOpen}
            action={confirmAction}
            mode={sendMode}
            totalCount={sendMode === "selected" ? selectedCount : rows.length}
            normalCount={sendMode === "selected" ? selectedNormalCount : normalCount}
            notableCount={sendMode === "selected" ? selectedNotableCount : notableCount}
            errorCount={sendMode === "selected" ? 0 : errorCount}
            targetCount={sendMode === "selected" ? selectedApprovedCount : approvedCount}
            scheduleEnabled={scheduleSettings.enabled}
            scheduleSendTime={scheduleSettings.sendTime}
            onScheduleChange={updateScheduleSettings}
            onCancel={() => setConfirmOpen(false)}
            onApprove={handleConfirmAction}
          />

          <DuplicateUploadWarningModal
            open={duplicateWarning !== null}
            targetPeriod={duplicateWarning?.targetPeriod ?? ""}
            pendingFileName={duplicateWarning?.pendingFileName}
            onCancel={() => setDuplicateWarning(null)}
            onConfirm={() => { void handleDuplicateConfirm(); }}
          />

          <ProgramUploadModal
            open={programUploadModalOpen}
            uploading={programUploading}
            error={programUploadError}
            result={programUploadResult}
            inputRef={programUploadInputRef}
            onClose={closeProgramUploadModal}
            onFileChange={handleProgramFileChange}
          />

          {/* 승인 중복 발송 결정 모달 */}
          {approvalDuplicateOpen ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
              onClick={() => setApprovalDuplicateOpen(false)}
              role="dialog"
              aria-modal="true"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
              >
                <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                    <h2 className="text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                      중복 발송 이력 확인
                    </h2>
                  </div>
                  <button type="button" onClick={() => setApprovalDuplicateOpen(false)} aria-label="닫기"
                    className="flex h-8 w-8 items-center justify-center text-[#4E5866] hover:bg-[#F4F6F8]">
                    <X className="h-4 w-4" />
                  </button>
                </header>
                <div className="px-5 py-5 space-y-3">
                  <p className="text-[13.5px] leading-relaxed text-[#4E5866]">
                    아래 보호자에게 최근 알림톡 발송 이력이 있습니다. 그래도 승인하시겠습니까? 승인 후 "발송" 버튼을 눌러야 알림톡이 실제로 발송됩니다.
                  </p>
                  {approvalDuplicateTargets.length > 0 ? (
                    <ul className="max-h-[160px] overflow-y-auto divide-y divide-[#E3E7EE] border border-[#D8DEE8] text-[12.5px]">
                      {approvalDuplicateTargets.map((t) => (
                        <li key={t.draftId} className="flex items-center justify-between px-3 py-2 text-[#4E5866]">
                          <span style={{ fontWeight: 720 }}>{t.residentName}</span>
                          <span className="text-[#7A8898]">최근 발송 {t.sentCount}회</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
                  <button type="button" onClick={() => { void handleApprovalDecision("REJECT"); }}
                    className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] hover:bg-[#F4F6F8]"
                    style={{ fontWeight: 760 }}>
                    취소
                  </button>
                  <button type="button" onClick={() => { void handleApprovalDecision("ACCEPT"); }}
                    className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-5 text-[13px] text-white hover:bg-[#172033]"
                    style={{ fontWeight: 760 }}>
                    <CheckCircle2 className="h-4 w-4" />
                    그래도 승인
                  </button>
                </footer>
              </div>
            </div>
          ) : null}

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
                className="w-full max-w-[480px] border-2 border-[#F5E94B] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
              >
                <header className="flex items-center justify-between bg-[#F5E94B] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-[#3F3000]" />
                    <h2 className="text-[16px] text-[#3F3000]" style={{ fontWeight: 800 }}>
                      먼저 입소자와 보호자를 등록해 주세요
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSetupRequiredOpen(false)}
                    aria-label="닫기"
                    className="flex h-8 w-8 items-center justify-center text-[#3F3000] hover:bg-[#3F3000]/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </header>
                <div className="px-5 py-5 space-y-2 text-[13.5px] leading-relaxed text-[#4E5866]">
                  <p>
                    돌봄기록을 업로드하려면 먼저 <span className="text-[#172033]" style={{ fontWeight: 760 }}>입소자</span>와{" "}
                    <span className="text-[#172033]" style={{ fontWeight: 760 }}>보호자</span>가 등록되어 있어야 합니다.
                  </p>
                  <p className="text-[12.5px] text-[#7A8898]">
                    1. 입소자 엑셀 등록 → 2. 보호자 엑셀 등록 → 3. 돌봄기록 업로드
                  </p>
                </div>
                <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setSetupRequiredOpen(false)}
                    className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] hover:bg-[#F4F6F8]"
                    style={{ fontWeight: 760 }}
                  >
                    닫기
                  </button>
                  <button
                    type="button"
                    onClick={() => { window.location.href = "/admin/setup/residents"; }}
                    className="inline-flex h-10 items-center gap-1.5 bg-[#F5E94B] px-5 text-[13px] text-[#3F3000] hover:bg-[#E8DC30]"
                    style={{ fontWeight: 800 }}
                  >
                    <UploadCloud className="h-4 w-4" />
                    등록하러 가기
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
