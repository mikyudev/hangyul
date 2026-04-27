import { useMemo, useState, type ReactNode } from "react";
import {
  Building2,
  ChevronRight,
  MessageSquareText,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { AdminCard } from "../admin-dashboard/ui";
import { initialGuardians, initialResidents } from "./mock-data";
import type { Guardian, GuardianStatus, Resident, ResidentStatus } from "./types";

type InnerTab = "residents" | "guardians";
type ResidentStatusFilter = "전체" | ResidentStatus;

const residentStatusClass: Record<ResidentStatus, string> = {
  일반: "bg-[#EDF7F1] text-[#4E8061]",
  특이사항: "bg-[#FFF6E8] text-[#B7761F]",
  "검토 필요": "bg-[#F2F0FF] text-[#6657C7]",
};

const guardianStatusClass: Record<GuardianStatus, string> = {
  "수신 가능": "bg-[#EDF7F1] text-[#4E8061]",
  "확인 필요": "bg-[#FFF6E8] text-[#B7761F]",
};

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-10 rounded-full px-4 text-[14px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3] ${
        active
          ? "bg-[#256FC1] text-white shadow-[0_12px_28px_-22px_rgba(37,111,193,0.85)]"
          : "border border-[#DCE6F2] bg-white text-[#5D6B7B] hover:border-[#BBD2EA] hover:bg-[#EEF6FF]"
      }`}
      style={{ fontWeight: 720 }}
    >
      {children}
    </button>
  );
}

function StatusPill({ status }: { status: ResidentStatus }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[13px] ${residentStatusClass[status]}`} style={{ fontWeight: 760 }}>
      {status}
    </span>
  );
}

function GuardianStatusPill({ status }: { status: GuardianStatus }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[13px] ${guardianStatusClass[status]}`} style={{ fontWeight: 760 }}>
      {status}
    </span>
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
    <label className="flex h-12 min-w-[260px] flex-1 items-center rounded-2xl border border-[#DCE6F2] bg-white px-4 transition focus-within:border-[#2F7FD3] focus-within:ring-4 focus-within:ring-[#2F7FD3]/10">
      <Search className="h-5 w-5 text-[#7890A8]" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type="search"
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[#14233A] outline-none placeholder:text-[#8A98A8]"
      />
    </label>
  );
}

function InnerTabs({ activeTab, onChange }: { activeTab: InnerTab; onChange: (tab: InnerTab) => void }) {
  const tabs: Array<{ id: InnerTab; label: string; icon: typeof UsersRound }> = [
    { id: "residents", label: "입소자", icon: UserRound },
    { id: "guardians", label: "보호자", icon: UsersRound },
  ];

  return (
    <div className="inline-flex rounded-[22px] border border-[#DCE6F2] bg-white p-1.5">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`flex h-12 items-center gap-2 rounded-[18px] px-5 text-[16px] transition ${
            activeTab === tab.id ? "bg-[#256FC1] text-white" : "text-[#5D6B7B] hover:bg-[#EEF6FF] hover:text-[#256FC1]"
          }`}
          style={{ fontWeight: 780 }}
        >
          <tab.icon className="h-5 w-5" />
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function PageHero({
  residents,
  guardians,
  onAddResident,
  onAddGuardian,
}: {
  residents: Resident[];
  guardians: Guardian[];
  onAddResident: () => void;
  onAddGuardian: () => void;
}) {
  const specialCount = residents.filter((resident) => resident.status !== "일반").length;

  return (
    <AdminCard className="overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="bg-[#FBFDFF] p-7 lg:border-r lg:border-[#DCE6F2] lg:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
            <UsersRound className="h-4 w-4" />
            입소자 관리
          </div>
          <h1 className="mt-5 text-[38px] tracking-[-0.06em] text-[#14233A] sm:text-[48px]" style={{ fontWeight: 820 }}>
            입소자와 보호자를 한 곳에서 관리하세요
          </h1>
          <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-[#5D6B7B]">
            층별 입소자 현황과 연결된 보호자 정보를 빠르게 확인하고, 발송 대상 정보를 안정적으로 관리합니다.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onAddResident}
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#256FC1] px-5 text-[15px] text-white"
              style={{ fontWeight: 760 }}
            >
              <Plus className="h-5 w-5" />
              입소자 추가
            </button>
            <button
              type="button"
              onClick={onAddGuardian}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-[#BBD2EA] bg-[#EEF6FF] px-5 text-[15px] text-[#256FC1]"
              style={{ fontWeight: 760 }}
            >
              <Plus className="h-5 w-5" />
              보호자 추가
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-[#DCE6F2] border-t border-[#DCE6F2] lg:border-t-0">
          {[
            ["전체 입소자", `${residents.length}명`],
            ["연결 보호자", `${guardians.length}명`],
            ["특이/검토", `${specialCount}명`],
            ["알림톡 수신", `${guardians.filter((guardian) => guardian.channel === "알림톡").length}명`],
          ].map(([label, value]) => (
            <div key={label} className="min-h-[120px] p-6">
              <p className="text-[14px] text-[#6B7785]">{label}</p>
              <p className="mt-4 text-[36px] tracking-[-0.05em] text-[#14233A]" style={{ fontWeight: 820 }}>
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </AdminCard>
  );
}

function ResidentFilters({
  floors,
  floorFilter,
  statusFilter,
  search,
  onFloorChange,
  onStatusChange,
  onSearchChange,
}: {
  floors: string[];
  floorFilter: string;
  statusFilter: ResidentStatusFilter;
  search: string;
  onFloorChange: (floor: string) => void;
  onStatusChange: (status: ResidentStatusFilter) => void;
  onSearchChange: (value: string) => void;
}) {
  const statuses: ResidentStatusFilter[] = ["전체", "일반", "특이사항", "검토 필요"];

  return (
    <AdminCard className="p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        <SearchField value={search} onChange={onSearchChange} placeholder="입소자명을 검색해 주세요" />
        <div className="flex flex-wrap items-center gap-2">
          {floors.map((floor) => (
            <FilterChip key={floor} active={floorFilter === floor} onClick={() => onFloorChange(floor)}>
              {floor}
            </FilterChip>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EDF2F7] pt-4">
        {statuses.map((status) => (
          <FilterChip key={status} active={statusFilter === status} onClick={() => onStatusChange(status)}>
            {status}
          </FilterChip>
        ))}
      </div>
    </AdminCard>
  );
}

function ResidentList({
  residents,
  selectedResidentId,
  onSelect,
  onDelete,
}: {
  residents: Resident[];
  selectedResidentId: string;
  onSelect: (residentId: string) => void;
  onDelete: (residentId: string) => void;
}) {
  return (
    <AdminCard className="p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">Resident List</p>
          <h2 className="mt-1 text-[24px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 800 }}>
            입소자 목록
          </h2>
        </div>
        <span className="rounded-full bg-[#F2F5F8] px-3 py-1.5 text-[13px] text-[#5D6B7B]">{residents.length}명 표시</span>
      </div>

      <div className="mt-5 space-y-3">
        {residents.map((resident) => {
          const selected = selectedResidentId === resident.id;
          return (
            <div
              key={resident.id}
              className={`grid gap-3 rounded-[22px] border p-4 transition lg:grid-cols-[minmax(0,1fr)_150px] ${
                selected ? "border-[#9FC4EA] bg-[#EEF6FF]" : "border-[#DCE6F2] bg-white hover:border-[#BBD2EA]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(resident.id)}
                className="grid min-w-0 gap-3 text-left md:grid-cols-[minmax(140px,1fr)_110px_120px_120px_110px]"
              >
                <div className="min-w-0">
                  <p className="text-[18px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 800 }}>
                    {resident.name}
                  </p>
                  <p className="mt-1 text-[13px] text-[#6B7785]">클릭하면 연결 보호자를 확인합니다</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">층 / 호실</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {resident.floor} · {resident.room}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">생년월일</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {resident.birthDate}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">상태</p>
                  <div className="mt-1">
                    <StatusPill status={resident.status} />
                  </div>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">보호자</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {resident.guardianIds.length}명
                  </p>
                </div>
              </button>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DCE6F2] bg-white text-[#5D6B7B] hover:border-[#BBD2EA] hover:text-[#256FC1]"
                  aria-label={`${resident.name} 수정`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(resident.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F0D8D8] bg-white text-[#C75454] hover:bg-[#FFF0F0]"
                  aria-label={`${resident.name} 삭제`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminCard>
  );
}

function ResidentDetailPanel({
  resident,
  guardians,
}: {
  resident?: Resident;
  guardians: Guardian[];
}) {
  return (
    <AdminCard className="p-5 xl:sticky xl:top-[230px]">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF6FF] text-[#256FC1]">
          <UsersRound className="h-6 w-6" />
        </span>
        <div>
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">Linked Guardians</p>
          <h2 className="mt-1 text-[22px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 800 }}>
            연결 보호자
          </h2>
        </div>
      </div>

      {resident ? (
        <>
          <div className="mt-5 rounded-[22px] bg-[#FBFDFF] p-4">
            <p className="text-[14px] text-[#6B7785]">선택 입소자</p>
            <p className="mt-1 text-[24px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 820 }}>
              {resident.name}
            </p>
            <p className="mt-2 text-[14px] text-[#5D6B7B]">
              {resident.floor} · {resident.room} · 보호자 {guardians.length}명
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {guardians.length > 0 ? (
              guardians.map((guardian) => (
                <div key={guardian.id} className="rounded-[20px] border border-[#DCE6F2] bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[18px] text-[#14233A]" style={{ fontWeight: 800 }}>
                        {guardian.name}
                      </p>
                      <p className="mt-1 text-[14px] text-[#6B7785]">{guardian.relation}</p>
                    </div>
                    <GuardianStatusPill status={guardian.status} />
                  </div>
                  <div className="mt-4 space-y-2 text-[14px] text-[#4E6074]">
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#7890A8]" />
                      {guardian.phone}
                    </p>
                    <p className="flex items-center gap-2">
                      <MessageSquareText className="h-4 w-4 text-[#7890A8]" />
                      {guardian.channel} · 최근 송신 {guardian.lastSent}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[20px] border border-dashed border-[#C9D8E8] bg-[#FBFDFF] p-5 text-[15px] text-[#6B7785]">
                아직 연결된 보호자가 없습니다. 보호자 탭에서 새 보호자를 추가해 주세요.
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="mt-5 rounded-[22px] border border-dashed border-[#C9D8E8] bg-[#FBFDFF] p-5 text-[15px] text-[#6B7785]">
          입소자를 선택하면 보호자 정보가 표시됩니다.
        </div>
      )}
    </AdminCard>
  );
}

function GuardianList({
  guardians,
  residents,
  search,
  onSearchChange,
  onDelete,
}: {
  guardians: Guardian[];
  residents: Resident[];
  search: string;
  onSearchChange: (value: string) => void;
  onDelete: (guardianId: string) => void;
}) {
  const residentMap = useMemo(
    () => new Map(residents.map((resident) => [resident.id, resident])),
    [residents]
  );

  const filteredGuardians = useMemo(() => {
    const keyword = search.trim();
    if (!keyword) {
      return guardians;
    }

    return guardians.filter((guardian) => {
      const linkedResident = residentMap.get(guardian.residentId);
      return [guardian.name, guardian.phone, guardian.relation, linkedResident?.name ?? ""].some((field) =>
        field.includes(keyword)
      );
    });
  }, [guardians, residentMap, search]);

  return (
    <AdminCard className="p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">Guardian List</p>
          <h2 className="mt-1 text-[24px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 800 }}>
            보호자 목록
          </h2>
        </div>
        <SearchField value={search} onChange={onSearchChange} placeholder="보호자명, 연락처, 입소자명 검색" />
      </div>

      <div className="mt-5 space-y-3">
        {filteredGuardians.map((guardian) => {
          const linkedResident = residentMap.get(guardian.residentId);

          return (
            <div
              key={guardian.id}
              className="grid gap-3 rounded-[22px] border border-[#DCE6F2] bg-white p-4 transition hover:border-[#BBD2EA] lg:grid-cols-[minmax(0,1fr)_150px]"
            >
              <div className="grid gap-3 md:grid-cols-[minmax(140px,1fr)_90px_150px_150px_120px]">
                <div>
                  <p className="text-[18px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 800 }}>
                    {guardian.name}
                  </p>
                  <p className="mt-1 text-[13px] text-[#6B7785]">{guardian.phone}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">관계</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {guardian.relation}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">연결 입소자</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {linkedResident ? linkedResident.name : "연결 필요"}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">수신 채널</p>
                  <p className="mt-1 text-[15px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {guardian.channel}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#7A8898]">상태</p>
                  <div className="mt-1">
                    <GuardianStatusPill status={guardian.status} />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DCE6F2] bg-white text-[#5D6B7B] hover:border-[#BBD2EA] hover:text-[#256FC1]"
                  aria-label={`${guardian.name} 수정`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(guardian.id)}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F0D8D8] bg-white text-[#C75454] hover:bg-[#FFF0F0]"
                  aria-label={`${guardian.name} 삭제`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminCard>
  );
}

export function ResidentManagementView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("residents");
  const [residents, setResidents] = useState(initialResidents);
  const [guardians, setGuardians] = useState(initialGuardians);
  const [selectedResidentId, setSelectedResidentId] = useState(initialResidents[0]?.id ?? "");
  const [floorFilter, setFloorFilter] = useState("전체");
  const [statusFilter, setStatusFilter] = useState<ResidentStatusFilter>("전체");
  const [residentSearch, setResidentSearch] = useState("");
  const [guardianSearch, setGuardianSearch] = useState("");

  const floors = useMemo(() => ["전체", ...Array.from(new Set(residents.map((resident) => resident.floor)))], [residents]);

  const filteredResidents = useMemo(() => {
    const keyword = residentSearch.trim();
    return residents.filter((resident) => {
      const floorMatches = floorFilter === "전체" || resident.floor === floorFilter;
      const statusMatches = statusFilter === "전체" || resident.status === statusFilter;
      const keywordMatches = !keyword || [resident.name, resident.room, resident.floor].some((field) => field.includes(keyword));

      return floorMatches && statusMatches && keywordMatches;
    });
  }, [floorFilter, residentSearch, residents, statusFilter]);

  const selectedResident = residents.find((resident) => resident.id === selectedResidentId) ?? filteredResidents[0];
  const selectedGuardians = selectedResident
    ? guardians.filter((guardian) => selectedResident.guardianIds.includes(guardian.id) || guardian.residentId === selectedResident.id)
    : [];

  function handleAddResident() {
    const id = `resident-${Date.now()}`;
    const newResident: Resident = {
      id,
      name: `신규 입소자 ${residents.length + 1}`,
      floor: "3층",
      room: `${320 + residents.length}호`,
      birthDate: "1941.05.10",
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
        resident.id === linkedResident.id ? { ...resident, guardianIds: [...resident.guardianIds, id] } : resident
      )
    );
    setSelectedResidentId(linkedResident.id);
    setActiveTab("guardians");
  }

  function handleDeleteGuardian(guardianId: string) {
    setGuardians((current) => current.filter((guardian) => guardian.id !== guardianId));
    setResidents((current) =>
      current.map((resident) => ({
        ...resident,
        guardianIds: resident.guardianIds.filter((id) => id !== guardianId),
      }))
    );
  }

  return (
    <div className="space-y-6">
      <PageHero residents={residents} guardians={guardians} onAddResident={handleAddResident} onAddGuardian={handleAddGuardian} />

      <div className="flex flex-col gap-4 rounded-[28px] border border-[#DCE6F2] bg-white/80 p-4 shadow-[0_18px_60px_-50px_rgba(28,64,108,0.42)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <InnerTabs activeTab={activeTab} onChange={setActiveTab} />
        <p className="flex items-center gap-2 px-2 text-[15px] text-[#5D6B7B]">
          <Building2 className="h-5 w-5 text-[#7A9BC1]" />
          한결요양원 생활지원팀 기준 데이터
        </p>
      </div>

      {activeTab === "residents" ? (
        <div className="space-y-6">
          <ResidentFilters
            floors={floors}
            floorFilter={floorFilter}
            statusFilter={statusFilter}
            search={residentSearch}
            onFloorChange={setFloorFilter}
            onStatusChange={setStatusFilter}
            onSearchChange={setResidentSearch}
          />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_370px]">
            <ResidentList
              residents={filteredResidents}
              selectedResidentId={selectedResident?.id ?? ""}
              onSelect={setSelectedResidentId}
              onDelete={handleDeleteResident}
            />
            <ResidentDetailPanel resident={selectedResident} guardians={selectedGuardians} />
          </div>
        </div>
      ) : (
        <GuardianList
          guardians={guardians}
          residents={residents}
          search={guardianSearch}
          onSearchChange={setGuardianSearch}
          onDelete={handleDeleteGuardian}
        />
      )}

      <AdminCard className="p-5">
        <div className="flex flex-col gap-3 text-[15px] text-[#5D6B7B] sm:flex-row sm:items-center sm:justify-between">
          <span>등록 정보는 이후 문서 업로드, AI 검토, 보호자 메시지 발송 대상과 자동으로 연결됩니다.</span>
          <a href="/admin/workflow" className="inline-flex items-center gap-1 text-[#256FC1]" style={{ fontWeight: 760 }}>
            문서 업로드로 이동
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </AdminCard>
    </div>
  );
}
