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
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleSlash,
  FileSpreadsheet,
  Loader2,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  UploadCloud,
  UsersRound,
  X,
} from "lucide-react";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { getScheduledSendSettings } from "../lib/notification-settings";

type ReviewStatus = "정상" | "특이사항" | "오류";
type SortField = "name" | "activity" | "status" | "updatedAt";
type SortDirection = "asc" | "desc";
type ViewMode = "all" | "needs";
type WorkflowStage = "idle" | "loading" | "results";

const SECTION_KEYS = ["health", "activity", "program"] as const;
type SectionKey = (typeof SECTION_KEYS)[number];

type SectionState = {
  summary: string;
  notable: string;
};

type UploadRow = {
  id: string;
  name: string;
  room: string;
  floor: string;
  activityName: string;
  sections: Record<SectionKey, SectionState>;
  status: ReviewStatus;
  updatedAt: string;
  selected: boolean;
};

const pageSize = 8;

const sectionLabels: Record<SectionKey, string> = {
  health: "건강·간호",
  activity: "식사·신체활동",
  program: "프로그램",
};

const initialSectionSummaries: Record<SectionKey, string> = {
  health: "혈압·체온 안정, 활력 양호",
  activity: "식사 양호, 산책·체조 등 일상 활동 무리 없이 참여",
  program: "프로그램에 편안하게 참여",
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
    "수면 시간이 평소보다 짧으셔서 낮 시간 졸음을 살피고 있고, 식사와 프로그램 참여에는 큰 영향이 없으셨습니다.",
    "수분 섭취량이 평소보다 적어 보여 자주 권해드리고 있으며, 다른 컨디션은 안정적이십니다.",
  ],
  program: [
    "프로그램 참여 중 잠시 피로를 호소하셔서 직원이 곁에서 살폈고, 이후에는 편안하게 마무리하셨습니다.",
    "오전 체조 참여 중 어지러움을 호소하셔서 잠시 휴식을 권해드렸고, 이후에는 편안하게 다른 활동에 참여하셨습니다.",
    "기분 변화가 평소보다 다소 있어 직원이 가까이에서 말벗을 해드리며 살피고 있습니다. 식사는 평소대로 잘 드셨습니다.",
    "보호자님 면회 일정 관련 문의가 접수되어 시설 안내 후 별도로 회신드릴 예정입니다.",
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

const statusClass: Record<ReviewStatus, string> = {
  정상: "bg-[#E9F1EC] text-[#2F6B48]",
  특이사항: "bg-[#FFF2DA] text-[#A86516]",
  오류: "bg-[#FFECEC] text-[#B94A48]",
};

const activityNames = ["원예 활동", "미술 프로그램", "음악 감상", "인지 놀이", "오전 체조", "산책"];

const facilityName = "한결요양원";
const socialWorkerLabel = "사회복지사";

const loadingSteps = [
  { threshold: 22, label: "파일 검증", desc: "엑셀 형식과 필수 컬럼을 확인합니다." },
  { threshold: 48, label: "입소자 매칭", desc: "이름·호실 기준으로 입소자를 연결합니다." },
  { threshold: 74, label: "섹션 분류", desc: "건강·간호 / 식사·신체활동 / 프로그램 영역으로 기록을 나눕니다." },
  { threshold: 100, label: "AI 정제", desc: "각 섹션의 특이사항을 보호자용 문구로 다듬습니다." },
] as const;

function buildEmptySection(): SectionState {
  return { summary: "", notable: "" };
}

function createUploadRows(): UploadRow[] {
  const sectionMessageIdx: Record<SectionKey, number> = { health: 0, activity: 0, program: 0 };
  let sectionCursor = 0;

  return residentSeed.map(([name, floor, room, status, updatedAt], index) => {
    const activityName = activityNames[index % activityNames.length];
    const overallStatus = status as ReviewStatus;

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
      id: `upload-row-${index + 1}`,
      name,
      room,
      floor,
      activityName,
      sections: {
        health: buildSection("health"),
        activity: buildSection("activity"),
        program: buildSection("program"),
      },
      status: overallStatus,
      updatedAt,
      selected: false,
    };
  });
}

function pickAiNotable(key: SectionKey, residentId: string): string {
  const messages = sectionNotableMessages[key];
  const seed = residentId.split("-").pop() ?? "0";
  const numericSeed = Number.parseInt(seed, 10) || 0;
  return messages[(numericSeed + key.length) % messages.length];
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<string | { value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11.5px] text-[#707A89]" style={{ fontWeight: 720 }}>
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none border border-[#CAD3DF] bg-white px-3 text-[13px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
      >
        {options.map((option) => {
          const optionValue = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;
          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`inline-flex min-w-[56px] justify-center px-2 py-0.5 text-[11.5px] ${statusClass[status]}`} style={{ fontWeight: 720 }}>
      {status}
    </span>
  );
}

function SectionStateBadge({ section, disabled }: { section: SectionState; disabled: boolean }) {
  if (disabled) {
    return <span className="text-[12px] text-[#A8B1BF]">—</span>;
  }
  const hasNotable = section.notable.trim().length > 0;
  return (
    <span
      className={`inline-flex min-w-[44px] justify-center px-1.5 py-0.5 text-[11px] ${
        hasNotable ? "bg-[#FFF2DA] text-[#A86516]" : "bg-[#E9F1EC] text-[#2F6B48]"
      }`}
      style={{ fontWeight: 720 }}
    >
      {hasNotable ? "특이" : "정상"}
    </span>
  );
}

function SectionCell({ section, disabled }: { section: SectionState; disabled: boolean }) {
  if (disabled) {
    return <span className="text-[13px] text-[#A8B1BF]">—</span>;
  }
  return <SectionStateBadge section={section} disabled={false} />;
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex h-10 items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#586A91] focus-within:ring-2 focus-within:ring-[#586A91]/12">
      <Search className="h-4 w-4 text-[#7890A8]" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-[13px] text-[#14233A] outline-none placeholder:text-[#8B98A8]"
      />
    </label>
  );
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
    <th className={`border-r border-[#D8DEE8] px-3 py-2.5 ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="flex w-full items-center justify-between gap-1.5 text-left text-[12.5px] text-[#4F5968] transition hover:text-[#172033]"
        style={{ fontWeight: active ? 820 : 760 }}
      >
        <span>{label}</span>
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
    <section className="border border-[#D8DEE8] bg-white px-5 py-7 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] sm:px-8 sm:py-10">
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
            돌봄 기록 문서를 업로드해 주세요
          </h2>
          <p className="mx-auto max-w-[560px] text-[14px] leading-relaxed text-[#596371]">
            엑셀 또는 PDF 파일을 끌어다 놓거나 아래 버튼을 눌러 선택하면, AI가 <span style={{ fontWeight: 720 }}>건강·간호 / 식사·신체활동 / 프로그램</span> 세 영역으로 나누어 보호자용 문구를 정제해 드립니다.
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
          { step: "1", title: "업로드", desc: "엑셀·PDF 문서를 올립니다." },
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
    <section className="border border-[#D8DEE8] bg-white p-6 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] sm:p-10">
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

function SummaryBar({
  fileName,
  totalCount,
  normalCount,
  notableCount,
  errorCount,
  onReupload,
}: {
  fileName?: string;
  totalCount: number;
  normalCount: number;
  notableCount: number;
  errorCount: number;
  onReupload: () => void;
}) {
  const stats = [
    { label: "매칭", value: totalCount, icon: UsersRound, tone: "bg-[#EEF1F5] text-[#263247]" },
    { label: "정상", value: normalCount, icon: CheckCircle2, tone: "bg-[#E9F1EC] text-[#2F6B48]" },
    { label: "특이사항", value: notableCount, icon: Sparkles, tone: "bg-[#FFF2DA] text-[#A86516]" },
    { label: "오류", value: errorCount, icon: AlertTriangle, tone: "bg-[#FFECEC] text-[#B94A48]" },
  ];

  return (
    <section className="flex flex-wrap items-center gap-2 border border-[#D8DEE8] bg-white px-2.5 py-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#E9F1EC] text-[#2F6B48]">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
            {fileName ?? "업로드된 문서"}
          </p>
          <p className="text-[12.5px] text-[#687383]">
            총 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{totalCount}명</span>
            {" · "}
            {notableCount > 0 ? (
              <span className="text-[#A86516]">특이사항 {notableCount}건</span>
            ) : (
              <span className="text-[#3F7251]">전체 정상</span>
            )}
            {errorCount > 0 ? <span className="text-[#B94A48]"> · 오류 {errorCount}건</span> : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-1.5 border border-[#E3E7EE] bg-[#FAFBFC] px-2 py-0.5"
          >
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${stat.tone}`}>
              <stat.icon className="h-3 w-3" />
            </span>
            <div className="leading-tight">
              <p className="text-[9.5px] text-[#687383]">{stat.label}</p>
              <p className="text-[12.5px] text-[#172033]" style={{ fontWeight: 800 }}>
                {stat.value}
              </p>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={onReupload}
          className="inline-flex h-8 items-center justify-center gap-1 border border-[#C9D1DC] bg-white px-2.5 text-[11.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          <UploadCloud className="h-3 w-3" />
          다시 업로드
        </button>
      </div>
    </section>
  );
}

function FilterBar({
  searchTerm,
  activityFilter,
  statusFilter,
  viewMode,
  activities,
  onSearchChange,
  onActivityChange,
  onStatusChange,
  onViewModeChange,
  onReset,
}: {
  searchTerm: string;
  activityFilter: string;
  statusFilter: string;
  viewMode: ViewMode;
  activities: string[];
  onSearchChange: (value: string) => void;
  onActivityChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onReset: () => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-4 py-3">
      <div className="grid gap-2 lg:grid-cols-[minmax(240px,1.4fr)_minmax(200px,1fr)_minmax(180px,1fr)_auto_auto] lg:items-end">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11.5px] text-[#707A89]" style={{ fontWeight: 720 }}>
            검색
          </span>
          <SearchInput value={searchTerm} onChange={onSearchChange} placeholder="이름 / 호실 / 섹션 내용" />
        </label>
        <SelectField
          label="참여 활동"
          value={activityFilter}
          options={activities}
          onChange={onActivityChange}
        />
        <SelectField
          label="상태"
          value={statusFilter}
          options={["전체", "정상", "특이사항", "오류"]}
          onChange={onStatusChange}
        />
        <div className="inline-flex h-10 self-end border border-[#D8DEE8] bg-white">
          <button
            type="button"
            onClick={() => onViewModeChange("all")}
            className={`px-3 text-[13px] transition ${
              viewMode === "all" ? "bg-[#263247] text-white" : "text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            전체
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("needs")}
            className={`border-l border-[#D8DEE8] px-3 text-[13px] transition ${
              viewMode === "needs" ? "bg-[#263247] text-white" : "text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            특이사항만
          </button>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-10 items-center justify-center gap-1.5 border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          <RotateCcw className="h-4 w-4" />
          초기화
        </button>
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

  const renderSummary = (key: SectionKey) => {
    if (!resident) return initialSectionSummaries[key];
    return resident.sections[key].summary;
  };

  const renderNotable = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].notable;
  };

  return (
    <div className="border border-[#D8DEE8] bg-[#A6C0CC] p-3">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
          <span className="block h-3 w-3 rounded-full bg-[#A6C0CC]" />
        </span>
        <p className="text-[12px] text-white" style={{ fontWeight: 720 }}>
          {facilityName}
        </p>
      </div>

      <div className="relative bg-white">
        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#3A2D17] text-[8.5px] text-[#FCE96A]" style={{ fontWeight: 720 }}>
          kakao
        </span>
        <div className="bg-[#FCE96A] px-3 py-1.5">
          <p className="text-[12px] text-[#3A2D17]" style={{ fontWeight: 720 }}>
            알림톡 도착
          </p>
        </div>
        <div className="space-y-2 px-3 py-3 text-[12px] leading-relaxed text-[#172033]">
          {isError ? (
            <p className="text-[#B94A48]">원본 자료 오류로 발송되지 않습니다.</p>
          ) : (
            <>
              <p className="text-[10.5px] text-[#7A8898]">어르신의 오늘을 전합니다</p>
              <p className="text-[15px] text-[#172033]" style={{ fontWeight: 820 }}>
                오늘 어르신 소식
              </p>
              <hr className="border-t border-[#E3E7EE]" />
              <p>
                <span style={{ fontWeight: 720 }}>보호자</span>님, 오늘{" "}
                <span style={{ fontWeight: 720 }}>{elderName}</span> 어르신의 케어 내용입니다.
              </p>
              {SECTION_KEYS.map((key) => {
                const summary = renderSummary(key);
                const notable = renderNotable(key);
                return (
                  <div key={key} className="pt-1">
                    <p className="text-[#172033]" style={{ fontWeight: 720 }}>
                      ▶ {sectionLabels[key]}
                    </p>
                    {summary ? <p className="mt-1 text-[#4E5866]">{summary}</p> : null}
                    {notable ? <p className="mt-1 text-[#A86516]">{notable}</p> : null}
                  </div>
                );
              })}
              <p className="pt-2 text-[10.5px] text-[#7A8898]">
                {facilityName} {socialWorkerLabel}
              </p>
            </>
          )}
        </div>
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
  onResidentSectionReset,
  onResidentSectionAddNotable,
}: {
  selectedResident?: UploadRow;
  notablePosition: number;
  totalNotable: number;
  onPrevNotable: () => void;
  onNextNotable: () => void;
  onResidentSectionChange: (residentId: string, key: SectionKey, field: "summary" | "notable", value: string) => void;
  onResidentSectionReset: (residentId: string, key: SectionKey) => void;
  onResidentSectionAddNotable: (residentId: string, key: SectionKey) => void;
}) {
  const isError = selectedResident?.status === "오류";
  const hasNav = totalNotable > 0;

  return (
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="h-4 w-4 shrink-0 text-[#263247]" />
          <h2 className="truncate text-[16px] text-[#172033]" style={{ fontWeight: 780 }}>
            알림톡 내용 편집
          </h2>
          {hasNav ? (
            <span className="text-[12.5px] tabular-nums text-[#687383]">
              · 특이사항 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{notablePosition || 0}</span> / {totalNotable}
            </span>
          ) : null}
        </div>
        {hasNav ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrevNotable}
              className="inline-flex h-9 items-center gap-1 border border-[#C9D1DC] bg-white px-3 text-[12.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
              style={{ fontWeight: 720 }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              이전
            </button>
            <button
              type="button"
              onClick={onNextNotable}
              className="inline-flex h-9 items-center gap-1 border border-[#263247] bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 720 }}
            >
              다음
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </header>

      <div className="flex-1 min-h-0 space-y-3 overflow-y-auto p-3">
        {!selectedResident ? (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#3F7251]" />
            <p className="text-[14px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              검토할 특이사항이 없습니다
            </p>
            <p className="text-[12.5px] leading-relaxed text-[#7A8898]">
              모든 입소자가 정상 상태입니다. 그대로 발송하시거나 표에서 다른 입소자를 직접 선택할 수 있습니다.
            </p>
          </div>
        ) : isError ? (
          <div className="border border-[#E8C8C6] bg-[#FCEEEE] p-3.5">
            <p className="text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
              {selectedResident.name}{" "}
              <span className="text-[12px] text-[#7A8898]" style={{ fontWeight: 540 }}>
                · {selectedResident.floor} {selectedResident.room}
              </span>
            </p>
            <div className="mt-2 flex items-start gap-2 text-[12.5px] leading-relaxed text-[#B94A48]">
              <CircleSlash className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                원본 자료에 오류가 있어 보호자에게 발송되지 않습니다. 문서를 다시 업로드해 주세요.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="border border-[#D8DEE8] bg-[#FAFBFC] p-3.5">
              <p className="text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                {selectedResident.name}{" "}
                <span className="text-[12px] text-[#7A8898]" style={{ fontWeight: 540 }}>
                  · {selectedResident.floor} {selectedResident.room} · {selectedResident.activityName}
                </span>
              </p>
              <div className="mt-2.5 space-y-2">
                {SECTION_KEYS.map((key) => {
                  const section = selectedResident.sections[key];
                  const hasNotable = section.notable.trim().length > 0;
                  return (
                    <details
                      key={key}
                      open={hasNotable}
                      className={`group border ${
                        hasNotable ? "border-[#E1B05A] bg-[#FFFAEC]" : "border-[#E3E7EE] bg-white"
                      }`}
                    >
                      <summary className="flex cursor-pointer items-center justify-between px-3 py-2">
                        <span className="flex items-center gap-2 text-[13px] text-[#172033]" style={{ fontWeight: 720 }}>
                          <span className="text-[#263247]">▶</span>
                          {sectionLabels[key]}
                        </span>
                        <SectionStateBadge section={section} disabled={false} />
                      </summary>
                      <div className="space-y-2 border-t border-[#E3E7EE] bg-white p-3">
                        <label className="block">
                          <span className="mb-1 block text-[11.5px] text-[#7A8898]" style={{ fontWeight: 720 }}>
                            요약
                          </span>
                          <textarea
                            value={section.summary}
                            onChange={(event) =>
                              onResidentSectionChange(
                                selectedResident.id,
                                key,
                                "summary",
                                event.target.value,
                              )
                            }
                            className="min-h-[52px] w-full resize-none border border-[#CAD3DF] bg-white p-2 text-[12.5px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
                          />
                        </label>
                        {hasNotable ? (
                          <label className="block">
                            <span className="mb-1 flex items-center justify-between gap-2 text-[11.5px] text-[#7A8898]" style={{ fontWeight: 720 }}>
                              <span>특이사항 (AI 정제)</span>
                              <button
                                type="button"
                                onClick={() => onResidentSectionReset(selectedResident.id, key)}
                                className="text-[11.5px] text-[#263247] transition hover:underline"
                              >
                                AI 다시 정제
                              </button>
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
                              className="min-h-[80px] w-full resize-none border border-[#CAD3DF] bg-white p-2 text-[12.5px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
                            />
                          </label>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onResidentSectionAddNotable(selectedResident.id, key)}
                            className="inline-flex h-8 items-center gap-1.5 border border-[#C9D1DC] bg-white px-2.5 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
                            style={{ fontWeight: 720 }}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            특이사항 추가
                          </button>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[12px] text-[#687383]" style={{ fontWeight: 720 }}>
                카카오톡 미리보기
              </p>
              <KakaoPreview resident={selectedResident} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function ResultPanel({
  filteredCount,
  selectedCount,
  pagedRows,
  selectedId,
  photoCounts,
  sortField,
  sortDirection,
  page,
  pageCount,
  bulkPhotoTargetCount,
  bulkPhotoInputRef,
  lastUpload,
  onSelectRow,
  onToggleRow,
  onSort,
  onAddPhoto,
  onPageChange,
  onBulkPhotoClick,
  onBulkPhotoChange,
  onDismissUploadToast,
}: {
  filteredCount: number;
  selectedCount: number;
  pagedRows: UploadRow[];
  selectedId?: string;
  photoCounts: Record<string, number>;
  sortField: SortField;
  sortDirection: SortDirection;
  page: number;
  pageCount: number;
  bulkPhotoTargetCount: number;
  bulkPhotoInputRef: RefObject<HTMLInputElement | null>;
  lastUpload: { count: number; total: number } | null;
  onSelectRow: (id: string) => void;
  onToggleRow: (id: string) => void;
  onSort: (field: SortField) => void;
  onAddPhoto: (id: string) => void;
  onPageChange: (page: number) => void;
  onBulkPhotoClick: () => void;
  onBulkPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDismissUploadToast: () => void;
}) {
  return (
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-4 py-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 780 }}>
            입소자별 결과
          </h2>
          <p className="text-[12.5px] text-[#687383]">
            {filteredCount}명 · 선택 {selectedCount}명
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onBulkPhotoClick}
            disabled={bulkPhotoTargetCount === 0}
            className="inline-flex h-9 items-center gap-1.5 bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 720 }}
          >
            <Camera className="h-4 w-4" />
            현재 결과 {bulkPhotoTargetCount}명에게 사진 첨부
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
      </header>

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

      <div className="flex-1 min-h-0 overflow-auto">
        {pagedRows.length > 0 ? (
          <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#EEF1F5] text-[13px] text-[#4F5968]">
              <tr>
                <th className="w-[44px] border-r border-[#D8DEE8] px-1 py-3">선택</th>
                <SortableHeader label="이름 / 호실" field="name" activeField={sortField} direction={sortDirection} onSort={onSort} />
                <th className="w-[60px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  건강
                </th>
                <th className="w-[72px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  식사·활동
                </th>
                <th className="w-[68px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  프로그램
                </th>
                <SortableHeader label="발송" field="status" activeField={sortField} direction={sortDirection} onSort={onSort} className="w-[78px]" />
                <th className="w-[68px] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  사진
                </th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((row) => {
                const photoCount = photoCounts[row.id] ?? 0;
                const isError = row.status === "오류";
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`cursor-pointer border-t border-[#E3E7EE] text-[14px] transition hover:bg-[#F7FAFE] ${
                      selectedId === row.id ? "bg-[#EEF4FF]" : "bg-white"
                    }`}
                  >
                    <td className="border-r border-[#E3E7EE] px-1 py-3.5 text-center" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleRow(row.id)}
                        aria-label={`${row.name} 선택`}
                        className={`mx-auto flex h-[20px] w-[20px] items-center justify-center border ${
                          row.selected ? "border-[#263247] bg-[#263247] text-white" : "border-[#B8C2D0] bg-white"
                        }`}
                      >
                        {row.selected ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3.5">
                      <p className="truncate text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                        {row.name}
                      </p>
                      <p className="mt-1 truncate text-[12.5px] text-[#687383]">
                        {row.floor} · {row.room} · {row.activityName}
                      </p>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-3.5 text-center">
                      <SectionCell section={row.sections.health} disabled={isError} />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-3.5 text-center">
                      <SectionCell section={row.sections.activity} disabled={isError} />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-3.5 text-center">
                      <SectionCell section={row.sections.program} disabled={isError} />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-3.5 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-1 py-3.5 text-center" onClick={(event) => event.stopPropagation()}>
                      {!isError ? (
                        <button
                          type="button"
                          onClick={() => onAddPhoto(row.id)}
                          className="mx-auto inline-flex h-7 items-center gap-1 border border-[#C9D1DC] bg-white px-1.5 text-[11.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
                          style={{ fontWeight: 720 }}
                        >
                          <Camera className="h-3 w-3" />
                          {photoCount > 0 ? `${photoCount}장` : "추가"}
                        </button>
                      ) : (
                        <span className="text-[12px] text-[#A8B1BF]">—</span>
                      )}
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
    <div className="flex items-center justify-between gap-2 border-t border-[#D8DEE8] bg-white px-4 py-2.5">
      <p className="text-[12.5px] text-[#687383]">한 페이지당 {pageSize}명</p>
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

function ActionBar({
  filteredCount,
  selectedCount,
  scheduleEnabled,
  scheduleSendTime,
  onToggleAll,
  onApproveSelected,
  onApproveAll,
}: {
  filteredCount: number;
  selectedCount: number;
  scheduleEnabled: boolean;
  scheduleSendTime: string;
  onToggleAll: () => void;
  onApproveSelected: () => void;
  onApproveAll: () => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-4 py-3 shadow-[0_-12px_28px_-22px_rgba(20,35,58,0.35)]">
      {scheduleEnabled ? (
        <div className="mb-2 flex items-start gap-2 border border-[#D7E5D8] bg-[#F1F7F2] px-3 py-2 text-[12.5px] text-[#3F7251]">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            예약 발송이 켜져 있어{" "}
            <span style={{ fontWeight: 760 }}>매일 {scheduleSendTime}</span>에 승인된 알림톡이 자동 발송됩니다.{" "}
            <a href="/admin/mypage" className="underline hover:text-[#2F6B48]">
              마이페이지
            </a>
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] text-[#687383]">
          총 {filteredCount}명 중 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{selectedCount}명 선택</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAll}
            className="h-10 border border-[#C9D1DC] bg-white px-3.5 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            전체 선택
          </button>
          <button
            type="button"
            onClick={onApproveSelected}
            disabled={selectedCount === 0}
            className="h-10 border border-[#C9D1DC] bg-[#EEF1F5] px-3.5 text-[13px] text-[#263247] transition hover:bg-[#E3E9F1] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ fontWeight: 760 }}
          >
            선택 승인
          </button>
          <button
            type="button"
            onClick={onApproveAll}
            className="h-10 border border-[#263247] bg-white px-3.5 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            전체 승인
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            {scheduleEnabled ? (
              <>
                <CalendarClock className="h-4 w-4" />
                {scheduleSendTime} 예약 발송
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                발송하기
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

export function AdminWorkflowPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<number | undefined>(undefined);
  const [stage, setStage] = useState<WorkflowStage>("idle");
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string>();
  const [searchTerm, setSearchTerm] = useState("");
  const [activityFilter, setActivityFilter] = useState("전체");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [sortField, setSortField] = useState<SortField>("updatedAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const [photoCounts, setPhotoCounts] = useState<Record<string, number>>({});
  const [lastPhotoUpload, setLastPhotoUpload] = useState<{ count: number; total: number } | null>(null);
  const [scheduleSettings] = useState(() => getScheduledSendSettings());

  useEffect(() => {
    return () => {
      if (uploadTimerRef.current) {
        window.clearInterval(uploadTimerRef.current);
      }
    };
  }, []);

  const startUpload = (nextFileName: string) => {
    if (uploadTimerRef.current) {
      window.clearInterval(uploadTimerRef.current);
    }

    setFileName(nextFileName);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setPhotoCounts({});
    setLastPhotoUpload(null);

    let nextProgress = 8;
    uploadTimerRef.current = window.setInterval(() => {
      nextProgress = Math.min(100, nextProgress + 14);
      setProgress(nextProgress);

      if (nextProgress >= 100) {
        window.clearInterval(uploadTimerRef.current);
        window.setTimeout(() => {
          const nextRows = createUploadRows();
          setRows(nextRows);
          const firstNotable = nextRows.find((row) => row.status === "특이사항");
          setSelectedId(firstNotable?.id);
          setStage("results");
        }, 320);
      }
    }, 280);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    startUpload(file.name);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    startUpload(file?.name ?? "업로드_문서.xlsx");
  };

  const handleReupload = () => {
    if (uploadTimerRef.current) {
      window.clearInterval(uploadTimerRef.current);
    }
    setStage("idle");
    setProgress(0);
    setFileName(undefined);
    setRows([]);
    setSelectedId(undefined);
    setPhotoCounts({});
    setLastPhotoUpload(null);
    setPage(1);
    setSearchTerm("");
    setActivityFilter("전체");
    setStatusFilter("전체");
    setViewMode("all");
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setActivityFilter("전체");
    setStatusFilter("전체");
    setSortField("updatedAt");
    setSortDirection("desc");
    setViewMode("all");
    setPage(1);
  };

  const selectedCount = rows.filter((row) => row.selected).length;

  const activities = useMemo(
    () => ["전체", ...Array.from(new Set(rows.map((row) => row.activityName)))],
    [rows],
  );
  const selectedRow = rows.find((row) => row.id === selectedId);
  const normalCount = rows.filter((row) => row.status === "정상").length;
  const notableCount = rows.filter((row) => row.status === "특이사항").length;
  const errorCount = rows.filter((row) => row.status === "오류").length;

  const filteredRows = useMemo(() => {
    if (stage !== "results") return [];

    const search = searchTerm.trim().toLowerCase();
    const result = rows.filter((row) => {
      const sectionTexts = SECTION_KEYS.flatMap((key) => [
        row.sections[key].summary,
        row.sections[key].notable,
      ]);
      const matchesSearch =
        !search ||
        [row.name, row.room, row.floor, row.activityName, row.status, ...sectionTexts]
          .join(" ")
          .toLowerCase()
          .includes(search);
      const matchesActivity = activityFilter === "전체" || row.activityName === activityFilter;
      const matchesStatus = statusFilter === "전체" || row.status === statusFilter;
      const matchesView = viewMode === "all" || row.status === "특이사항";

      return matchesSearch && matchesActivity && matchesStatus && matchesView;
    });

    const statusOrder: Record<ReviewStatus, number> = { 정상: 0, 특이사항: 1, 오류: 2 };
    const getSortValue = (row: UploadRow) => {
      if (sortField === "name") return `${row.name} ${row.room}`;
      if (sortField === "activity") return row.activityName;
      if (sortField === "status") return statusOrder[row.status];
      return row.updatedAt;
    };

    return result.sort((a, b) => {
      const aValue = getSortValue(a);
      const bValue = getSortValue(b);
      const compared =
        typeof aValue === "number" && typeof bValue === "number"
          ? aValue - bValue
          : String(aValue).localeCompare(String(bValue), "ko");
      return sortDirection === "asc" ? compared : compared * -1;
    });
  }, [
    activityFilter,
    rows,
    searchTerm,
    sortDirection,
    sortField,
    stage,
    statusFilter,
    viewMode,
  ]);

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
            [key]: {
              ...section,
              [field]: value,
            },
          },
        };
      }),
    );
  };

  const resetRowSectionNotable = (residentId: string, key: SectionKey) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== residentId) return row;
        const section = row.sections[key];
        return {
          ...row,
          sections: {
            ...row.sections,
            [key]: {
              ...section,
              notable: pickAiNotable(key, residentId),
            },
          },
        };
      }),
    );
  };

  const addRowSectionNotable = (residentId: string, key: SectionKey) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== residentId) return row;
        const section = row.sections[key];
        if (section.notable.trim().length > 0) return row;
        return {
          ...row,
          status: "특이사항",
          sections: {
            ...row.sections,
            [key]: {
              ...section,
              notable: pickAiNotable(key, residentId),
            },
          },
        };
      }),
    );
  };

  const selectRow = (id: string) => {
    setSelectedId(id);
  };

  const notableIds = useMemo(
    () => rows.filter((row) => row.status === "특이사항").map((row) => row.id),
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

  const toggleRow = (id: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, selected: !row.selected } : row)));
  };

  const toggleAll = () => {
    const shouldSelect = selectedCount === 0;
    setRows((current) =>
      current.map((row) => (row.status === "오류" ? row : { ...row, selected: shouldSelect })),
    );
  };

  const approveSelected = () => {
    setRows((current) =>
      current.map((row) =>
        row.selected ? { ...row, status: "정상", selected: false } : row,
      ),
    );
  };

  const approveAll = () => {
    setRows((current) =>
      current.map((row) =>
        row.status === "오류" ? row : { ...row, status: "정상", selected: false },
      ),
    );
  };

  const handleAddPhoto = (id: string) => {
    setPhotoCounts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    setLastPhotoUpload({ count: 1, total: 1 });
  };

  const handleBulkPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const fileCount = files.length;
    const targetIds = filteredRows.filter((row) => row.status !== "오류").map((row) => row.id);
    if (targetIds.length === 0) {
      event.target.value = "";
      return;
    }

    setPhotoCounts((current) => {
      const next = { ...current };
      targetIds.forEach((id) => {
        next[id] = (next[id] ?? 0) + fileCount;
      });
      return next;
    });
    setLastPhotoUpload({ count: fileCount, total: targetIds.length });
    event.target.value = "";
  };

  const bulkPhotoTargetCount = filteredRows.filter((row) => row.status !== "오류").length;

  const subtitle =
    stage === "idle"
      ? "돌봄 기록 문서를 업로드하면 AI가 건강·간호 / 식사·신체활동 / 프로그램 세 영역으로 나누어 보호자용 문구를 정제합니다."
      : stage === "loading"
        ? "AI가 업로드된 문서를 분석하고 있습니다. 완료되면 입소자별 결과가 표시됩니다."
        : "섹션별 요약과 특이사항을 검토한 뒤 보호자에게 발송하세요.";

  return (
    <div className="min-h-screen bg-white text-[#172033]">
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex flex-1 min-w-0 flex-col">
          <div className="mx-auto w-full max-w-[1720px] flex-1 px-5 py-6 sm:px-8 lg:py-8">
            <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0">
                <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
                  알림톡 발송
                </h1>
                <p className="mt-1 text-[13px] text-[#677180]">{subtitle}</p>
              </div>
              {stage === "results" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-1.5 text-[12px] text-[#4E5866]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6B48]" />
                    <span className="truncate max-w-[260px] text-[#172033]" style={{ fontWeight: 720 }}>
                      {fileName ?? "업로드된 문서"}
                    </span>
                    <span className="text-[#C8CFD8]">·</span>
                    <span>총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{rows.length}명</span></span>
                    {notableCount > 0 ? (
                      <>
                        <span className="text-[#C8CFD8]">·</span>
                        <span className="text-[#A86516]">특이사항 {notableCount}건</span>
                      </>
                    ) : null}
                    {errorCount > 0 ? (
                      <>
                        <span className="text-[#C8CFD8]">·</span>
                        <span className="text-[#B94A48]">오류 {errorCount}건</span>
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

            <div className="mt-5">
            {stage === "idle" ? (
              <div className="flex justify-center">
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
              <div className="flex justify-center">
                <div className="w-full max-w-[760px]">
                  <LoadingStage fileName={fileName} progress={progress} />
                </div>
              </div>
            ) : null}

            {stage === "results" ? (
              <div className="flex flex-col gap-3">
                <FilterBar
                  searchTerm={searchTerm}
                  activityFilter={activityFilter}
                  statusFilter={statusFilter}
                  viewMode={viewMode}
                  activities={activities}
                  onSearchChange={(value) => {
                    setSearchTerm(value);
                    setPage(1);
                  }}
                  onActivityChange={(value) => {
                    setActivityFilter(value);
                    setPage(1);
                  }}
                  onStatusChange={(value) => {
                    setStatusFilter(value);
                    setPage(1);
                  }}
                  onViewModeChange={(mode) => {
                    setViewMode(mode);
                    setPage(1);
                  }}
                  onReset={handleResetFilters}
                />

                <div className="grid gap-3 h-[calc(100vh-280px)] min-h-[640px] lg:grid-cols-[minmax(360px,1fr)_minmax(640px,800px)]">
                  <ResultPanel
                    filteredCount={filteredRows.length}
                    selectedCount={selectedCount}
                    pagedRows={pagedRows}
                    selectedId={selectedId}
                    photoCounts={photoCounts}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    page={currentPage}
                    pageCount={pageCount}
                    bulkPhotoTargetCount={bulkPhotoTargetCount}
                    bulkPhotoInputRef={bulkPhotoInputRef}
                    lastUpload={lastPhotoUpload}
                    onSelectRow={selectRow}
                    onToggleRow={toggleRow}
                    onSort={updateSort}
                    onAddPhoto={handleAddPhoto}
                    onPageChange={setPage}
                    onBulkPhotoClick={() => bulkPhotoInputRef.current?.click()}
                    onBulkPhotoChange={handleBulkPhotoChange}
                    onDismissUploadToast={() => setLastPhotoUpload(null)}
                  />

                  <SectionEditorPanel
                    selectedResident={selectedRow}
                    notablePosition={notablePosition}
                    totalNotable={totalNotable}
                    onPrevNotable={goToPrevNotable}
                    onNextNotable={goToNextNotable}
                    onResidentSectionChange={updateRowSection}
                    onResidentSectionReset={resetRowSectionNotable}
                    onResidentSectionAddNotable={addRowSectionNotable}
                  />
                </div>

                <ActionBar
                  filteredCount={filteredRows.length}
                  selectedCount={selectedCount}
                  scheduleEnabled={scheduleSettings.enabled}
                  scheduleSendTime={scheduleSettings.sendTime}
                  onToggleAll={toggleAll}
                  onApproveSelected={approveSelected}
                  onApproveAll={approveAll}
                />
              </div>
            ) : null}
            </div>
          </div>

          <footer className="border-t border-[#D8DEE8] bg-white">
            <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
              <span>© 2026 한결 관리자 포털.</span>
              <span>운영 지원: pyokyungbo@gmail.com</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
