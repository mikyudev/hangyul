import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  MessageSquareText,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { initialGuardians, initialResidents } from "./mock-data";
import type {
  Guardian,
  GuardianStatus,
  MessageChannel,
  Resident,
  ResidentStatus,
} from "./types";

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
  selectedResidentId,
  sortKey,
  sortDirection,
  onSort,
  onSelect,
  onDelete,
}: {
  residents: Resident[];
  guardians: Guardian[];
  selectedResidentId: string;
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  onSort: (key: ResidentSortKey) => void;
  onSelect: (residentId: string) => void;
  onDelete: (residentId: string) => void;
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
        <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
          표 보기
        </span>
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
              const selected = selectedResidentId === resident.id;
              const linkedGuardians = guardianMap.get(resident.id) ?? [];
              const primaryGuardian = linkedGuardians[0];

              return (
                <tr
                  key={resident.id}
                  className={`border-b border-[#E3E7EE] text-[13px] transition last:border-b-0 ${
                    selected ? "bg-[#F0F3FA]" : "bg-white hover:bg-[#F8FAFC]"
                  }`}
                >
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => onSelect(resident.id)}
                      className={`inline-flex h-4 w-4 items-center justify-center border ${
                        selected ? "border-[#263247] bg-[#263247] text-white" : "border-[#A8B1BF] bg-white"
                      }`}
                      aria-label={`${resident.name} 선택`}
                    >
                      {selected ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </button>
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                    <button type="button" onClick={() => onSelect(resident.id)} className="text-left hover:underline">
                      {resident.name}
                    </button>
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                    {getAge(resident.birthDate)}세
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                    {resident.birthDate}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                    {resident.admissionDate}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {resident.floor}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {resident.room}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {resident.careLevel}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                    <StatusPill status={resident.status} />
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                    {linkedGuardians.length}명
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {primaryGuardian ? `${primaryGuardian.channel} · ${primaryGuardian.lastSent}` : "연결 필요"}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-center gap-1.5">
                      <IconAction label={`${resident.name} 수정`} icon={Pencil} />
                      <IconAction label={`${resident.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(resident.id)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {residents.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 입소자가 없습니다. 필터를 조정해 주세요.
        </div>
      ) : null}
    </section>
  );
}

function SelectedGuardianPanel({
  resident,
  guardians,
}: {
  resident?: Resident;
  guardians: Guardian[];
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white">
      <div className="flex flex-col gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
            선택 입소자 보호자
          </h2>
        </div>
        <p className="text-[13px] text-[#677180]">
          {resident ? `${resident.name} · ${resident.floor} ${resident.room}` : "입소자를 선택해 주세요"}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[760px] w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#EEF1F5] text-[12px] text-[#4F5968]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="border-r border-[#D8DEE8] px-3 py-3">이름</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">관계</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">연락처</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">수신 채널</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">최근 송신</th>
              <th className="px-3 py-3 text-center">상태</th>
            </tr>
          </thead>
          <tbody>
            {guardians.map((guardian) => (
              <tr key={guardian.id} className="border-b border-[#E3E7EE] last:border-b-0">
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                  {guardian.name}
                </td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.relation}</td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#6F7C8D]" />
                    {guardian.phone}
                  </span>
                </td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareText className="h-3.5 w-3.5 text-[#6F7C8D]" />
                    {guardian.channel}
                  </span>
                </td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.lastSent}</td>
                <td className="px-3 py-3 text-center">
                  <GuardianStatusPill status={guardian.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {guardians.length === 0 ? (
        <div className="px-5 py-8 text-center text-[14px] text-[#687383]">
          연결된 보호자가 없습니다.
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
  onDelete,
}: {
  guardians: Guardian[];
  residents: Resident[];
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

              return (
                <tr key={guardian.id} className="border-b border-[#E3E7EE] last:border-b-0 hover:bg-[#F8FAFC]">
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                    {guardian.name}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.relation}</td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {linkedResident ? `${linkedResident.name} · ${linkedResident.floor} ${linkedResident.room}` : "연결 필요"}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.phone}</td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.channel}</td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">{guardian.lastSent}</td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                    <GuardianStatusPill status={guardian.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-center gap-1.5">
                      <IconAction label={`${guardian.name} 수정`} icon={Pencil} />
                      <IconAction label={`${guardian.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(guardian.id)} />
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
    </section>
  );
}

export function ResidentManagementView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("residents");
  const [residents, setResidents] = useState(initialResidents);
  const [guardians, setGuardians] = useState(initialGuardians);
  const [selectedResidentId, setSelectedResidentId] = useState(
    initialResidents[0]?.id ?? "",
  );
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

  const selectedResident =
    residents.find((resident) => resident.id === selectedResidentId) ??
    filteredResidents[0];

  const selectedGuardians = selectedResident
    ? guardians.filter(
        (guardian) =>
          selectedResident.guardianIds.includes(guardian.id) ||
          guardian.residentId === selectedResident.id,
      )
    : [];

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

  function handleResidentSort(key: ResidentSortKey) {
    if (residentSortKey === key) {
      setResidentSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setResidentSortKey(key);
    setResidentSortDirection(key === "admissionDate" ? "desc" : "asc");
  }

  function resetResidentFilters() {
    setFloorFilter("전체");
    setStatusFilter("전체");
    setCareLevelFilter("전체");
    setGuardianCountFilter("전체");
    setResidentSearch("");
    setResidentSortKey("admissionDate");
    setResidentSortDirection("desc");
  }

  function resetGuardianFilters() {
    setGuardianSearch("");
    setGuardianStatusFilter("전체");
    setChannelFilter("전체");
    setGuardianFloorFilter("전체");
    setGuardianSortKey("name");
    setGuardianSortDirection("asc");
  }

  function handleAddResident() {
    const id = `resident-${Date.now()}`;
    const newResident: Resident = {
      id,
      name: `신규 입소자 ${residents.length + 1}`,
      floor: "3층",
      room: `${320 + residents.length}호`,
      birthDate: "1941.05.10",
      admissionDate: "2026.04.28",
      careLevel: "장기요양 3등급",
      status: "검토 필요",
      guardianIds: [],
    };

    setResidents((current) => [newResident, ...current]);
    setSelectedResidentId(id);
    setActiveTab("residents");
  }

  function handleDeleteResident(residentId: string) {
    const nextResidents = residents.filter((resident) => resident.id !== residentId);
    setResidents(nextResidents);
    if (selectedResidentId === residentId) {
      setSelectedResidentId(nextResidents[0]?.id ?? "");
    }
  }

  function handleAddGuardian() {
    const linkedResident = selectedResident ?? residents[0];
    if (!linkedResident) {
      return;
    }

    const id = `guardian-${Date.now()}`;
    const newGuardian: Guardian = {
      id,
      name: `신규 보호자 ${guardians.length + 1}`,
      relation: "가족",
      phone: "010-0000-0000",
      residentId: linkedResident.id,
      channel: "알림톡",
      status: "확인 필요",
      lastSent: "미발송",
    };

    setGuardians((current) => [newGuardian, ...current]);
    setResidents((current) =>
      current.map((resident) =>
        resident.id === linkedResident.id
          ? { ...resident, guardianIds: [...resident.guardianIds, id] }
          : resident,
      ),
    );
    setSelectedResidentId(linkedResident.id);
    setActiveTab("guardians");
  }

  function handleDeleteGuardian(guardianId: string) {
    setGuardians((current) =>
      current.filter((guardian) => guardian.id !== guardianId),
    );
    setResidents((current) =>
      current.map((resident) => ({
        ...resident,
        guardianIds: resident.guardianIds.filter((id) => id !== guardianId),
      })),
    );
  }

  return (
    <div className="space-y-0">
      <PageToolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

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
            onFloorChange={setFloorFilter}
            onStatusChange={setStatusFilter}
            onCareLevelChange={setCareLevelFilter}
            onGuardianCountChange={setGuardianCountFilter}
            onSearchChange={setResidentSearch}
            onSortKeyChange={setResidentSortKey}
            onSortDirectionChange={setResidentSortDirection}
            onReset={resetResidentFilters}
            onAddResident={handleAddResident}
          />
          <ResidentSheet
            residents={filteredResidents}
            guardians={guardians}
            selectedResidentId={selectedResident?.id ?? ""}
            sortKey={residentSortKey}
            sortDirection={residentSortDirection}
            onSort={handleResidentSort}
            onSelect={setSelectedResidentId}
            onDelete={handleDeleteResident}
          />
          <SelectedGuardianPanel
            resident={selectedResident}
            guardians={selectedGuardians}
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
            onSearchChange={setGuardianSearch}
            onStatusChange={setGuardianStatusFilter}
            onChannelChange={setChannelFilter}
            onFloorChange={setGuardianFloorFilter}
            onSortKeyChange={setGuardianSortKey}
            onSortDirectionChange={setGuardianSortDirection}
            onReset={resetGuardianFilters}
            onAddGuardian={handleAddGuardian}
          />
          <GuardianSheet
            guardians={filteredGuardians}
            residents={residents}
            onDelete={handleDeleteGuardian}
          />
        </div>
      )}

      <section className="border border-[#D8DEE8] bg-white px-5 py-4">
        <div className="flex flex-col gap-3 text-[14px] text-[#596371] sm:flex-row sm:items-center sm:justify-between">
          <span>
            표에서 선택한 입소자와 보호자 정보는 알림톡 발송, AI 검토, 메시지 발송 대상과 연결됩니다.
          </span>
          <a
            href="/admin/workflow"
            className="inline-flex items-center gap-1 text-[#263247]"
            style={{ fontWeight: 760 }}
          >
            알림톡 발송으로 이동
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
