import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type RefObject } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  FileSpreadsheet,
  Filter,
  FolderKanban,
  Files,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  UploadCloud,
  UsersRound,
} from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import {
  ExtractionPreviewPage,
  type DraftGroupSummary,
  type ResidentPreviewRecord,
} from "../components/admin-workflow/extraction-preview-page";
import { getScheduledSendSettings } from "../lib/notification-settings";

type ReviewStatus = "정상" | "확인 필요" | "오류";
type DocumentType = "케어기록" | "프로그램" | "상담일지" | "가정통신문";
type SortField = "name" | "group" | "care" | "program" | "consultation" | "status" | "greeting" | "updatedAt";
type SortDirection = "asc" | "desc";
type ViewMode = "all" | "needs";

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

const pageSize = 10;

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
  { label: "매칭된 입소자", value: "36명", desc: "파일 기준 자동 매칭", icon: UsersRound, tone: "bg-[#EEF1F5] text-[#263247]" },
  { label: "자동 그룹", value: "4개", desc: "정상/특이/오류 분류", icon: FolderKanban, tone: "bg-[#E9F1EC] text-[#2F6B48]" },
  { label: "활동 필터", value: "6개", desc: "업로드 데이터에서 추출", icon: Sparkles, tone: "bg-[#EEF1F5] text-[#4E5866]" },
  { label: "확인 필요", value: "13건", desc: "특이사항 및 오류 포함", icon: AlertTriangle, tone: "bg-[#FFF2DA] text-[#A86516]" },
];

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

function toPreviewRecords(rows: UploadRow[]): ResidentPreviewRecord[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    room: row.room,
    floor: row.floor,
    care: row.care,
    program: row.program,
    consultation: row.consultation,
    status: row.status === "정상" ? "정상" : "확인 필요",
  }));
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
    <label className="block">
      <span className="mb-1.5 block text-[12px] text-[#687383]" style={{ fontWeight: 720 }}>
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full appearance-none border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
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
    <span className={`inline-flex min-w-[74px] justify-center px-2.5 py-1 text-[12px] ${statusClass[status]}`}>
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
    <label className="flex h-11 items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#586A91] focus-within:ring-2 focus-within:ring-[#586A91]/12">
      <Search className="h-4 w-4 text-[#7890A8]" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[14px] text-[#14233A] outline-none placeholder:text-[#8B98A8]"
      />
    </label>
  );
}

function SortableHeader({
  label,
  field,
  activeField,
  direction,
  className = "",
  onSort,
}: {
  label: string;
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  className?: string;
  onSort: (field: SortField) => void;
}) {
  const active = activeField === field;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;

  return (
    <th className={`border-r border-[#D8DEE8] px-4 py-3 ${className}`}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="flex w-full items-center justify-between gap-2 text-left text-[#4F5968] transition hover:text-[#172033]"
        style={{ fontWeight: active ? 820 : 760 }}
      >
        <span>{label}</span>
        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#263247]" : "text-[#9AA5B3]"}`} />
      </button>
    </th>
  );
}

function UploadWorkspace({
  fileName,
  isDragging,
  isUploading,
  progress,
  inputRef,
  onDrop,
  onDragOver,
  onDragLeave,
  onUploadClick,
  onInputChange,
}: {
  fileName?: string;
  isDragging: boolean;
  isUploading: boolean;
  progress: number;
  inputRef: RefObject<HTMLInputElement | null>;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onUploadClick: () => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white p-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)]">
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
        className={`border-2 border-dashed p-5 transition ${
          isDragging ? "border-[#263247] bg-[#EEF1F5]" : "border-[#B8C2D0] bg-[#FAFBFC]"
        }`}
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#EEF1F5] text-[#263247]">
              <UploadCloud className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[12px] uppercase text-[#6E7786]">Message Source</p>
              <h1 className="mt-1 text-[24px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
                알림톡 발송 작업대
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#596371]">
                파일을 끌어다 놓으면 입소자별 추출 결과, 자동 그룹, 활동 필터가 순서대로 생성됩니다.
              </p>
              {fileName ? (
                <p className="mt-2 text-[13px] text-[#263247]" style={{ fontWeight: 720 }}>
                  선택 파일: {fileName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-2">
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-4 text-[14px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 760 }}
            >
              <FileSpreadsheet className="h-5 w-5" />
              파일 선택
            </button>
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex h-11 items-center justify-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#263247] transition hover:bg-[#F4F6F8]"
              style={{ fontWeight: 760 }}
            >
              엑셀 업로드
            </button>
          </div>
        </div>

        <div className="mt-4 h-2 overflow-hidden bg-[#E8EDF4]">
          <div
            className="h-full bg-[#263247] transition-all duration-300"
            style={{ width: `${isUploading ? progress : fileName ? 100 : 0}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[12px] text-[#687383]">
          <span>{isUploading ? "데이터 검증 중" : fileName ? "업로드 준비 완료" : "업로드 전에는 결과 데이터가 표시되지 않습니다."}</span>
          <span>{isUploading ? `${progress}%` : fileName ? "100%" : "0%"}</span>
        </div>
      </div>
    </section>
  );
}

function EmptyState({ isUploading }: { isUploading: boolean }) {
  return (
    <div className="flex min-h-[360px] items-center justify-center border border-dashed border-[#B8C2D0] bg-[#FAFBFC] p-8 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#EEF1F5] text-[#263247]">
          {isUploading ? <RotateCcw className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
        </div>
        <h2 className="mt-4 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
          {isUploading ? "업로드 데이터를 읽는 중입니다." : "아직 업로드된 문서가 없습니다."}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-[14px] leading-relaxed text-[#687383]">
          {isUploading
            ? "파일 검증이 끝나면 입소자별 추출 결과와 검토 상태가 나타납니다."
            : "업로드 전에는 더미 데이터를 표시하지 않습니다. 문서를 올리면 결과 표와 미리보기가 순서대로 열립니다."}
        </p>
      </div>
    </div>
  );
}

function ResultTable({
  rows,
  selectedId,
  groupGreetings,
  sortField,
  sortDirection,
  onSelectRow,
  onToggleRow,
  onSort,
}: {
  rows: UploadRow[];
  selectedId?: string;
  groupGreetings: Record<string, string>;
  sortField: SortField;
  sortDirection: SortDirection;
  onSelectRow: (id: string) => void;
  onToggleRow: (id: string) => void;
  onSort: (field: SortField) => void;
}) {
  return (
    <div className="overflow-x-auto border border-[#D8DEE8] bg-white">
      <table className="min-w-[1480px] w-full border-collapse text-left">
        <thead className="bg-[#EEF1F5] text-[12px] text-[#4F5968]">
          <tr>
            <th className="w-[58px] border-r border-[#D8DEE8] px-4 py-3">선택</th>
            <SortableHeader label="이름 / 호실" field="name" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="자동 그룹 / 활동" field="group" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="케어기록" field="care" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="프로그램" field="program" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="상담일지" field="consultation" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="상태" field="status" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <SortableHeader label="인사말" field="greeting" activeField={sortField} direction={sortDirection} onSort={onSort} />
            <th className="px-4 py-3">
              <button
                type="button"
                onClick={() => onSort("updatedAt")}
                className="flex w-full items-center justify-between gap-2 text-left text-[#4F5968] transition hover:text-[#172033]"
                style={{ fontWeight: sortField === "updatedAt" ? 820 : 760 }}
              >
                <span>문서 묶음</span>
                {sortField === "updatedAt" ? (
                  sortDirection === "asc" ? (
                    <ArrowUp className="h-4 w-4 shrink-0 text-[#263247]" />
                  ) : (
                    <ArrowDown className="h-4 w-4 shrink-0 text-[#263247]" />
                  )
                ) : (
                  <ChevronsUpDown className="h-4 w-4 shrink-0 text-[#9AA5B3]" />
                )}
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelectRow(row.id)}
              className={`cursor-pointer border-t border-[#E3E7EE] text-[14px] transition hover:bg-[#F7FAFE] ${
                selectedId === row.id ? "bg-[#EEF4FF]" : "bg-white"
              }`}
            >
              <td className="border-r border-[#E3E7EE] px-4 py-3" onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onToggleRow(row.id)}
                  aria-label={`${row.name} 선택`}
                  className={`flex h-5 w-5 items-center justify-center border ${
                    row.selected ? "border-[#263247] bg-[#263247] text-white" : "border-[#B8C2D0] bg-white"
                  }`}
                >
                  {row.selected ? <Check className="h-3.5 w-3.5" /> : null}
                </button>
              </td>
              <td className="border-r border-[#E3E7EE] px-4 py-3">
                <p className="text-[#172033]" style={{ fontWeight: 780 }}>
                  {row.name}
                </p>
                <p className="mt-1 text-[12px] text-[#687383]">
                  {row.floor} · {row.room}
                </p>
              </td>
              <td className="border-r border-[#E3E7EE] px-4 py-3">
                <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
                  {row.groupTitle}
                </p>
                <p className="mt-1 text-[12px] text-[#687383]">{row.activity}</p>
              </td>
              <td className="border-r border-[#E3E7EE] px-4 py-3 text-[#303A49]">{row.care}</td>
              <td className="border-r border-[#E3E7EE] px-4 py-3 text-[#303A49]">{row.program}</td>
              <td className="border-r border-[#E3E7EE] px-4 py-3 text-[#303A49]">{row.consultation}</td>
              <td className="border-r border-[#E3E7EE] px-4 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="max-w-[260px] border-r border-[#E3E7EE] px-4 py-3 text-[13px] text-[#4E5866]">
                <p className="line-clamp-2">{row.personalGreeting ?? groupGreetings[row.groupId]}</p>
              </td>
              <td className="px-4 py-3">
                <DocumentCell row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DocumentCell({ row }: { row: UploadRow }) {
  const visibleDocuments = row.documents.slice(0, 2);
  const hiddenCount = Math.max(0, row.documents.length - visibleDocuments.length);

  return (
    <div className="min-w-[260px]">
      <p className="inline-flex items-center gap-1.5 text-[12px] text-[#263247]" style={{ fontWeight: 780 }}>
        <Files className="h-3.5 w-3.5" />
        {row.documents.length}개 문서
      </p>
      <div className="mt-1.5 grid gap-1">
        {visibleDocuments.map((document) => (
          <div
            key={document.fileName}
            className="flex min-w-0 items-center gap-1.5 border border-[#E3E7EE] bg-[#FAFBFC] px-2 py-1 text-[11px] text-[#687383]"
          >
            <span className="shrink-0 bg-[#EEF1F5] px-1.5 py-0.5 text-[#263247]" style={{ fontWeight: 720 }}>
              {document.type}
            </span>
            <span className="truncate" title={document.fileName}>
              {document.fileName}
            </span>
          </div>
        ))}
        {hiddenCount > 0 ? (
          <span className="text-[11px] text-[#7A8898]">외 {hiddenCount}개 파일 더 있음</span>
        ) : null}
      </div>
    </div>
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
  const pages = Array.from({ length: Math.min(pageCount, 4) }, (_, index) => index + 1);

  return (
    <div className="flex items-center justify-between gap-3 border-x border-b border-[#D8DEE8] bg-white px-4 py-3">
      <p className="text-[13px] text-[#687383]">한 페이지당 10명</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-9 w-9 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={`h-9 w-9 border text-[13px] ${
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
          className="flex h-9 w-9 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ExtractionStats() {
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {extractionStats.map((stat) => (
        <div key={stat.label} className="border border-[#D8DEE8] bg-[#FAFBFC] p-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${stat.tone}`}>
              <stat.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-[#687383]">{stat.label}</p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <p className="text-[22px] leading-none text-[#172033]" style={{ fontWeight: 820 }}>
                  {stat.value}
                </p>
                <p className="truncate text-[12px] text-[#7A8898]">{stat.desc}</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function GroupGreetingEditor({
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

  return (
    <section className="border-x border-[#D8DEE8] bg-white px-4 py-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.86fr)_minmax(360px,1fr)] xl:items-start">
        <div className="min-w-0">
          <h3 className="mb-2 text-[18px] leading-[1.25] text-[#172033]" style={{ fontWeight: 820 }}>
            그룹별 인사말
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className={`border p-3 text-left transition ${
                  selectedGroup.id === group.id
                    ? "border-[#263247] bg-[#EEF1F5]"
                    : "border-[#D8DEE8] bg-[#FAFBFC] hover:bg-white"
                }`}
              >
                <span className="block text-[14px] text-[#172033]" style={{ fontWeight: 780 }}>
                  {group.title}
                </span>
                <span className="mt-1 block text-[12px] text-[#687383]">
                  {group.count}명 · {group.status}
                </span>
              </button>
            ))}
          </div>
        </div>

        <label className="block min-w-0">
          <span className="mb-2 block text-[12px] leading-[1.5] text-[#687383]" style={{ fontWeight: 720 }}>
            {selectedGroup.title} 공통 인사말
          </span>
          <textarea
            value={groupGreetings[selectedGroup.id] ?? selectedGroup.message}
            onChange={(event) => onGreetingChange(selectedGroup.id, event.target.value)}
            className="min-h-[156px] w-full resize-none border border-[#CAD3DF] bg-white p-3 text-[14px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
          />
          <p className="mt-1 text-[12px] text-[#7A8898]">
            이 문구는 개인 인사말을 따로 수정하지 않은 {selectedGroup.count}명에게 공통 적용됩니다.
          </p>
        </label>
        <label className="block border border-[#D8DEE8] bg-[#FAFBFC] p-3 xl:col-span-2">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-[#687383]" style={{ fontWeight: 720 }}>
              {selectedResident ? `${selectedResident.name} 개인 인사말` : "개인 인사말"}
            </span>
            {selectedResident ? (
              <button
                type="button"
                onClick={() => onPersonalGreetingReset(selectedResident.id)}
                disabled={!hasPersonalGreeting}
                className="text-[12px] text-[#263247] transition hover:underline disabled:text-[#A8B1BF] disabled:hover:no-underline"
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
            className="mt-1.5 min-h-[142px] w-full resize-none border border-[#CAD3DF] bg-white p-3 text-[14px] leading-relaxed text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12 disabled:bg-[#F4F6F8] disabled:text-[#8B98A8]"
          />
          <p className="mt-1 text-[12px] text-[#7A8898]">
            {selectedResident
              ? hasPersonalGreeting
                ? "이 입소자에게만 개인 인사말이 적용됩니다."
                : `${residentGroup?.title ?? selectedResident.groupTitle} 기본 인사말을 사용 중입니다.`
              : "입소자별 추출 결과에서 행을 선택하면 개인 인사말을 수정할 수 있습니다."}
          </p>
        </label>
      </div>
    </section>
  );
}

function ResultSearchBar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="border-x border-[#D8DEE8] bg-white px-4 py-3">
      <div className="mx-auto w-full max-w-[420px]">
        <SearchInput value={value} onChange={onChange} placeholder="입소자 이름 / 호실 / 상태 / 인사말 검색" />
      </div>
    </div>
  );
}

function GuardianGroupPreview({
  groups,
  groupGreetings,
}: {
  groups: DraftGroupSummary[];
  groupGreetings: Record<string, string>;
}) {
  return (
    <section className="border-t border-[#D8DEE8] bg-[#FAFBFC] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] uppercase text-[#6E7786]">Guardian Preview</p>
          <h3 className="mt-1 text-[18px] text-[#172033]" style={{ fontWeight: 820 }}>
            보호자 수신 예시
          </h3>
        </div>
        <p className="text-[12px] text-[#687383]">그룹별 인사말 + 입소자별 추출 데이터 조합</p>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2 2xl:grid-cols-4">
        {groups.map((group) => (
          <article key={group.id} className="border border-[#D8DEE8] bg-white p-3">
            <div className="rounded-sm bg-[#FFF4C7] p-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#263247] text-white">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                    한결요양원 알림
                  </p>
                  <p className="text-[11px] text-[#766B3C]">{group.count}명 그룹</p>
                </div>
              </div>
              <div className="mt-3 rounded-sm bg-white p-3">
                <p className="text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                  {group.title}
                </p>
                <p className="mt-2 line-clamp-4 text-[12px] leading-relaxed text-[#4E5866]">
                  {groupGreetings[group.id] ?? group.message}
                </p>
                <button
                  type="button"
                  className="mt-3 flex h-8 w-full items-center justify-center bg-[#263247] text-[12px] text-white"
                  style={{ fontWeight: 720 }}
                >
                  자세히 보기
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function GroupingReviewSection({
  records,
  groups,
  groupGreetings,
}: {
  records: ResidentPreviewRecord[];
  groups: DraftGroupSummary[];
  groupGreetings: Record<string, string>;
}) {
  return (
    <section className="preview-panel-motion border border-[#D8DEE8] bg-white">
      <div className="border-b border-[#E3E7EE] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#EEF1F5] text-[#263247]">
              <FolderKanban className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] uppercase text-[#6E7786]">Grouping & Photos</p>
              <h2 className="mt-1 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
                그룹화 및 활동사진
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-[#596371]">
                동일한 안내 문구로 발송할 정상 입소자와 특이사항 입소자를 자동 그룹으로 묶고,
                활동별 필터로 사진을 한 번에 첨부합니다.
              </p>
            </div>
          </div>
          <div className="flex h-10 items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 text-[13px] text-[#263247]">
            <ClipboardList className="h-4 w-4" />
            {groups.length}개 그룹 생성
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <ExtractionPreviewPage records={records} groups={groups} />
      </div>
      <GuardianGroupPreview groups={groups} groupGreetings={groupGreetings} />
    </section>
  );
}

export function AdminWorkflowPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimerRef = useRef<number | undefined>(undefined);
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [uploaded, setUploaded] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string>();
  const [searchTerm, setSearchTerm] = useState("");
  const [quickSearch, setQuickSearch] = useState("");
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
  const [controlsOpen, setControlsOpen] = useState(true);
  const [scheduleSettings] = useState(() => getScheduledSendSettings());

  const startUpload = (nextFileName: string) => {
    if (uploadTimerRef.current) {
      window.clearInterval(uploadTimerRef.current);
    }

    setFileName(nextFileName);
    setUploaded(false);
    setIsUploading(true);
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);

    let nextProgress = 8;
    uploadTimerRef.current = window.setInterval(() => {
      nextProgress = Math.min(100, nextProgress + 18);
      setProgress(nextProgress);

      if (nextProgress >= 100) {
        window.clearInterval(uploadTimerRef.current);
        window.setTimeout(() => {
          const nextRows = createUploadRows();
          setRows(nextRows);
          setSelectedId(nextRows[0]?.id);
          setSelectedGroupId(nextRows[0]?.groupId ?? "common");
          setUploaded(true);
          setIsUploading(false);
        }, 180);
      }
    }, 260);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    startUpload(file.name);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    startUpload(file?.name ?? "업로드_문서.xlsx");
  };

  const handleReset = () => {
    setSearchTerm("");
    setQuickSearch("");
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
  const previewRecords = useMemo(() => (uploaded ? toPreviewRecords(rows) : []), [rows, uploaded]);
  const draftGroups = useMemo(() => (uploaded ? buildDraftGroups(rows, groupGreetings) : []), [groupGreetings, rows, uploaded]);
  const selectedGroup = draftGroups.find((group) => group.id === selectedGroupId) ?? draftGroups[0];
  const selectedRow = rows.find((row) => row.id === selectedId);

  const filteredRows = useMemo(() => {
    if (!uploaded) return [];

    const mergedSearch = `${searchTerm} ${quickSearch}`.trim().toLowerCase();
    const result = rows.filter((row) => {
      const matchesSearch =
        !mergedSearch ||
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
          row.documents.map((document) => `${document.type} ${document.fileName} ${document.date}`).join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(mergedSearch);
      const matchesFloor = floorFilter === "전체" || row.floor === floorFilter;
      const matchesRoom = roomFilter === "전체" || row.room === roomFilter;
      const matchesStatus = statusFilter === "전체" || row.status === statusFilter;
      const matchesDocument = documentTypeFilter === "전체" || row.documentType === documentTypeFilter;
      const matchesActivity = activityFilter === "전체" || row.activity === activityFilter;
      const matchesGroup = groupFilter === "전체" || row.groupId === groupFilter;
      const matchesView = viewMode === "all" || row.status !== "정상";

      return matchesSearch && matchesFloor && matchesRoom && matchesStatus && matchesDocument && matchesActivity && matchesGroup && matchesView;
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
  }, [activityFilter, documentTypeFilter, floorFilter, groupFilter, groupGreetings, quickSearch, rows, roomFilter, searchTerm, sortDirection, sortField, statusFilter, uploaded, viewMode]);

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
        const { personalGreeting, ...rest } = row;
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
    const nextDirection = sortField === field ? (sortDirection === "asc" ? "desc" : "asc") : field === "updatedAt" ? "desc" : "asc";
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
    setRows((current) => current.map((row) => ({ ...row, status: "정상", memo: "전체 승인 완료", selected: false })));
  };

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative h-[calc(100vh-88px)] overflow-hidden">
        {!controlsOpen ? (
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            className="workflow-control-float absolute left-4 top-5 z-30 flex h-12 w-12 items-center justify-center rounded-[18px] border border-[#C9D1DC] bg-white text-[#263247] shadow-[0_16px_34px_-22px_rgba(20,35,58,0.55)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#263247] hover:bg-[#F4F6F8] hover:shadow-[0_18px_38px_-20px_rgba(20,35,58,0.65)] active:translate-y-0 active:scale-95 sm:left-6"
            aria-label="관리 도구 열기"
            title="관리 도구 열기"
          >
            <PanelLeftOpen className="h-[18px] w-[18px]" />
          </button>
        ) : null}
        <div className="mx-auto h-full max-w-[1680px] px-4 py-5 sm:px-6">
          <div className={`grid h-full min-h-0 gap-5 ${controlsOpen ? "xl:grid-cols-[0.7fr_2.3fr]" : "xl:grid-cols-1"}`}>
            {controlsOpen ? (
            <aside className="workflow-controls-panel min-h-0 space-y-4 overflow-y-auto pr-1">
              <section className="border border-[#D8DEE8] bg-white p-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-[#263247]" />
                    <div>
                      <p className="text-[12px] uppercase text-[#6E7786]">Control</p>
                      <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
                        관리 도구
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setControlsOpen(false)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#C9D1DC] bg-white text-[#263247] transition hover:bg-[#F4F6F8]"
                    aria-label="관리 도구 접기"
                    title="관리 도구 접기"
                  >
                    <PanelLeftClose className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  <SearchInput
                    value={searchTerm}
                    onChange={(value) => {
                      setSearchTerm(value);
                      setPage(1);
                    }}
                    placeholder="입소자 이름 / 호실 / 문서명 검색"
                  />
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    <SelectField
                      label="층"
                      value={floorFilter}
                      options={floors}
                      onChange={(value) => {
                        setFloorFilter(value);
                        setPage(1);
                      }}
                    />
                    <SelectField
                      label="호실"
                      value={roomFilter}
                      options={rooms}
                      onChange={(value) => {
                        setRoomFilter(value);
                        setPage(1);
                      }}
                    />
                    <SelectField
                      label="상태"
                      value={statusFilter}
                      options={["전체", "정상", "확인 필요", "오류"]}
                      onChange={(value) => {
                        setStatusFilter(value);
                        setPage(1);
                      }}
                    />
                    <SelectField
                      label="문서 유형"
                      value={documentTypeFilter}
                      options={["전체", ...documentTypes]}
                      onChange={(value) => {
                        setDocumentTypeFilter(value);
                        setPage(1);
                      }}
                    />
                    <SelectField
                      label="활동"
                      value={activityFilter}
                      options={activities}
                      onChange={(value) => {
                        setActivityFilter(value);
                        setPage(1);
                      }}
                    />
                    <SelectField
                      label="자동 그룹"
                      value={groupFilter}
                      options={["전체", ...draftGroups.map((group) => ({ value: group.id, label: group.title }))]}
                      onChange={(value) => {
                        setGroupFilter(value);
                        if (value !== "전체") setSelectedGroupId(value);
                        setPage(1);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#263247] transition hover:bg-[#F4F6F8]"
                    style={{ fontWeight: 760 }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    필터 초기화
                  </button>
                </div>
              </section>
            </aside>
            ) : null}

            <section className="min-h-0 min-w-0 space-y-4 overflow-y-auto pr-1">
              <UploadWorkspace
                fileName={fileName}
                isDragging={isDragging}
                isUploading={isUploading}
                progress={progress}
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

              {uploaded ? <ExtractionStats /> : null}

              <div className="min-w-0">
                <section className="min-w-0">
                  <div className="border border-[#D8DEE8] bg-white p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className="text-[12px] uppercase text-[#6E7786]">Extracted Result</p>
                        <h2 className="mt-1 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
                          입소자별 추출 결과
                        </h2>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode("all");
                            setPage(1);
                          }}
                          className={`h-10 border px-4 text-[14px] transition ${
                            viewMode === "all"
                              ? "border-[#263247] bg-[#263247] text-white"
                              : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
                          }`}
                          style={{ fontWeight: 720 }}
                        >
                          전체 보기
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode("needs");
                            setPage(1);
                          }}
                          className={`h-10 border px-4 text-[14px] transition ${
                            viewMode === "needs"
                              ? "border-[#263247] bg-[#263247] text-white"
                              : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
                          }`}
                          style={{ fontWeight: 720 }}
                        >
                          확인 필요만 보기
                        </button>
                      </div>
                    </div>
                  </div>

                  {uploaded ? (
                    <GroupGreetingEditor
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
                  ) : null}

                  {uploaded ? (
                    <ResultSearchBar
                      value={quickSearch}
                      onChange={(value) => {
                        setQuickSearch(value);
                        setPage(1);
                      }}
                    />
                  ) : null}

                  {uploaded ? (
                    <div className="preview-panel-motion">
                      {pagedRows.length > 0 ? (
                        <>
                          <ResultTable
                            rows={pagedRows}
                            selectedId={selectedId}
                            groupGreetings={groupGreetings}
                            sortField={sortField}
                            sortDirection={sortDirection}
                            onSelectRow={selectRow}
                            onToggleRow={toggleRow}
                            onSort={updateSort}
                          />
                          <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
                        </>
                      ) : (
                        <div className="border-x border-b border-[#D8DEE8] bg-white p-8 text-center text-[14px] text-[#687383]">
                          조건에 맞는 결과가 없습니다. 필터를 조정해 주세요.
                        </div>
                      )}
                    </div>
                  ) : (
                    <EmptyState isUploading={isUploading} />
                  )}
                </section>
              </div>

              {uploaded ? <GroupingReviewSection records={previewRecords} groups={draftGroups} groupGreetings={groupGreetings} /> : null}

              <div className="sticky bottom-0 z-20 border border-[#D8DEE8] bg-white/95 p-3 shadow-[0_-18px_44px_-34px_rgba(20,35,58,0.45)] backdrop-blur">
                {scheduleSettings.enabled ? (
                  <div className="mb-2 flex items-start gap-2 border border-[#D7E5D8] bg-[#F1F7F2] px-3 py-2 text-[12.5px] text-[#3F7251]">
                    <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      예약 발송이 켜져 있어 <span style={{ fontWeight: 760 }}>매일 {scheduleSettings.sendTime}</span>에 승인된 알림톡이 자동 발송됩니다.{" "}
                      <a href="/admin/mypage" className="underline hover:text-[#2F6B48]">마이페이지에서 변경</a>
                    </p>
                  </div>
                ) : null}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="text-[13px] text-[#687383]">
                    {uploaded ? (
                      <>
                        총 {filteredRows.length}명 중 <span className="text-[#172033]">{selectedCount}명 선택</span>
                      </>
                    ) : (
                      "업로드 후 승인 및 발송 버튼이 활성화됩니다."
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={toggleAll}
                      disabled={!uploaded}
                      className="h-11 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-45"
                      style={{ fontWeight: 760 }}
                    >
                      전체 선택
                    </button>
                    <button
                      type="button"
                      onClick={approveSelected}
                      disabled={!uploaded || selectedCount === 0}
                      className="h-11 border border-[#C9D1DC] bg-[#EEF1F5] px-4 text-[14px] text-[#263247] transition hover:bg-[#E3E9F1] disabled:cursor-not-allowed disabled:opacity-45"
                      style={{ fontWeight: 760 }}
                    >
                      선택 승인
                    </button>
                    <button
                      type="button"
                      onClick={approveAll}
                      disabled={!uploaded}
                      className="h-11 border border-[#263247] bg-white px-4 text-[14px] text-[#263247] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-45"
                      style={{ fontWeight: 760 }}
                    >
                      전체 승인
                    </button>
                    <button
                      type="button"
                      disabled={!uploaded}
                      className="inline-flex h-11 items-center gap-2 bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:bg-[#B9C7D6]"
                      style={{ fontWeight: 760 }}
                    >
                      {scheduleSettings.enabled ? (
                        <>
                          <CalendarClock className="h-4 w-4" />
                          {scheduleSettings.sendTime} 예약 발송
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
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
