import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import type {
  Guardian,
  GuardianStatus,
  MessageChannel,
  Resident,
  ResidentStatus,
} from "./types";
import {
  createGuardian,
  createResident,
  deleteGuardian as apiDeleteGuardian,
  deleteResident as apiDeleteResident,
  getResidentDetail,
  listGuardians,
  listResidents,
  updateGuardian,
  updateResident,
  type GuardianSummary,
  type ResidentGuardianSummary,
  type ResidentSummary,
} from "../../lib/management-api";

// ─── 백엔드 ↔ UI 타입 매퍼 ──────────────────────────────────────────────────────

function deriveFloor(room: string | null | undefined): string {
  if (!room) return "층 미정";
  const trimmed = room.trim();
  if (!trimmed) return "층 미정";
  // "301호" → "3층", "1502호" → "15층" (앞 1~2자리 숫자 + "층")
  const match = trimmed.match(/^(\d{1,2})\d{2}/);
  if (match) return `${match[1]}층`;
  // "A-12" 등 영문/특수기호로 시작 → 치매안심 동
  if (/^[A-Za-z]/.test(trimmed)) return "치매안심";
  return "기타";
}

function dotDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.replaceAll("-", ".");
}

function mapResident(r: ResidentSummary, guardianIds: string[]): Resident {
  return {
    id: String(r.residentId),
    name: r.name,
    floor: deriveFloor(r.room),
    room: r.room ?? "",
    birthDate: r.birthDate ? dotDate(r.birthDate) : "1900.01.01",
    admissionDate: dotDate(r.admittedAt),
    careLevel: "장기요양 등급 미정",
    status: "일반",
    guardianIds,
  };
}

function mapGuardian(
  g: GuardianSummary,
  residentId: string,
  relationship: string | null,
): Guardian {
  return {
    id: String(g.guardianId),
    name: g.name,
    relation: relationship ?? "가족",
    phone: g.phone,
    residentId,
    channel: "알림톡",
    status: "수신 가능",
    lastSent: "미발송",
  };
}

// 입력된 "YYYY.MM.DD" 형식을 백엔드가 기대하는 "YYYY-MM-DD"로 변환
function toIsoDate(dot: string | null | undefined): string | null {
  if (!dot) return null;
  const trimmed = dot.trim();
  if (!trimmed) return null;
  return trimmed.replaceAll(".", "-");
}

type InnerTab = "residents" | "guardians";
type ResidentStatusFilter = "전체" | ResidentStatus;
type GuardianStatusFilter = "전체" | GuardianStatus;
type ChannelFilter = "전체" | MessageChannel;
type GuardianCountFilter = "전체" | "0명" | "1명" | "2명 이상";
type SortDirection = "asc" | "desc";
type ResidentSortKey =
  | "name"
  | "age"
  | "admissionDate"
  | "floor"
  | "room"
  | "status"
  | "guardianCount";
type GuardianSortKey = "name" | "resident" | "floor" | "relation" | "channel" | "status";
type ResidentModalMode = "resident" | "guardian" | null;

const pageSize = 10;
const residentStatusOptions: ResidentStatus[] = ["일반", "특이사항", "검토 필요"];
const guardianStatusOptions: GuardianStatus[] = ["수신 가능", "확인 필요"];
const channelOptions: MessageChannel[] = ["알림톡", "문자"];
const careLevelOptions = ["장기요양 1등급", "장기요양 2등급", "장기요양 3등급", "장기요양 4등급", "장기요양 5등급", "인지지원"];
const dateInputPattern = "\\d{4}\\.\\d{2}\\.\\d{2}";

const emptyResidentDraft = (): Omit<Resident, "id" | "guardianIds"> => ({
  name: "",
  floor: "2층",
  room: "",
  birthDate: "1940.01.01",
  admissionDate: "2026.05.04",
  careLevel: "장기요양 3등급",
  status: "일반",
});

const emptyGuardianDraft = (residentId: string): Omit<Guardian, "id" | "lastSent"> => ({
  name: "",
  relation: "가족",
  phone: "010-0000-0000",
  residentId,
  channel: "알림톡",
  status: "수신 가능",
});

const residentStatusClass: Record<ResidentStatus, string> = {
  일반: "bg-[#E9F1EC] text-[#3F7251]",
  특이사항: "bg-[#FFF2DA] text-[#9A661F]",
  "검토 필요": "bg-[#ECEBFF] text-[#554CB8]",
};

const guardianStatusClass: Record<GuardianStatus, string> = {
  "수신 가능": "bg-[#E9F1EC] text-[#3F7251]",
  "확인 필요": "bg-[#FFF2DA] text-[#9A661F]",
};

const residentSortLabels: Record<ResidentSortKey, string> = {
  name: "이름",
  age: "나이",
  admissionDate: "입소일",
  floor: "층",
  room: "호실",
  status: "상태",
  guardianCount: "보호자",
};

const guardianSortLabels: Record<GuardianSortKey, string> = {
  name: "보호자명",
  resident: "입소자",
  floor: "입소자 층",
  relation: "관계",
  channel: "채널",
  status: "상태",
};

function getAge(birthDate: string) {
  const [year, month, day] = birthDate.split(".").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const birthdayPassed =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);

  if (!birthdayPassed) {
    age -= 1;
  }

  return age;
}

function dateValue(date: string) {
  return new Date(date.replaceAll(".", "-")).getTime();
}

function compareText(a: string, b: string) {
  return a.localeCompare(b, "ko-KR", { numeric: true });
}

function isValidDateText(value: string) {
  if (!/^\d{4}\.\d{2}\.\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split(".").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function TableInput({
  value,
  onChange,
  className = "",
  pattern,
  title,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  pattern?: string;
  title?: string;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      pattern={pattern}
      title={title}
      className={`h-8 w-full min-w-0 border border-[#CAD3DF] bg-white px-2 text-[12.5px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12 ${className}`}
    />
  );
}

function TableSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className="h-8 w-full min-w-0 border border-[#CAD3DF] bg-white px-2 text-[12.5px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function DataPager({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-1 border-t border-[#D8DEE8] bg-white px-4 py-3">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] transition hover:bg-[#F4F6F8] disabled:opacity-40"
        aria-label="이전 페이지"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onPageChange(item)}
          className={`h-8 min-w-8 border px-2 text-[12.5px] ${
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
        className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] transition hover:bg-[#F4F6F8] disabled:opacity-40"
        aria-label="다음 페이지"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function StatusPill({ status }: { status: ResidentStatus }) {
  return (
    <span
      className={`inline-flex min-w-[76px] justify-center rounded px-2 py-1 text-[12px] ${residentStatusClass[status]}`}
      style={{ fontWeight: 720 }}
    >
      {status}
    </span>
  );
}

function GuardianStatusPill({ status }: { status: GuardianStatus }) {
  return (
    <span
      className={`inline-flex min-w-[76px] justify-center rounded px-2 py-1 text-[12px] ${guardianStatusClass[status]}`}
      style={{ fontWeight: 720 }}
    >
      {status}
    </span>
  );
}

function ToolbarShell({ children }: { children: ReactNode }) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-5 py-4">
      {children}
    </section>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex h-11 min-w-[260px] flex-1 items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#586A91] focus-within:ring-2 focus-within:ring-[#586A91]/12">
      <Search className="h-4 w-4 text-[#6F7C8D]" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type="search"
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-3 text-[14px] text-[#182235] outline-none placeholder:text-[#8D97A5]"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | { label: string; value: string }>;
}) {
  return (
    <label className="grid min-w-[142px] gap-1">
      <span className="text-[11px] text-[#707A89]">{label}</span>
      <span className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full appearance-none border border-[#CAD3DF] bg-white px-3 pr-8 text-[13px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
        >
          {options.map((option) => {
            const value = typeof option === "string" ? option : option.value;
            const label = typeof option === "string" ? option : option.label;

            return (
            <option key={value} value={value}>
              {label}
            </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7C8D]" />
      </span>
    </label>
  );
}

function IconAction({
  label,
  icon: Icon,
  tone = "default",
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  tone?: "default" | "danger";
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center border transition ${
        tone === "danger"
          ? "border-[#E5C8C8] bg-white text-[#B44B4B] hover:bg-[#FFF3F3]"
          : "border-[#CAD3DF] bg-white text-[#4E5866] hover:bg-[#F4F6F8] hover:text-[#172033]"
      }`}
      aria-label={label}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function InnerTabs({
  activeTab,
  onChange,
}: {
  activeTab: InnerTab;
  onChange: (tab: InnerTab) => void;
}) {
  const tabs: Array<{ id: InnerTab; label: string; icon: LucideIcon }> = [
    { id: "residents", label: "입소자", icon: UserRound },
    { id: "guardians", label: "보호자", icon: UsersRound },
  ];

  return (
    <div className="inline-flex border border-[#C9D1DC] bg-[#F4F6F8] p-1">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative flex h-10 min-w-[108px] items-center justify-center gap-2 overflow-hidden px-4 text-[14px] transition-all duration-300 ${
              active
                ? "bg-[#263247] text-white"
                : "text-[#596371] hover:bg-white hover:text-[#182235]"
            }`}
            style={{ fontWeight: 760 }}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function PageToolbar({
  activeTab,
  onTabChange,
}: {
  activeTab: InnerTab;
  onTabChange: (tab: InnerTab) => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
            입소자 데이터 관리
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InnerTabs activeTab={activeTab} onChange={onTabChange} />
        </div>
      </div>
    </ToolbarShell>
  );
}

function SortHeader({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: ResidentSortKey;
  activeKey: ResidentSortKey;
  direction: SortDirection;
  onSort: (key: ResidentSortKey) => void;
  align?: "left" | "right" | "center";
}) {
  const active = sortKey === activeKey;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={`inline-flex w-full items-center gap-1 text-[12px] text-[#4F5968] transition hover:text-[#172033] ${
        align === "right" ? "justify-end" : align === "center" ? "justify-center" : "justify-start"
      }`}
      style={{ fontWeight: 760 }}
    >
      {label}
      <Icon className={`h-3.5 w-3.5 ${active ? "text-[#263247]" : "text-[#9AA3AE]"}`} />
    </button>
  );
}

function ResidentFilters({
  floors,
  careLevels,
  floorFilter,
  statusFilter,
  careLevelFilter,
  guardianCountFilter,
  search,
  sortKey,
  sortDirection,
  visibleCount,
  totalCount,
  onFloorChange,
  onStatusChange,
  onCareLevelChange,
  onGuardianCountChange,
  onSearchChange,
  onSortKeyChange,
  onSortDirectionChange,
  onReset,
  onAddResident,
}: {
  floors: string[];
  careLevels: string[];
  floorFilter: string;
  statusFilter: ResidentStatusFilter;
  careLevelFilter: string;
  guardianCountFilter: GuardianCountFilter;
  search: string;
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  visibleCount: number;
  totalCount: number;
  onFloorChange: (floor: string) => void;
  onStatusChange: (status: ResidentStatusFilter) => void;
  onCareLevelChange: (careLevel: string) => void;
  onGuardianCountChange: (count: GuardianCountFilter) => void;
  onSearchChange: (value: string) => void;
  onSortKeyChange: (key: ResidentSortKey) => void;
  onSortDirectionChange: (direction: SortDirection) => void;
  onReset: () => void;
  onAddResident: () => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <SearchField
            value={search}
            onChange={onSearchChange}
            placeholder="이름, 호실, 등급, 입소일로 검색"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:flex">
            <SelectField
              label="층"
              value={floorFilter}
              onChange={onFloorChange}
              options={floors}
            />
            <SelectField
              label="상태"
              value={statusFilter}
              onChange={(value) => onStatusChange(value as ResidentStatusFilter)}
              options={["전체", "일반", "특이사항", "검토 필요"]}
            />
            <SelectField
              label="등급"
              value={careLevelFilter}
              onChange={onCareLevelChange}
              options={careLevels}
            />
            <SelectField
              label="보호자 수"
              value={guardianCountFilter}
              onChange={(value) => onGuardianCountChange(value as GuardianCountFilter)}
              options={["전체", "0명", "1명", "2명 이상"]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E4E8EF] pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label="정렬 기준"
              value={sortKey}
              onChange={(value) => onSortKeyChange(value as ResidentSortKey)}
              options={Object.entries(residentSortLabels).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <SelectField
              label="정렬 방향"
              value={sortDirection}
              onChange={(value) => onSortDirectionChange(value as SortDirection)}
              options={[
                { value: "asc", label: "오름차순" },
                { value: "desc", label: "내림차순" },
              ]}
            />
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center justify-center gap-2 self-end border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            >
              <RotateCcw className="h-4 w-4" />
              필터 초기화
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="text-[13px] text-[#677180]">
              총 {totalCount}명 중 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{visibleCount}명</span> 표시
            </p>
            <button
              type="button"
              onClick={onAddResident}
              className="inline-flex h-10 items-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 740 }}
            >
              <Plus className="h-4 w-4" />
              입소자 추가
            </button>
          </div>
        </div>
      </div>
    </ToolbarShell>
  );
}

function ResidentSheet({
  residents,
  guardians,
  selectedResidentIds,
  sortKey,
  sortDirection,
  page,
  pageCount,
  deleteMode,
  editingResidentId,
  editingGuardianId,
  onSort,
  onSelect,
  onPageChange,
  onToggleDeleteMode,
  onEditResident,
  onResidentChange,
  onEditGuardian,
  onGuardianChange,
  onDelete,
  onDeleteGuardian,
}: {
  residents: Resident[];
  guardians: Guardian[];
  selectedResidentIds: string[];
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  page: number;
  pageCount: number;
  deleteMode: boolean;
  editingResidentId?: string;
  editingGuardianId?: string;
  onSort: (key: ResidentSortKey) => void;
  onSelect: (residentId: string) => void;
  onPageChange: (page: number) => void;
  onToggleDeleteMode: () => void;
  onEditResident: (residentId?: string) => void;
  onResidentChange: (residentId: string, patch: Partial<Resident>) => void;
  onEditGuardian: (guardianId?: string) => void;
  onGuardianChange: (guardianId: string, patch: Partial<Guardian>) => void;
  onDelete: (residentId: string) => void;
  onDeleteGuardian: (guardianId: string) => void;
}) {
  const guardianMap = useMemo(() => {
    const map = new Map<string, Guardian[]>();
    guardians.forEach((guardian) => {
      const list = map.get(guardian.residentId) ?? [];
      list.push(guardian);
      map.set(guardian.residentId, list);
    });
    return map;
  }, [guardians]);

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white">
      <div className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
            입소자 현황표
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
            표 보기
          </span>
          <button
            type="button"
            onClick={onToggleDeleteMode}
            className={`inline-flex h-8 items-center gap-1.5 border px-3 text-[12px] transition ${
              deleteMode
                ? "border-[#B44B4B] bg-[#FFF3F3] text-[#B44B4B]"
                : "border-[#D8DEE8] bg-white text-[#596371] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            삭제
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[1180px] w-full border-collapse text-left">
          <thead className="bg-[#EEF1F5]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="w-[54px] border-r border-[#D8DEE8] px-3 py-3 text-center text-[12px] text-[#4F5968]">
                선택
              </th>
              <th className="min-w-[130px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="이름" sortKey="name" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[84px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="나이" sortKey="age" activeKey={sortKey} direction={sortDirection} onSort={onSort} align="right" />
              </th>
              <th className="w-[126px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]">
                생년월일
              </th>
              <th className="w-[126px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="입소일" sortKey="admissionDate" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[92px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="층" sortKey="floor" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[100px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="호실" sortKey="room" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="min-w-[140px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]">
                등급
              </th>
              <th className="w-[118px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="상태" sortKey="status" activeKey={sortKey} direction={sortDirection} onSort={onSort} align="center" />
              </th>
              <th className="w-[102px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="보호자" sortKey="guardianCount" activeKey={sortKey} direction={sortDirection} onSort={onSort} align="right" />
              </th>
              <th className="min-w-[170px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]">
                최근 수신 채널
              </th>
              <th className="w-[92px] px-3 py-3 text-center text-[12px] text-[#4F5968]">
                작업
              </th>
            </tr>
          </thead>
          <tbody>
            {residents.map((resident) => {
              const selected = selectedResidentIds.includes(resident.id);
              const linkedGuardians = guardianMap.get(resident.id) ?? [];
              const primaryGuardian = linkedGuardians[0];
              const editingResident = editingResidentId === resident.id;

              return (
                <Fragment key={resident.id}>
                  <tr
                    role={editingResident ? undefined : "button"}
                    tabIndex={editingResident ? -1 : 0}
                    aria-pressed={editingResident ? undefined : selected}
                    onClick={editingResident ? undefined : () => onSelect(resident.id)}
                    onKeyDown={
                      editingResident
                        ? undefined
                        : (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onSelect(resident.id);
                            }
                          }
                    }
                    className={`border-b border-[#E3E7EE] text-[13px] transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3F5F8F] ${
                      editingResident ? "bg-white" : "cursor-pointer select-none"
                    } ${
                      selected
                        ? "bg-[#EEF3FB] shadow-[inset_3px_0_0_#3F5F8F]"
                        : "bg-white hover:bg-[#F6F9FC]"
                    }`}
                  >
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                      <span
                        aria-hidden
                        className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-all duration-150 ease-out ${
                          selected
                            ? "border-[#3F5F8F] bg-[#3F5F8F] text-white shadow-[0_2px_6px_-2px_rgba(63,95,143,0.55)]"
                            : "border-[#A8B1BF] bg-white"
                        }`}
                      >
                        {selected ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                      </span>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                      {editingResident ? (
                        <TableInput value={resident.name} onChange={(value) => onResidentChange(resident.id, { name: value })} />
                      ) : (
                        <span className="text-left">{resident.name}</span>
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                      <span className={editingResident ? "text-[#687383]" : ""}>{getAge(resident.birthDate)}세</span>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                      {editingResident ? (
                        <TableInput
                          value={resident.birthDate}
                          onChange={(value) => onResidentChange(resident.id, { birthDate: value })}
                          pattern={dateInputPattern}
                          title="YYYY.MM.DD 형식으로 입력해 주세요"
                          className={isValidDateText(resident.birthDate) ? "" : "border-[#B44B4B] bg-[#FFF7F7]"}
                        />
                      ) : (
                        resident.birthDate
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                      {editingResident ? (
                        <TableInput
                          value={resident.admissionDate}
                          onChange={(value) => onResidentChange(resident.id, { admissionDate: value })}
                          pattern={dateInputPattern}
                          title="YYYY.MM.DD 형식으로 입력해 주세요"
                          className={isValidDateText(resident.admissionDate) ? "" : "border-[#B44B4B] bg-[#FFF7F7]"}
                        />
                      ) : (
                        resident.admissionDate
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {editingResident ? (
                        <TableInput value={resident.floor} onChange={(value) => onResidentChange(resident.id, { floor: value })} />
                      ) : (
                        resident.floor
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {editingResident ? (
                        <TableInput value={resident.room} onChange={(value) => onResidentChange(resident.id, { room: value })} />
                      ) : (
                        resident.room
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {editingResident ? (
                        <TableSelect value={resident.careLevel} options={careLevelOptions} onChange={(value) => onResidentChange(resident.id, { careLevel: value })} />
                      ) : (
                        resident.careLevel
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                      {editingResident ? (
                        <TableSelect value={resident.status} options={residentStatusOptions} onChange={(value) => onResidentChange(resident.id, { status: value })} />
                      ) : (
                        <StatusPill status={resident.status} />
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                      {linkedGuardians.length}명
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {primaryGuardian ? `${primaryGuardian.channel} · ${primaryGuardian.lastSent}` : "연결 필요"}
                    </td>
                    <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-center gap-1.5">
                        <IconAction
                          label={editingResident ? `${resident.name} 수정 완료` : `${resident.name} 수정`}
                          icon={editingResident ? Check : Pencil}
                          onClick={() => onEditResident(editingResident ? undefined : resident.id)}
                        />
                        {deleteMode ? (
                          <IconAction label={`${resident.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(resident.id)} />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                  {selected ? (
                    <tr key={`${resident.id}-guardians`} className="border-b border-[#D8DEE8] bg-[#F8FAFC]">
                      <td className="border-r border-[#E3E7EE]" />
                      <td colSpan={11} className="px-4 py-3">
                        <div className="ml-8 max-w-[720px] border-l-2 border-[#C9D1DC] pl-6">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="text-[13px] text-[#4E5866]" style={{ fontWeight: 760 }}>
                              {resident.name} 보호자
                            </p>
                            <span className="text-[11.5px] text-[#8A95A5]">{linkedGuardians.length}명</span>
                          </div>
                          {linkedGuardians.length ? (
                            <div className="grid gap-1.5">
                              {linkedGuardians.map((guardian) => {
                                const editingGuardian = editingGuardianId === guardian.id;
                                return (
                                  <div
                                    key={guardian.id}
                                    className="grid grid-cols-[96px_72px_140px_88px_104px_auto] items-center gap-x-4 bg-white px-3 py-2 text-[12.5px] shadow-[inset_0_0_0_1px_#E3E7EE]"
                                  >
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableInput value={guardian.name} onChange={(value) => onGuardianChange(guardian.id, { name: value })} />
                                      ) : (
                                        <span className="truncate font-semibold text-[#172033]">{guardian.name}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableInput value={guardian.relation} onChange={(value) => onGuardianChange(guardian.id, { relation: value })} />
                                      ) : (
                                        <span className="truncate text-[#687383]">{guardian.relation}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableInput value={guardian.phone} onChange={(value) => onGuardianChange(guardian.id, { phone: value })} />
                                      ) : (
                                        <span className="truncate tabular-nums text-[#303A49]">{guardian.phone}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableSelect value={guardian.channel} options={channelOptions} onChange={(value) => onGuardianChange(guardian.id, { channel: value })} />
                                      ) : (
                                        <span className="truncate text-[#687383]">{guardian.channel}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-center">
                                      {editingGuardian ? (
                                        <TableSelect value={guardian.status} options={guardianStatusOptions} onChange={(value) => onGuardianChange(guardian.id, { status: value })} />
                                      ) : (
                                        <GuardianStatusPill status={guardian.status} />
                                      )}
                                    </div>
                                    <div className="flex items-center justify-end gap-1.5">
                                      <IconAction
                                        label={editingGuardian ? `${guardian.name} 수정 완료` : `${guardian.name} 수정`}
                                        icon={editingGuardian ? Check : Pencil}
                                        onClick={() => onEditGuardian(editingGuardian ? undefined : guardian.id)}
                                      />
                                      {deleteMode ? (
                                        <IconAction label={`${guardian.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDeleteGuardian(guardian.id)} />
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="bg-white px-3 py-3 text-[12.5px] text-[#687383] shadow-[inset_0_0_0_1px_#E3E7EE]">
                              연결된 보호자가 없습니다.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <DataPager page={page} pageCount={pageCount} onPageChange={onPageChange} />

      {residents.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 입소자가 없습니다. 필터를 조정해 주세요.
        </div>
      ) : null}
    </section>
  );
}

function GuardianFilters({
  search,
  statusFilter,
  channelFilter,
  floorFilter,
  floors,
  sortKey,
  sortDirection,
  visibleCount,
  totalCount,
  onSearchChange,
  onStatusChange,
  onChannelChange,
  onFloorChange,
  onSortKeyChange,
  onSortDirectionChange,
  onReset,
  onAddGuardian,
}: {
  search: string;
  statusFilter: GuardianStatusFilter;
  channelFilter: ChannelFilter;
  floorFilter: string;
  floors: string[];
  sortKey: GuardianSortKey;
  sortDirection: SortDirection;
  visibleCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: GuardianStatusFilter) => void;
  onChannelChange: (value: ChannelFilter) => void;
  onFloorChange: (value: string) => void;
  onSortKeyChange: (value: GuardianSortKey) => void;
  onSortDirectionChange: (value: SortDirection) => void;
  onReset: () => void;
  onAddGuardian: () => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <SearchField
            value={search}
            onChange={onSearchChange}
            placeholder="보호자명, 연락처, 입소자명 검색"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:flex">
            <SelectField
              label="입소자 층"
              value={floorFilter}
              onChange={onFloorChange}
              options={floors}
            />
            <SelectField
              label="상태"
              value={statusFilter}
              onChange={(value) => onStatusChange(value as GuardianStatusFilter)}
              options={["전체", "수신 가능", "확인 필요"]}
            />
            <SelectField
              label="채널"
              value={channelFilter}
              onChange={(value) => onChannelChange(value as ChannelFilter)}
              options={["전체", "알림톡", "문자"]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E4E8EF] pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label="정렬 기준"
              value={sortKey}
            onChange={(value) => onSortKeyChange(value as GuardianSortKey)}
            options={Object.entries(guardianSortLabels).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <SelectField
            label="정렬 방향"
            value={sortDirection}
            onChange={(value) => onSortDirectionChange(value as SortDirection)}
            options={[
              { value: "asc", label: "오름차순" },
              { value: "desc", label: "내림차순" },
            ]}
          />
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center justify-center gap-2 self-end border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            >
              <RotateCcw className="h-4 w-4" />
              필터 초기화
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="text-[13px] text-[#677180]">
              총 {totalCount}명 중 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{visibleCount}명</span> 표시
            </p>
            <button
              type="button"
              onClick={onAddGuardian}
              className="inline-flex h-10 items-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 740 }}
            >
              <Plus className="h-4 w-4" />
              보호자 추가
            </button>
          </div>
        </div>
      </div>
    </ToolbarShell>
  );
}

function GuardianSheet({
  guardians,
  residents,
  page,
  pageCount,
  deleteMode,
  editingGuardianId,
  onPageChange,
  onToggleDeleteMode,
  onEditGuardian,
  onGuardianChange,
  onDelete,
}: {
  guardians: Guardian[];
  residents: Resident[];
  page: number;
  pageCount: number;
  deleteMode: boolean;
  editingGuardianId?: string;
  onPageChange: (page: number) => void;
  onToggleDeleteMode: () => void;
  onEditGuardian: (guardianId?: string) => void;
  onGuardianChange: (guardianId: string, patch: Partial<Guardian>) => void;
  onDelete: (guardianId: string) => void;
}) {
  const residentMap = useMemo(
    () => new Map(residents.map((resident) => [resident.id, resident])),
    [residents],
  );

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white">
      <div className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
            보호자 현황표
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
            표 보기
          </span>
          <button
            type="button"
            onClick={onToggleDeleteMode}
            className={`inline-flex h-8 items-center gap-1.5 border px-3 text-[12px] transition ${
              deleteMode
                ? "border-[#B44B4B] bg-[#FFF3F3] text-[#B44B4B]"
                : "border-[#D8DEE8] bg-white text-[#596371] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            삭제
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[960px] w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#EEF1F5] text-[12px] text-[#4F5968]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="border-r border-[#D8DEE8] px-3 py-3">보호자명</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">관계</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">연결 입소자</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">연락처</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">채널</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">최근 송신</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3 text-center">상태</th>
              <th className="px-3 py-3 text-center">작업</th>
            </tr>
          </thead>
          <tbody>
            {guardians.map((guardian) => {
              const linkedResident = residentMap.get(guardian.residentId);
              const editingGuardian = editingGuardianId === guardian.id;

              return (
                <tr key={guardian.id} className="border-b border-[#E3E7EE] last:border-b-0 hover:bg-[#F8FAFC]">
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                    {editingGuardian ? (
                      <TableInput value={guardian.name} onChange={(value) => onGuardianChange(guardian.id, { name: value })} />
                    ) : (
                      guardian.name
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {editingGuardian ? (
                      <TableInput value={guardian.relation} onChange={(value) => onGuardianChange(guardian.id, { relation: value })} />
                    ) : (
                      guardian.relation
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {editingGuardian ? (
                      <select
                        value={guardian.residentId}
                        onChange={(event) => onGuardianChange(guardian.id, { residentId: event.target.value })}
                        className="h-8 w-full min-w-0 border border-[#CAD3DF] bg-white px-2 text-[12.5px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
                      >
                        {residents.map((resident) => (
                          <option key={resident.id} value={resident.id}>
                            {resident.name} · {resident.floor} {resident.room}
                          </option>
                        ))}
                      </select>
                    ) : linkedResident ? (
                      `${linkedResident.name} · ${linkedResident.floor} ${linkedResident.room}`
                    ) : (
                      "연결 필요"
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {editingGuardian ? (
                      <TableInput value={guardian.phone} onChange={(value) => onGuardianChange(guardian.id, { phone: value })} />
                    ) : (
                      guardian.phone
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {editingGuardian ? (
                      <TableSelect value={guardian.channel} options={channelOptions} onChange={(value) => onGuardianChange(guardian.id, { channel: value })} />
                    ) : (
                      guardian.channel
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.lastSent}</td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                    {editingGuardian ? (
                      <TableSelect value={guardian.status} options={guardianStatusOptions} onChange={(value) => onGuardianChange(guardian.id, { status: value })} />
                    ) : (
                      <GuardianStatusPill status={guardian.status} />
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-center gap-1.5">
                      <IconAction
                        label={editingGuardian ? `${guardian.name} 수정 완료` : `${guardian.name} 수정`}
                        icon={editingGuardian ? Check : Pencil}
                        onClick={() => onEditGuardian(editingGuardian ? undefined : guardian.id)}
                      />
                      {deleteMode ? (
                        <IconAction label={`${guardian.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(guardian.id)} />
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {guardians.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 보호자가 없습니다.
        </div>
      ) : null}

      <DataPager page={page} pageCount={pageCount} onPageChange={onPageChange} />
    </section>
  );
}

function ResidentModal({
  draft,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Resident, "id" | "guardianIds">;
  onChange: (patch: Partial<Omit<Resident, "id" | "guardianIds">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit =
    draft.name.trim().length > 0 &&
    draft.room.trim().length > 0 &&
    isValidDateText(draft.birthDate) &&
    isValidDateText(draft.admissionDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>입소자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            이름
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            층
            <input value={draft.floor} onChange={(event) => onChange({ floor: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            호실
            <input value={draft.room} onChange={(event) => onChange({ room: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            생년월일
            <input value={draft.birthDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ birthDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.birthDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            입소일
            <input value={draft.admissionDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ admissionDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.admissionDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            등급
            <select value={draft.careLevel} onChange={(event) => onChange({ careLevel: event.target.value })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {careLevelOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            상태
            <select value={draft.status} onChange={(event) => onChange({ status: event.target.value as ResidentStatus })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {residentStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

function GuardianModal({
  draft,
  residents,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Guardian, "id" | "lastSent">;
  residents: Resident[];
  onChange: (patch: Partial<Omit<Guardian, "id" | "lastSent">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit = draft.name.trim().length > 0 && draft.phone.trim().length > 0 && draft.residentId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>보호자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            보호자명
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            관계
            <input value={draft.relation} onChange={(event) => onChange({ relation: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연락처
            <input value={draft.phone} onChange={(event) => onChange({ phone: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연결 입소자
            <select value={draft.residentId} onChange={(event) => onChange({ residentId: event.target.value })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {residents.map((resident) => (
                <option key={resident.id} value={resident.id}>{resident.name} · {resident.floor} {resident.room}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            채널
            <select value={draft.channel} onChange={(event) => onChange({ channel: event.target.value as MessageChannel })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {channelOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            상태
            <select value={draft.status} onChange={(event) => onChange({ status: event.target.value as GuardianStatus })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {guardianStatusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

export function ResidentManagementView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("residents");
  const [residents, setResidents] = useState<Resident[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedResidentIds, setSelectedResidentIds] = useState<string[]>([]);
  const [floorFilter, setFloorFilter] = useState("전체");
  const [statusFilter, setStatusFilter] = useState<ResidentStatusFilter>("전체");
  const [careLevelFilter, setCareLevelFilter] = useState("전체");
  const [guardianCountFilter, setGuardianCountFilter] =
    useState<GuardianCountFilter>("전체");
  const [residentSearch, setResidentSearch] = useState("");
  const [residentSortKey, setResidentSortKey] =
    useState<ResidentSortKey>("admissionDate");
  const [residentSortDirection, setResidentSortDirection] =
    useState<SortDirection>("desc");
  const [guardianSearch, setGuardianSearch] = useState("");
  const [guardianStatusFilter, setGuardianStatusFilter] =
    useState<GuardianStatusFilter>("전체");
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("전체");
  const [guardianFloorFilter, setGuardianFloorFilter] = useState("전체");
  const [guardianSortKey, setGuardianSortKey] =
    useState<GuardianSortKey>("name");
  const [guardianSortDirection, setGuardianSortDirection] =
    useState<SortDirection>("asc");
  const [residentPage, setResidentPage] = useState(1);
  const [guardianPage, setGuardianPage] = useState(1);
  const [residentDeleteMode, setResidentDeleteMode] = useState(false);
  const [guardianDeleteMode, setGuardianDeleteMode] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState<string>();
  const [editingGuardianId, setEditingGuardianId] = useState<string>();
  const [modalMode, setModalMode] = useState<ResidentModalMode>(null);
  const [residentDraft, setResidentDraft] = useState(emptyResidentDraft);
  const [guardianDraft, setGuardianDraft] = useState(() => emptyGuardianDraft(""));

  // ─── 백엔드 데이터 로드 ───────────────────────────────────────────────────
  const loadAll = async () => {
    setLoadError(null);
    try {
      const [residentsResult, guardiansResult] = await Promise.all([
        listResidents(),
        listGuardians(),
      ]);

      // 각 입소자의 detail을 병렬로 가져와 보호자-입소자 연결 정보 확보
      const residentDetails = await Promise.all(
        residentsResult.residents.map((r) =>
          getResidentDetail(r.residentId).catch(() => null),
        ),
      );

      // 입소자별 보호자 링크 맵
      const residentLinks = new Map<number, ResidentGuardianSummary[]>();
      for (const detail of residentDetails) {
        if (detail) residentLinks.set(detail.residentId, detail.guardians);
      }
      // 보호자 → (첫 번째로 발견된) 입소자/관계 맵
      const guardianResidentMap = new Map<
        number,
        { residentId: number; relationship: string | null }
      >();
      for (const [residentId, links] of residentLinks) {
        for (const link of links) {
          if (!guardianResidentMap.has(link.guardianId)) {
            guardianResidentMap.set(link.guardianId, {
              residentId,
              relationship: link.relationship,
            });
          }
        }
      }

      const mappedResidents: Resident[] = residentsResult.residents.map((r) => {
        const links = residentLinks.get(r.residentId) ?? [];
        const guardianIds = links.map((g) => String(g.guardianId));
        return mapResident(r, guardianIds);
      });

      const mappedGuardians: Guardian[] = guardiansResult.guardians.map((g) => {
        const link = guardianResidentMap.get(g.guardianId);
        return mapGuardian(g, link ? String(link.residentId) : "", link?.relationship ?? null);
      });

      setResidents(mappedResidents);
      setGuardians(mappedGuardians);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자/보호자 정보를 불러오지 못했습니다.";
      setLoadError(msg);
    }
  };

  useEffect(() => {
    void (async () => {
      setIsLoading(true);
      await loadAll();
      setIsLoading(false);
    })();
  }, []);

  const floors = useMemo(
    () => ["전체", ...Array.from(new Set(residents.map((resident) => resident.floor)))],
    [residents],
  );

  const careLevels = useMemo(
    () => ["전체", ...Array.from(new Set(residents.map((resident) => resident.careLevel)))],
    [residents],
  );

  const guardianMap = useMemo(() => {
    const map = new Map<string, Guardian[]>();
    guardians.forEach((guardian) => {
      const list = map.get(guardian.residentId) ?? [];
      list.push(guardian);
      map.set(guardian.residentId, list);
    });
    return map;
  }, [guardians]);

  const filteredResidents = useMemo(() => {
    const keyword = residentSearch.trim();

    const nextResidents = residents.filter((resident) => {
      const linkedGuardians = guardianMap.get(resident.id) ?? [];
      const floorMatches = floorFilter === "전체" || resident.floor === floorFilter;
      const statusMatches =
        statusFilter === "전체" || resident.status === statusFilter;
      const careLevelMatches =
        careLevelFilter === "전체" || resident.careLevel === careLevelFilter;
      const guardianCountMatches =
        guardianCountFilter === "전체" ||
        (guardianCountFilter === "0명" && linkedGuardians.length === 0) ||
        (guardianCountFilter === "1명" && linkedGuardians.length === 1) ||
        (guardianCountFilter === "2명 이상" && linkedGuardians.length >= 2);
      const keywordMatches =
        !keyword ||
        [
          resident.name,
          resident.room,
          resident.floor,
          resident.birthDate,
          resident.admissionDate,
          resident.careLevel,
          resident.status,
        ].some((field) => field.includes(keyword));

      return (
        floorMatches &&
        statusMatches &&
        careLevelMatches &&
        guardianCountMatches &&
        keywordMatches
      );
    });

    const direction = residentSortDirection === "asc" ? 1 : -1;
    return [...nextResidents].sort((a, b) => {
      let result = 0;

      if (residentSortKey === "name") result = compareText(a.name, b.name);
      if (residentSortKey === "age") result = getAge(a.birthDate) - getAge(b.birthDate);
      if (residentSortKey === "admissionDate") result = dateValue(a.admissionDate) - dateValue(b.admissionDate);
      if (residentSortKey === "floor") result = compareText(a.floor, b.floor);
      if (residentSortKey === "room") result = compareText(a.room, b.room);
      if (residentSortKey === "status") result = compareText(a.status, b.status);
      if (residentSortKey === "guardianCount") {
        result =
          (guardianMap.get(a.id)?.length ?? 0) -
          (guardianMap.get(b.id)?.length ?? 0);
      }

      return result * direction;
    });
  }, [
    careLevelFilter,
    floorFilter,
    guardianCountFilter,
    guardianMap,
    residentSearch,
    residentSortDirection,
    residentSortKey,
    residents,
    statusFilter,
  ]);

  const primarySelectedId = selectedResidentIds[selectedResidentIds.length - 1];
  const selectedResident =
    residents.find((resident) => resident.id === primarySelectedId) ??
    filteredResidents[0];

  const residentMap = useMemo(
    () => new Map(residents.map((resident) => [resident.id, resident])),
    [residents],
  );

  const filteredGuardians = useMemo(() => {
    const keyword = guardianSearch.trim();
    const nextGuardians = guardians.filter((guardian) => {
      const linkedResident = residentMap.get(guardian.residentId);
      const statusMatches =
        guardianStatusFilter === "전체" || guardian.status === guardianStatusFilter;
      const channelMatches =
        channelFilter === "전체" || guardian.channel === channelFilter;
      const floorMatches =
        guardianFloorFilter === "전체" || linkedResident?.floor === guardianFloorFilter;
      const keywordMatches =
        !keyword ||
        [
          guardian.name,
          guardian.phone,
          guardian.relation,
          guardian.channel,
          guardian.status,
          linkedResident?.name ?? "",
          linkedResident?.floor ?? "",
          linkedResident?.room ?? "",
        ].some((field) => field.includes(keyword));

      return statusMatches && channelMatches && floorMatches && keywordMatches;
    });

    const direction = guardianSortDirection === "asc" ? 1 : -1;

    return [...nextGuardians].sort((a, b) => {
      const aResident = residentMap.get(a.residentId);
      const bResident = residentMap.get(b.residentId);
      let result = 0;

      if (guardianSortKey === "name") result = compareText(a.name, b.name);
      if (guardianSortKey === "resident") {
        result = compareText(aResident?.name ?? "", bResident?.name ?? "");
      }
      if (guardianSortKey === "floor") {
        result = compareText(aResident?.floor ?? "", bResident?.floor ?? "");
      }
      if (guardianSortKey === "relation") result = compareText(a.relation, b.relation);
      if (guardianSortKey === "channel") result = compareText(a.channel, b.channel);
      if (guardianSortKey === "status") result = compareText(a.status, b.status);

      return result * direction;
    });
  }, [
    channelFilter,
    guardianFloorFilter,
    guardianSearch,
    guardianSortDirection,
    guardianSortKey,
    guardianStatusFilter,
    guardians,
    residentMap,
  ]);

  const residentPageCount = Math.max(1, Math.ceil(filteredResidents.length / pageSize));
  const currentResidentPage = Math.min(residentPage, residentPageCount);
  const pagedResidents = filteredResidents.slice(
    (currentResidentPage - 1) * pageSize,
    currentResidentPage * pageSize,
  );
  const guardianPageCount = Math.max(1, Math.ceil(filteredGuardians.length / pageSize));
  const currentGuardianPage = Math.min(guardianPage, guardianPageCount);
  const pagedGuardians = filteredGuardians.slice(
    (currentGuardianPage - 1) * pageSize,
    currentGuardianPage * pageSize,
  );

  function handleResidentSort(key: ResidentSortKey) {
    if (residentSortKey === key) {
      setResidentSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      setResidentPage(1);
      return;
    }

    setResidentSortKey(key);
    setResidentSortDirection(key === "admissionDate" ? "desc" : "asc");
    setResidentPage(1);
  }

  function resetResidentFilters() {
    setFloorFilter("전체");
    setStatusFilter("전체");
    setCareLevelFilter("전체");
    setGuardianCountFilter("전체");
    setResidentSearch("");
    setResidentSortKey("admissionDate");
    setResidentSortDirection("desc");
    setResidentPage(1);
  }

  function resetGuardianFilters() {
    setGuardianSearch("");
    setGuardianStatusFilter("전체");
    setChannelFilter("전체");
    setGuardianFloorFilter("전체");
    setGuardianSortKey("name");
    setGuardianSortDirection("asc");
    setGuardianPage(1);
  }

  function handleAddResident() {
    setResidentDraft(emptyResidentDraft());
    setModalMode("resident");
  }

  async function handleSubmitResident() {
    const admittedAt = toIsoDate(residentDraft.admissionDate);
    if (!admittedAt) {
      setLoadError("입소일을 YYYY.MM.DD 형식으로 입력해 주세요.");
      return;
    }
    try {
      const created = await createResident({
        name: residentDraft.name.trim(),
        birthDate: toIsoDate(residentDraft.birthDate),
        room: residentDraft.room.trim() || null,
        admittedAt,
      });
      setActiveTab("residents");
      setResidentPage(1);
      setModalMode(null);
      setSelectedResidentIds([String(created.residentId)]);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자 등록 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  async function handleDeleteResident(residentId: string) {
    const idNum = Number(residentId);
    if (!Number.isFinite(idNum)) return;
    try {
      await apiDeleteResident(idNum);
      setSelectedResidentIds((current) => current.filter((id) => id !== residentId));
      if (editingResidentId === residentId) setEditingResidentId(undefined);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자 삭제 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  function handleAddGuardian() {
    const linkedResident = selectedResident ?? residents[0];
    if (!linkedResident) {
      return;
    }
    setGuardianDraft(emptyGuardianDraft(linkedResident.id));
    setModalMode("guardian");
  }

  async function handleSubmitGuardian() {
    const linkedResident =
      residents.find((resident) => resident.id === guardianDraft.residentId) ??
      selectedResident ??
      residents[0];
    if (!linkedResident) {
      setLoadError("연결할 입소자를 먼저 등록해 주세요.");
      return;
    }
    const residentIdNum = Number(linkedResident.id);
    if (!Number.isFinite(residentIdNum)) return;
    try {
      await createGuardian({
        name: guardianDraft.name.trim(),
        phone: guardianDraft.phone.trim(),
        residentId: residentIdNum,
        relationship: guardianDraft.relation || null,
      });
      setActiveTab("guardians");
      setGuardianPage(1);
      setModalMode(null);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "보호자 등록 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  async function handleDeleteGuardian(guardianId: string) {
    const idNum = Number(guardianId);
    if (!Number.isFinite(idNum)) return;
    try {
      await apiDeleteGuardian(idNum);
      if (editingGuardianId === guardianId) setEditingGuardianId(undefined);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "보호자 삭제 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  function handleResidentChange(residentId: string, patch: Partial<Resident>) {
    setResidents((current) =>
      current.map((resident) =>
        resident.id === residentId ? { ...resident, ...patch } : resident,
      ),
    );

    // 백엔드에 저장 가능한 필드(name/birthDate/room/admissionDate)가 patch에 있을 때만 PATCH 호출
    const persistableKeys: (keyof Resident)[] = ["name", "birthDate", "room", "admissionDate"];
    const hasPersistable = persistableKeys.some((k) => k in patch);
    if (!hasPersistable) return;

    const idNum = Number(residentId);
    if (!Number.isFinite(idNum)) return;

    const target = residents.find((r) => r.id === residentId);
    if (!target) return;
    const merged = { ...target, ...patch } as Resident;

    const admittedAt = toIsoDate(merged.admissionDate);
    if (!admittedAt) return;

    void updateResident(idNum, {
      name: merged.name.trim(),
      birthDate: toIsoDate(merged.birthDate),
      room: merged.room.trim() || null,
      admittedAt,
    }).catch((err) => {
      const msg = err instanceof Error ? err.message : "입소자 정보 수정 실패";
      setLoadError(msg);
    });
  }

  function handleGuardianChange(guardianId: string, patch: Partial<Guardian>) {
    const previousGuardian = guardians.find((guardian) => guardian.id === guardianId);

    setGuardians((current) =>
      current.map((guardian) =>
        guardian.id === guardianId ? { ...guardian, ...patch } : guardian,
      ),
    );

    if (patch.residentId && previousGuardian && patch.residentId !== previousGuardian.residentId) {
      setResidents((current) =>
        current.map((resident) => {
          if (resident.id === previousGuardian.residentId) {
            return {
              ...resident,
              guardianIds: resident.guardianIds.filter((id) => id !== guardianId),
            };
          }
          if (resident.id === patch.residentId) {
            return {
              ...resident,
              guardianIds: resident.guardianIds.includes(guardianId)
                ? resident.guardianIds
                : [...resident.guardianIds, guardianId],
            };
          }
          return resident;
        }),
      );
    }

    // 백엔드 PATCH 가능한 필드(name/phone)가 patch에 있을 때만 호출
    const persistableKeys: (keyof Guardian)[] = ["name", "phone"];
    const hasPersistable = persistableKeys.some((k) => k in patch);
    if (!hasPersistable) return;

    const idNum = Number(guardianId);
    if (!Number.isFinite(idNum) || !previousGuardian) return;
    const merged = { ...previousGuardian, ...patch } as Guardian;

    void updateGuardian(idNum, {
      name: merged.name.trim(),
      phone: merged.phone.trim(),
    }).catch((err) => {
      const msg = err instanceof Error ? err.message : "보호자 정보 수정 실패";
      setLoadError(msg);
    });
  }

  return (
    <div className="space-y-0">
      <PageToolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {loadError ? (
        <div className="flex items-start gap-2 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B91C1C]">
          <span className="flex-1 leading-relaxed">{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="text-[#B91C1C] hover:opacity-70"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 border border-[#D8DEE8] bg-white px-4 py-10 text-[13px] text-[#687383]">
          <Loader2 className="h-4 w-4 animate-spin" />
          입소자/보호자 정보를 불러오는 중입니다.
        </div>
      ) : null}

      {activeTab === "residents" ? (
        <div className="space-y-0">
          <ResidentFilters
            floors={floors}
            careLevels={careLevels}
            floorFilter={floorFilter}
            statusFilter={statusFilter}
            careLevelFilter={careLevelFilter}
            guardianCountFilter={guardianCountFilter}
            search={residentSearch}
            sortKey={residentSortKey}
            sortDirection={residentSortDirection}
            visibleCount={filteredResidents.length}
            totalCount={residents.length}
            onFloorChange={(value) => {
              setFloorFilter(value);
              setResidentPage(1);
            }}
            onStatusChange={(value) => {
              setStatusFilter(value);
              setResidentPage(1);
            }}
            onCareLevelChange={(value) => {
              setCareLevelFilter(value);
              setResidentPage(1);
            }}
            onGuardianCountChange={(value) => {
              setGuardianCountFilter(value);
              setResidentPage(1);
            }}
            onSearchChange={(value) => {
              setResidentSearch(value);
              setResidentPage(1);
            }}
            onSortKeyChange={(value) => {
              setResidentSortKey(value);
              setResidentPage(1);
            }}
            onSortDirectionChange={(value) => {
              setResidentSortDirection(value);
              setResidentPage(1);
            }}
            onReset={resetResidentFilters}
            onAddResident={handleAddResident}
          />
          <ResidentSheet
            residents={pagedResidents}
            guardians={guardians}
            selectedResidentIds={selectedResidentIds}
            sortKey={residentSortKey}
            sortDirection={residentSortDirection}
            page={currentResidentPage}
            pageCount={residentPageCount}
            deleteMode={residentDeleteMode}
            editingResidentId={editingResidentId}
            editingGuardianId={editingGuardianId}
            onSort={handleResidentSort}
            onSelect={(residentId) =>
              setSelectedResidentIds((current) =>
                current.includes(residentId)
                  ? current.filter((id) => id !== residentId)
                  : [...current, residentId],
              )
            }
            onPageChange={setResidentPage}
            onToggleDeleteMode={() => setResidentDeleteMode((current) => !current)}
            onEditResident={setEditingResidentId}
            onResidentChange={handleResidentChange}
            onEditGuardian={setEditingGuardianId}
            onGuardianChange={handleGuardianChange}
            onDelete={handleDeleteResident}
            onDeleteGuardian={handleDeleteGuardian}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <GuardianFilters
            search={guardianSearch}
            statusFilter={guardianStatusFilter}
            channelFilter={channelFilter}
            floorFilter={guardianFloorFilter}
            floors={floors}
            sortKey={guardianSortKey}
            sortDirection={guardianSortDirection}
            visibleCount={filteredGuardians.length}
            totalCount={guardians.length}
            onSearchChange={(value) => {
              setGuardianSearch(value);
              setGuardianPage(1);
            }}
            onStatusChange={(value) => {
              setGuardianStatusFilter(value);
              setGuardianPage(1);
            }}
            onChannelChange={(value) => {
              setChannelFilter(value);
              setGuardianPage(1);
            }}
            onFloorChange={(value) => {
              setGuardianFloorFilter(value);
              setGuardianPage(1);
            }}
            onSortKeyChange={(value) => {
              setGuardianSortKey(value);
              setGuardianPage(1);
            }}
            onSortDirectionChange={(value) => {
              setGuardianSortDirection(value);
              setGuardianPage(1);
            }}
            onReset={resetGuardianFilters}
            onAddGuardian={handleAddGuardian}
          />
          <GuardianSheet
            guardians={pagedGuardians}
            residents={residents}
            page={currentGuardianPage}
            pageCount={guardianPageCount}
            deleteMode={guardianDeleteMode}
            editingGuardianId={editingGuardianId}
            onPageChange={setGuardianPage}
            onToggleDeleteMode={() => setGuardianDeleteMode((current) => !current)}
            onEditGuardian={setEditingGuardianId}
            onGuardianChange={handleGuardianChange}
            onDelete={handleDeleteGuardian}
          />
        </div>
      )}

      <section className="border border-[#D8DEE8] bg-white px-5 py-3">
        <div className="flex justify-end">
          <a
            href="/admin/workflow"
            className="inline-flex items-center gap-1 text-[14px] text-[#263247] transition hover:text-[#0F1A2C]"
            style={{ fontWeight: 760 }}
          >
            알림톡 발송으로 이동
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {modalMode === "resident" ? (
        <ResidentModal
          draft={residentDraft}
          onChange={(patch) => setResidentDraft((current) => ({ ...current, ...patch }))}
          onClose={() => setModalMode(null)}
          onSubmit={handleSubmitResident}
        />
      ) : null}
      {modalMode === "guardian" ? (
        <GuardianModal
          draft={guardianDraft}
          residents={residents}
          onChange={(patch) => setGuardianDraft((current) => ({ ...current, ...patch }))}
          onClose={() => setModalMode(null)}
          onSubmit={handleSubmitGuardian}
        />
      ) : null}
    </div>
  );
}
