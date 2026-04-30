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
  FileSpreadsheet,
  FolderKanban,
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

type ReviewStatus = "정상" | "확인 필요" | "오류";
type DocumentType = "케어기록" | "프로그램" | "상담일지" | "가정통신문";
type SortField =
  | "name"
  | "group"
  | "care"
  | "program"
  | "consultation"
  | "status"
  | "greeting"
  | "updatedAt";
type SortDirection = "asc" | "desc";
type ViewMode = "all" | "needs";
type WorkflowStage = "idle" | "loading" | "results";

type UploadRow = {
  id: string;
  name: string;
  room: string;
  floor: string;
  documentName: string;
  documents: Array<{
    type: DocumentType;
    date: string;
    fileName: string;
  }>;
  documentType: DocumentType;
  activity: string;
  groupId: string;
  groupTitle: string;
  care: string;
  program: string;
  consultation: string;
  status: ReviewStatus;
  memo: string;
  personalGreeting?: string;
  updatedAt: string;
  selected: boolean;
};

type DraftGroupSummary = {
  id: string;
  title: string;
  count: number;
  residents: string[];
  message: string;
  status: string;
};

const pageSize = 8;

const residentSeed = [
  ["김영숙", "3층", "301호", "정상", "2026.04.28 10:31"],
  ["김옥자", "2층", "207호", "확인 필요", "2026.04.28 10:18"],
  ["박영수", "3층", "318호", "오류", "2026.04.28 10:02"],
  ["최말순", "4층", "405호", "확인 필요", "2026.04.28 09:46"],
  ["이순례", "2층", "214호", "정상", "2026.04.28 09:31"],
  ["정복례", "치매안심", "A-12", "정상", "2026.04.28 09:15"],
  ["강태순", "2층", "203호", "확인 필요", "2026.04.27 17:55"],
  ["문정호", "2층", "206호", "오류", "2026.04.27 17:21"],
  ["송미자", "3층", "312호", "확인 필요", "2026.04.27 16:48"],
  ["오길자", "3층", "307호", "정상", "2026.04.27 16:12"],
  ["서기철", "2층", "201호", "정상", "2026.04.27 15:40"],
  ["윤말례", "3층", "317호", "확인 필요", "2026.04.27 15:06"],
  ["배순자", "2층", "209호", "정상", "2026.04.27 14:45"],
  ["정순희", "4층", "402호", "확인 필요", "2026.04.27 14:11"],
  ["고순자", "4층", "405호", "정상", "2026.04.27 13:42"],
  ["이만복", "4층", "408호", "정상", "2026.04.27 13:08"],
  ["조명자", "4층", "411호", "오류", "2026.04.26 17:34"],
  ["허분자", "4층", "416호", "정상", "2026.04.26 16:58"],
  ["한정희", "2층", "202호", "정상", "2026.04.26 16:22"],
  ["전말례", "3층", "315호", "확인 필요", "2026.04.26 15:50"],
  ["나금순", "3층", "308호", "정상", "2026.04.26 15:13"],
  ["유정자", "4층", "418호", "정상", "2026.04.26 14:51"],
  ["민경자", "3층", "310호", "확인 필요", "2026.04.26 14:15"],
  ["심복순", "2층", "212호", "정상", "2026.04.26 13:48"],
  ["홍길례", "4층", "420호", "오류", "2026.04.25 17:41"],
  ["권영자", "3층", "319호", "정상", "2026.04.25 17:08"],
  ["장춘자", "2층", "215호", "확인 필요", "2026.04.25 16:37"],
  ["남기순", "치매안심", "A-08", "정상", "2026.04.25 16:05"],
  ["임복례", "4층", "409호", "정상", "2026.04.25 15:34"],
  ["차경자", "3층", "304호", "확인 필요", "2026.04.25 14:58"],
  ["신말자", "2층", "218호", "정상", "2026.04.25 14:22"],
  ["백영수", "4층", "414호", "오류", "2026.04.25 13:51"],
  ["마순옥", "3층", "303호", "정상", "2026.04.24 17:10"],
  ["노정례", "2층", "220호", "확인 필요", "2026.04.24 16:43"],
  ["곽정자", "3층", "321호", "정상", "2026.04.24 16:08"],
  ["양귀례", "4층", "417호", "정상", "2026.04.24 15:29"],
] as const;

const documentTypes: DocumentType[] = ["케어기록", "프로그램", "상담일지", "가정통신문"];

const statusClass: Record<ReviewStatus, string> = {
  정상: "bg-[#E9F1EC] text-[#2F6B48]",
  "확인 필요": "bg-[#FFF2DA] text-[#A86516]",
  오류: "bg-[#FFECEC] text-[#B94A48]",
};

const activityNames = ["원예 활동", "미술 프로그램", "음악 감상", "인지 놀이", "오전 체조", "산책"];

const groupDefinitions = {
  common: {
    id: "common",
    title: "정상 공통 안부 그룹",
    message: "오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한 하루를 보내셨습니다.",
    status: "일괄 승인 가능",
  },
  meal: {
    id: "meal",
    title: "식사량 확인 그룹",
    message: "식사량이 평소보다 적어 직원이 컨디션을 살피고 있습니다. 저녁에는 무리 없이 식사하셨습니다.",
    status: "문구 확인",
  },
  consult: {
    id: "consult",
    title: "상담/보호자 문의 그룹",
    message: "보호자님께 공유 가능한 상담 내용인지 확인한 뒤 상세페이지 노출 여부를 선택해 주세요.",
    status: "수동 검토",
  },
  error: {
    id: "error",
    title: "자료 오류 확인 그룹",
    message: "원본 문서의 필수 항목이 누락되어 담당자 확인 후 발송 대상에 포함됩니다.",
    status: "원본 확인",
  },
} as const;

const extractionStats = [
  { label: "매칭", value: "36", icon: UsersRound, tone: "bg-[#EEF1F5] text-[#263247]" },
  { label: "그룹", value: "4", icon: FolderKanban, tone: "bg-[#E9F1EC] text-[#2F6B48]" },
  { label: "활동", value: "6", icon: Sparkles, tone: "bg-[#EEF1F5] text-[#4E5866]" },
  { label: "확인 필요", value: "13", icon: AlertTriangle, tone: "bg-[#FFF2DA] text-[#A86516]" },
];

const loadingSteps = [
  { threshold: 25, label: "파일 검증", desc: "엑셀 형식과 필수 컬럼을 확인합니다." },
  { threshold: 55, label: "입소자 매칭", desc: "이름·호실 기준으로 입소자를 연결합니다." },
  { threshold: 85, label: "AI 정제", desc: "보호자에게 보낼 문구로 자연스럽게 다듬습니다." },
  { threshold: 100, label: "그룹 분류", desc: "상태·활동에 따라 자동 그룹을 구성합니다." },
] as const;

function createUploadRows(): UploadRow[] {
  return residentSeed.map(([name, floor, room, status, updatedAt], index) => {
    const documentType = documentTypes[index % documentTypes.length];
    const activity = activityNames[index % activityNames.length];
    const group =
      status === "오류"
        ? groupDefinitions.error
        : status === "정상"
          ? groupDefinitions.common
          : index % 2 === 0
            ? groupDefinitions.consult
            : groupDefinitions.meal;
    return {
      id: `upload-row-${index + 1}`,
      name,
      room,
      floor,
      documentName: `${documentType}_${name}_${updatedAt.slice(0, 10)}.xlsx`,
      documents: [
        {
          type: "케어기록",
          date: updatedAt.slice(0, 10),
          fileName: `케어기록_${name}_${updatedAt.slice(0, 10)}.xlsx`,
        },
        {
          type: "프로그램",
          date: updatedAt.slice(0, 10),
          fileName: `프로그램_${name}_${updatedAt.slice(0, 10)}.xlsx`,
        },
        ...(index % 3 === 0
          ? [
              {
                type: "상담일지" as DocumentType,
                date: updatedAt.slice(0, 10),
                fileName: `상담일지_${name}_${updatedAt.slice(0, 10)}.xlsx`,
              },
            ]
          : []),
      ],
      documentType,
      activity,
      groupId: group.id,
      groupTitle: group.title,
      care:
        status === "오류"
          ? "필수 컬럼 누락"
          : status === "확인 필요"
            ? "식사량/복약 기록 확인"
            : "식사 양호 / 활력 정상",
      program: `${activity} 참여`,
      consultation:
        status === "정상"
          ? "특이사항 없음"
          : status === "오류"
            ? "보호자 연결 누락"
            : "문구 검토 필요",
      status: status as ReviewStatus,
      memo:
        status === "정상"
          ? "승인 가능"
          : status === "오류"
            ? "원본 문서 재확인"
            : "담당자 확인 후 승인",
      updatedAt,
      selected: false,
    };
  });
}

function buildDraftGroups(rows: UploadRow[], groupGreetings: Record<string, string>): DraftGroupSummary[] {
  return Object.values(groupDefinitions)
    .map((group) => {
      const residents = rows.filter((row) => row.groupId === group.id).map((row) => row.name);
      return {
        id: group.id,
        title: group.title,
        count: residents.length,
        residents,
        message: groupGreetings[group.id] ?? group.message,
        status: group.status,
      };
    })
    .filter((group) => group.count > 0);
}

function createInitialGroupGreetings() {
  return Object.fromEntries(Object.values(groupDefinitions).map((group) => [group.id, group.message]));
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
      <span className="mb-1 block text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full appearance-none border border-[#CAD3DF] bg-white px-2.5 text-[12.5px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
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
    <span className={`inline-flex min-w-[70px] justify-center px-2 py-0.5 text-[11.5px] ${statusClass[status]}`}>
      {status}
    </span>
  );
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
    <label className="flex h-9 items-center border border-[#CAD3DF] bg-white px-2.5 transition focus-within:border-[#586A91] focus-within:ring-2 focus-within:ring-[#586A91]/12">
      <Search className="h-3.5 w-3.5 text-[#7890A8]" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-[12.5px] text-[#14233A] outline-none placeholder:text-[#8B98A8]"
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
}: {
  label: string;
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
}) {
  const active = activeField === field;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;

  return (
    <th className="border-r border-[#D8DEE8] px-3 py-2.5">
      <button
        type="button"
        onClick={() => onSort(field)}
        className="flex w-full items-center justify-between gap-1.5 text-left text-[#4F5968] transition hover:text-[#172033]"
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
          <p className="mx-auto max-w-[520px] text-[14px] leading-relaxed text-[#596371]">
            엑셀 또는 PDF 파일을 끌어다 놓거나 아래 버튼을 눌러 선택하면, AI가 입소자별 추출 결과와 자동 그룹을 생성합니다.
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
          { step: "2", title: "AI 분석", desc: "입소자별로 케어 기록을 정제합니다." },
          { step: "3", title: "검토 후 발송", desc: "그룹·인사말을 확인하고 발송합니다." },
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
  needsCount,
  onReupload,
}: {
  fileName?: string;
  totalCount: number;
  needsCount: number;
  onReupload: () => void;
}) {
  return (
    <section className="flex flex-wrap items-center gap-3 border border-[#D8DEE8] bg-white px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#E9F1EC] text-[#2F6B48]">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] text-[#172033]" style={{ fontWeight: 760 }}>
            {fileName ?? "업로드된 문서"}
          </p>
          <p className="text-[11.5px] text-[#687383]">
            총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{totalCount}명</span>
            {" · "}
            {needsCount > 0 ? (
              <span className="text-[#A86516]">확인 필요 {needsCount}건</span>
            ) : (
              <span className="text-[#3F7251]">전체 정상</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {extractionStats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-2 border border-[#E3E7EE] bg-[#FAFBFC] px-2.5 py-1"
          >
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center ${stat.tone}`}>
              <stat.icon className="h-3.5 w-3.5" />
            </span>
            <div className="leading-tight">
              <p className="text-[10.5px] text-[#687383]">{stat.label}</p>
              <p className="text-[14px] text-[#172033]" style={{ fontWeight: 800 }}>
                {stat.value}
              </p>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={onReupload}
          className="inline-flex h-9 items-center justify-center gap-1.5 border border-[#C9D1DC] bg-white px-3 text-[12.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          <UploadCloud className="h-3.5 w-3.5" />
          다시 업로드
        </button>
      </div>
    </section>
  );
}

function FilterBar({
  searchTerm,
  floorFilter,
  roomFilter,
  statusFilter,
  documentTypeFilter,
  activityFilter,
  groupFilter,
  viewMode,
  floors,
  rooms,
  activities,
  draftGroups,
  onSearchChange,
  onFloorChange,
  onRoomChange,
  onStatusChange,
  onDocumentTypeChange,
  onActivityChange,
  onGroupChange,
  onViewModeChange,
  onReset,
}: {
  searchTerm: string;
  floorFilter: string;
  roomFilter: string;
  statusFilter: string;
  documentTypeFilter: string;
  activityFilter: string;
  groupFilter: string;
  viewMode: ViewMode;
  floors: string[];
  rooms: string[];
  activities: string[];
  draftGroups: DraftGroupSummary[];
  onSearchChange: (value: string) => void;
  onFloorChange: (value: string) => void;
  onRoomChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onDocumentTypeChange: (value: string) => void;
  onActivityChange: (value: string) => void;
  onGroupChange: (value: string) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onReset: () => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white p-3">
      <div className="grid gap-2 lg:grid-cols-[minmax(200px,1.4fr)_repeat(6,minmax(0,1fr))_auto_auto] lg:items-end">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
            검색
          </span>
          <SearchInput value={searchTerm} onChange={onSearchChange} placeholder="이름 / 호실 / 인사말" />
        </label>
        <SelectField label="층" value={floorFilter} options={floors} onChange={onFloorChange} />
        <SelectField label="호실" value={roomFilter} options={rooms} onChange={onRoomChange} />
        <SelectField
          label="상태"
          value={statusFilter}
          options={["전체", "정상", "확인 필요", "오류"]}
          onChange={onStatusChange}
        />
        <SelectField
          label="문서 유형"
          value={documentTypeFilter}
          options={["전체", ...documentTypes]}
          onChange={onDocumentTypeChange}
        />
        <SelectField label="활동" value={activityFilter} options={activities} onChange={onActivityChange} />
        <SelectField
          label="자동 그룹"
          value={groupFilter}
          options={["전체", ...draftGroups.map((group) => ({ value: group.id, label: group.title }))]}
          onChange={onGroupChange}
        />
        <div className="inline-flex h-9 self-end border border-[#D8DEE8] bg-white">
          <button
            type="button"
            onClick={() => onViewModeChange("all")}
            className={`px-3 text-[12px] transition ${
              viewMode === "all" ? "bg-[#263247] text-white" : "text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            전체
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("needs")}
            className={`border-l border-[#D8DEE8] px-3 text-[12px] transition ${
              viewMode === "needs" ? "bg-[#263247] text-white" : "text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            확인 필요
          </button>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center justify-center gap-1.5 border border-[#C9D1DC] bg-white px-3 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          초기화
        </button>
      </div>
    </section>
  );
}

function GreetingPanel({
  groups,
  selectedGroupId,
  selectedResident,
  groupGreetings,
  onSelectGroup,
  onGreetingChange,
  onPersonalGreetingChange,
  onPersonalGreetingReset,
}: {
  groups: DraftGroupSummary[];
  selectedGroupId: string;
  selectedResident?: UploadRow;
  groupGreetings: Record<string, string>;
  onSelectGroup: (groupId: string) => void;
  onGreetingChange: (groupId: string, value: string) => void;
  onPersonalGreetingChange: (residentId: string, value: string) => void;
  onPersonalGreetingReset: (residentId: string) => void;
}) {
  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0];
  const residentGroup = selectedResident
    ? groups.find((group) => group.id === selectedResident.groupId)
    : undefined;
  const residentDefaultGreeting = selectedResident
    ? groupGreetings[selectedResident.groupId] ?? residentGroup?.message ?? ""
    : "";
  const residentGreeting = selectedResident?.personalGreeting ?? residentDefaultGreeting;
  const hasPersonalGreeting = selectedResident?.personalGreeting !== undefined;

  if (!selectedGroup) return null;

  const previewText =
    selectedResident?.personalGreeting ??
    groupGreetings[selectedGroup.id] ??
    selectedGroup.message;

  return (
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white">
      <header className="flex items-center gap-2 border-b border-[#E3E7EE] bg-[#FAFBFC] px-3 py-2">
        <MessageCircle className="h-4 w-4 text-[#263247]" />
        <h2 className="text-[13.5px] text-[#172033]" style={{ fontWeight: 780 }}>
          그룹별 인사말
        </h2>
      </header>

      <div className="flex-1 min-h-0 space-y-3 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-1.5">
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => onSelectGroup(group.id)}
              className={`border px-2.5 py-1.5 text-left transition ${
                selectedGroup.id === group.id
                  ? "border-[#263247] bg-[#EEF1F5]"
                  : "border-[#D8DEE8] bg-[#FAFBFC] hover:bg-white"
              }`}
            >
              <span className="block truncate text-[12px] text-[#172033]" style={{ fontWeight: 760 }}>
                {group.title}
              </span>
              <span className="mt-0.5 block text-[11px] text-[#687383]">
                {group.count}명 · {group.status}
              </span>
            </button>
          ))}
        </div>

        <label className="block">
          <span className="mb-1 block text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
            {selectedGroup.title} 공통 인사말
          </span>
          <textarea
            value={groupGreetings[selectedGroup.id] ?? selectedGroup.message}
            onChange={(event) => onGreetingChange(selectedGroup.id, event.target.value)}
            className="min-h-[88px] w-full resize-none border border-[#CAD3DF] bg-white p-2.5 text-[12.5px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
          />
          <p className="mt-1 text-[11px] text-[#7A8898]">
            개인 인사말이 없는 {selectedGroup.count}명에게 공통 적용됩니다.
          </p>
        </label>

        <label className="block">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
              {selectedResident ? `${selectedResident.name} 개인 인사말` : "개인 인사말"}
            </span>
            {selectedResident ? (
              <button
                type="button"
                onClick={() => onPersonalGreetingReset(selectedResident.id)}
                disabled={!hasPersonalGreeting}
                className="text-[11px] text-[#263247] transition hover:underline disabled:text-[#A8B1BF] disabled:hover:no-underline"
                style={{ fontWeight: 720 }}
              >
                기본값 사용
              </button>
            ) : null}
          </span>
          <textarea
            value={residentGreeting}
            onChange={(event) => {
              if (!selectedResident) return;
              onPersonalGreetingChange(selectedResident.id, event.target.value);
            }}
            disabled={!selectedResident}
            className="mt-1 min-h-[72px] w-full resize-none border border-[#CAD3DF] bg-white p-2.5 text-[12.5px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12 disabled:bg-[#F4F6F8] disabled:text-[#8B98A8]"
          />
          <p className="mt-1 text-[11px] text-[#7A8898]">
            {selectedResident
              ? hasPersonalGreeting
                ? "이 입소자에게만 적용됩니다."
                : "결과 표에서 행을 누르면 활성화됩니다."
              : "결과 표에서 입소자를 선택하면 수정할 수 있습니다."}
          </p>
        </label>

        <div className="border border-[#D8DEE8] bg-[#FFF4C7] p-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#263247] text-white">
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-[11.5px] text-[#172033]" style={{ fontWeight: 800 }}>
                한결요양원 알림
              </p>
              <p className="text-[10px] text-[#766B3C]">보호자 카카오톡 미리보기</p>
            </div>
          </div>
          <div className="mt-2 bg-white p-2.5">
            <p className="text-[11.5px] text-[#172033]" style={{ fontWeight: 760 }}>
              {selectedResident ? `${selectedResident.name} 보호자님` : selectedGroup.title}
            </p>
            <p className="mt-1.5 line-clamp-5 text-[11.5px] leading-relaxed text-[#4E5866]">
              {previewText}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResultPanel({
  filteredCount,
  selectedCount,
  pagedRows,
  selectedId,
  groupGreetings,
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
  groupGreetings: Record<string, string>;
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
    <section className="flex min-h-0 flex-col border border-[#D8DEE8] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E7EE] bg-[#FAFBFC] px-3 py-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[13.5px] text-[#172033]" style={{ fontWeight: 780 }}>
            입소자별 결과
          </h2>
          <p className="text-[11.5px] text-[#687383]">
            {filteredCount}명 · 선택 {selectedCount}명
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onBulkPhotoClick}
            disabled={bulkPhotoTargetCount === 0}
            className="inline-flex h-8 items-center gap-1.5 bg-[#263247] px-2.5 text-[11.5px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 720 }}
          >
            <Camera className="h-3.5 w-3.5" />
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
        <div className="flex items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#EEF1F5] px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#263247]" />
            <p className="text-[11.5px] text-[#263247]">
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
          <table className="w-full min-w-[1100px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#EEF1F5] text-[11.5px] text-[#4F5968]">
              <tr>
                <th className="w-[44px] border-r border-[#D8DEE8] px-3 py-2.5">선택</th>
                <SortableHeader label="이름 / 호실" field="name" activeField={sortField} direction={sortDirection} onSort={onSort} />
                <SortableHeader label="자동 그룹" field="group" activeField={sortField} direction={sortDirection} onSort={onSort} />
                <th className="border-r border-[#D8DEE8] px-3 py-2.5 text-[#4F5968]" style={{ fontWeight: 760 }}>
                  추출 내용
                </th>
                <SortableHeader label="상태" field="status" activeField={sortField} direction={sortDirection} onSort={onSort} />
                <SortableHeader label="인사말" field="greeting" activeField={sortField} direction={sortDirection} onSort={onSort} />
                <th className="px-3 py-2.5 text-[#4F5968]" style={{ fontWeight: 760 }}>
                  사진
                </th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((row) => {
                const photoCount = photoCounts[row.id] ?? 0;
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`cursor-pointer border-t border-[#E3E7EE] text-[12.5px] transition hover:bg-[#F7FAFE] ${
                      selectedId === row.id ? "bg-[#EEF4FF]" : "bg-white"
                    }`}
                  >
                    <td className="border-r border-[#E3E7EE] px-3 py-2" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleRow(row.id)}
                        aria-label={`${row.name} 선택`}
                        className={`flex h-4 w-4 items-center justify-center border ${
                          row.selected ? "border-[#263247] bg-[#263247] text-white" : "border-[#B8C2D0] bg-white"
                        }`}
                      >
                        {row.selected ? <Check className="h-3 w-3" /> : null}
                      </button>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2">
                      <p className="text-[#172033]" style={{ fontWeight: 760 }}>
                        {row.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#687383]">
                        {row.floor} · {row.room}
                      </p>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2">
                      <p className="text-[12px] text-[#172033]" style={{ fontWeight: 720 }}>
                        {row.groupTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#687383]">{row.activity}</p>
                    </td>
                    <td className="max-w-[300px] border-r border-[#E3E7EE] px-3 py-2 text-[12px] text-[#303A49]">
                      <p>
                        <span className="text-[10.5px] text-[#7A8898]">케어 </span>
                        {row.care}
                      </p>
                      <p className="mt-0.5">
                        <span className="text-[10.5px] text-[#7A8898]">활동 </span>
                        {row.program}
                      </p>
                      <p className="mt-0.5">
                        <span className="text-[10.5px] text-[#7A8898]">상담 </span>
                        {row.consultation}
                      </p>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="max-w-[240px] border-r border-[#E3E7EE] px-3 py-2 text-[12px] text-[#4E5866]">
                      <p className="line-clamp-3">{row.personalGreeting ?? groupGreetings[row.groupId]}</p>
                    </td>
                    <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onAddPhoto(row.id)}
                        className="inline-flex h-8 items-center gap-1 border border-[#C9D1DC] bg-white px-2 text-[11.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
                        style={{ fontWeight: 720 }}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        {photoCount > 0 ? `${photoCount}장` : "추가"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-center text-[13px] text-[#687383]">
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
    <div className="flex items-center justify-between gap-2 border-t border-[#D8DEE8] bg-white px-3 py-2">
      <p className="text-[11.5px] text-[#687383]">한 페이지당 {pageSize}명</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-7 w-7 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={`h-7 w-7 border text-[11.5px] ${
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
          className="flex h-7 w-7 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-3.5 w-3.5" />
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
    <section className="border border-[#D8DEE8] bg-white px-3 py-2 shadow-[0_-12px_28px_-22px_rgba(20,35,58,0.35)]">
      {scheduleEnabled ? (
        <div className="mb-1.5 flex items-start gap-2 border border-[#D7E5D8] bg-[#F1F7F2] px-2.5 py-1.5 text-[11.5px] text-[#3F7251]">
          <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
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
        <div className="text-[12px] text-[#687383]">
          총 {filteredCount}명 중 <span className="text-[#172033]">{selectedCount}명 선택</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAll}
            className="h-9 border border-[#C9D1DC] bg-white px-3 text-[12.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            전체 선택
          </button>
          <button
            type="button"
            onClick={onApproveSelected}
            disabled={selectedCount === 0}
            className="h-9 border border-[#C9D1DC] bg-[#EEF1F5] px-3 text-[12.5px] text-[#263247] transition hover:bg-[#E3E9F1] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ fontWeight: 760 }}
          >
            선택 승인
          </button>
          <button
            type="button"
            onClick={onApproveAll}
            className="h-9 border border-[#263247] bg-white px-3 text-[12.5px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            전체 승인
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 bg-[#263247] px-4 text-[12.5px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            {scheduleEnabled ? (
              <>
                <CalendarClock className="h-3.5 w-3.5" />
                {scheduleSendTime} 예약 발송
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                발송하기
                <ArrowRight className="h-3.5 w-3.5" />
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
  const [floorFilter, setFloorFilter] = useState("전체");
  const [roomFilter, setRoomFilter] = useState("전체");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [documentTypeFilter, setDocumentTypeFilter] = useState("전체");
  const [activityFilter, setActivityFilter] = useState("전체");
  const [groupFilter, setGroupFilter] = useState("전체");
  const [selectedGroupId, setSelectedGroupId] = useState("common");
  const [groupGreetings, setGroupGreetings] = useState<Record<string, string>>(createInitialGroupGreetings);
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
          setSelectedId(nextRows[0]?.id);
          setSelectedGroupId(nextRows[0]?.groupId ?? "common");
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
    setFloorFilter("전체");
    setRoomFilter("전체");
    setStatusFilter("전체");
    setDocumentTypeFilter("전체");
    setActivityFilter("전체");
    setGroupFilter("전체");
    setViewMode("all");
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setFloorFilter("전체");
    setRoomFilter("전체");
    setStatusFilter("전체");
    setDocumentTypeFilter("전체");
    setActivityFilter("전체");
    setGroupFilter("전체");
    setSortField("updatedAt");
    setSortDirection("desc");
    setViewMode("all");
    setPage(1);
  };

  const selectedCount = rows.filter((row) => row.selected).length;

  const floors = useMemo(() => ["전체", ...Array.from(new Set(rows.map((row) => row.floor)))], [rows]);
  const rooms = useMemo(() => ["전체", ...Array.from(new Set(rows.map((row) => row.room)))], [rows]);
  const activities = useMemo(() => ["전체", ...Array.from(new Set(rows.map((row) => row.activity)))], [rows]);
  const draftGroups = useMemo(
    () => (stage === "results" ? buildDraftGroups(rows, groupGreetings) : []),
    [groupGreetings, rows, stage],
  );
  const selectedGroup = draftGroups.find((group) => group.id === selectedGroupId) ?? draftGroups[0];
  const selectedRow = rows.find((row) => row.id === selectedId);
  const needsCount = rows.filter((row) => row.status !== "정상").length;

  const filteredRows = useMemo(() => {
    if (stage !== "results") return [];

    const search = searchTerm.trim().toLowerCase();
    const result = rows.filter((row) => {
      const matchesSearch =
        !search ||
        [
          row.name,
          row.room,
          row.floor,
          row.groupTitle,
          row.documentName,
          row.documentType,
          row.care,
          row.program,
          row.consultation,
          row.status,
          row.personalGreeting ?? groupGreetings[row.groupId],
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);
      const matchesFloor = floorFilter === "전체" || row.floor === floorFilter;
      const matchesRoom = roomFilter === "전체" || row.room === roomFilter;
      const matchesStatus = statusFilter === "전체" || row.status === statusFilter;
      const matchesDocument = documentTypeFilter === "전체" || row.documentType === documentTypeFilter;
      const matchesActivity = activityFilter === "전체" || row.activity === activityFilter;
      const matchesGroup = groupFilter === "전체" || row.groupId === groupFilter;
      const matchesView = viewMode === "all" || row.status !== "정상";

      return (
        matchesSearch &&
        matchesFloor &&
        matchesRoom &&
        matchesStatus &&
        matchesDocument &&
        matchesActivity &&
        matchesGroup &&
        matchesView
      );
    });

    const statusOrder: Record<ReviewStatus, number> = { 정상: 0, "확인 필요": 1, 오류: 2 };
    const getSortValue = (row: UploadRow) => {
      if (sortField === "name") return `${row.name} ${row.room}`;
      if (sortField === "group") return `${row.groupTitle} ${row.activity}`;
      if (sortField === "care") return row.care;
      if (sortField === "program") return row.program;
      if (sortField === "consultation") return row.consultation;
      if (sortField === "status") return statusOrder[row.status];
      if (sortField === "greeting") return row.personalGreeting ?? groupGreetings[row.groupId] ?? "";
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
    documentTypeFilter,
    floorFilter,
    groupFilter,
    groupGreetings,
    rows,
    roomFilter,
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

  const updateGroupGreeting = (groupId: string, greeting: string) => {
    setGroupGreetings((current) => ({ ...current, [groupId]: greeting }));
  };

  const updatePersonalGreeting = (residentId: string, greeting: string) => {
    setRows((current) =>
      current.map((row) => (row.id === residentId ? { ...row, personalGreeting: greeting } : row)),
    );
  };

  const resetPersonalGreeting = (residentId: string) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== residentId) return row;
        const { personalGreeting: _personalGreeting, ...rest } = row;
        return rest;
      }),
    );
  };

  const selectRow = (id: string) => {
    setSelectedId(id);
    const row = rows.find((item) => item.id === id);
    if (row) setSelectedGroupId(row.groupId);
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
    setRows((current) => current.map((row) => ({ ...row, selected: shouldSelect })));
  };

  const approveSelected = () => {
    setRows((current) =>
      current.map((row) => (row.selected ? { ...row, status: "정상", memo: "승인 완료", selected: false } : row)),
    );
  };

  const approveAll = () => {
    setRows((current) =>
      current.map((row) => ({ ...row, status: "정상", memo: "전체 승인 완료", selected: false })),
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
    const targetIds = filteredRows.map((row) => row.id);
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

  return (
    <div className="h-[var(--app-vh)] overflow-hidden bg-white text-[#172033]">
      <div className="flex h-full">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0 overflow-hidden">
          <div className="mx-auto flex h-full max-w-[1680px] flex-col px-4 py-4 sm:px-6">
            {stage === "idle" ? (
              <div className="flex flex-1 items-center justify-center min-h-0 overflow-y-auto py-4">
                <div className="w-full max-w-[860px]">
                  <header className="mb-4 text-center">
                    <h1 className="text-[26px] leading-tight text-[#172033] sm:text-[28px]" style={{ fontWeight: 820 }}>
                      알림톡 발송
                    </h1>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#687383]">
                      돌봄 기록 문서를 업로드하면 AI가 입소자별 결과와 그룹을 정리해 드립니다.
                    </p>
                  </header>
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
              <div className="flex flex-1 items-center justify-center min-h-0 overflow-y-auto py-4">
                <div className="w-full max-w-[760px]">
                  <LoadingStage fileName={fileName} progress={progress} />
                </div>
              </div>
            ) : null}

            {stage === "results" ? (
              <div className="flex flex-1 flex-col gap-2.5 min-h-0">
                <SummaryBar
                  fileName={fileName}
                  totalCount={rows.length}
                  needsCount={needsCount}
                  onReupload={handleReupload}
                />

                <FilterBar
                  searchTerm={searchTerm}
                  floorFilter={floorFilter}
                  roomFilter={roomFilter}
                  statusFilter={statusFilter}
                  documentTypeFilter={documentTypeFilter}
                  activityFilter={activityFilter}
                  groupFilter={groupFilter}
                  viewMode={viewMode}
                  floors={floors}
                  rooms={rooms}
                  activities={activities}
                  draftGroups={draftGroups}
                  onSearchChange={(value) => {
                    setSearchTerm(value);
                    setPage(1);
                  }}
                  onFloorChange={(value) => {
                    setFloorFilter(value);
                    setPage(1);
                  }}
                  onRoomChange={(value) => {
                    setRoomFilter(value);
                    setPage(1);
                  }}
                  onStatusChange={(value) => {
                    setStatusFilter(value);
                    setPage(1);
                  }}
                  onDocumentTypeChange={(value) => {
                    setDocumentTypeFilter(value);
                    setPage(1);
                  }}
                  onActivityChange={(value) => {
                    setActivityFilter(value);
                    setPage(1);
                  }}
                  onGroupChange={(value) => {
                    setGroupFilter(value);
                    if (value !== "전체") setSelectedGroupId(value);
                    setPage(1);
                  }}
                  onViewModeChange={(mode) => {
                    setViewMode(mode);
                    setPage(1);
                  }}
                  onReset={handleResetFilters}
                />

                <div className="grid flex-1 min-h-0 gap-2.5 lg:grid-cols-[360px_minmax(0,1fr)]">
                  <GreetingPanel
                    groups={draftGroups}
                    selectedGroupId={selectedGroup?.id ?? selectedGroupId}
                    selectedResident={selectedRow}
                    groupGreetings={groupGreetings}
                    onSelectGroup={(groupId) => {
                      setSelectedGroupId(groupId);
                      setGroupFilter(groupId);
                      setSelectedId(rows.find((row) => row.groupId === groupId)?.id);
                      setPage(1);
                    }}
                    onGreetingChange={updateGroupGreeting}
                    onPersonalGreetingChange={updatePersonalGreeting}
                    onPersonalGreetingReset={resetPersonalGreeting}
                  />

                  <ResultPanel
                    filteredCount={filteredRows.length}
                    selectedCount={selectedCount}
                    pagedRows={pagedRows}
                    selectedId={selectedId}
                    groupGreetings={groupGreetings}
                    photoCounts={photoCounts}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    page={currentPage}
                    pageCount={pageCount}
                    bulkPhotoTargetCount={filteredRows.length}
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
        </main>
      </div>
    </div>
  );
}
