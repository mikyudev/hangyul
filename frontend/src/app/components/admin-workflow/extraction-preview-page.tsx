import { Fragment, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PencilLine,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

export type ResidentPreviewStatus = "정상" | "확인 필요";

export type ResidentPreviewRecord = {
  id: string;
  name: string;
  room: string;
  floor: string;
  care: string;
  program: string;
  consultation: string;
  status: ResidentPreviewStatus;
};

export type DraftGroupSummary = {
  id: string;
  title: string;
  count: number;
  residents: string[];
  message: string;
  status: string;
};

type StatusFilter = "전체" | ResidentPreviewStatus;
type SortDirection = "오름차순" | "내림차순";

type ExtractionFilters = {
  query: string;
  floor: string;
  roomRange: string;
  status: StatusFilter;
  group: string;
  program: string;
  sortDirection: SortDirection;
};

const PAGE_SIZE = 10;

const initialFilters: ExtractionFilters = {
  query: "",
  floor: "전체",
  roomRange: "전체",
  status: "전체",
  group: "전체",
  program: "전체",
  sortDirection: "오름차순",
};

const roomRanges = [
  { value: "전체", label: "전체 호실" },
  { value: "201-210", label: "201호~210호" },
  { value: "301-310", label: "301호~310호" },
  { value: "311-320", label: "311호~320호" },
  { value: "401-410", label: "401호~410호" },
  { value: "411-420", label: "411호~420호" },
];

function roomNumber(room: string) {
  return Number(room.replace(/\D/g, ""));
}

function isRoomInRange(room: string, range: string) {
  if (range === "전체") return true;
  const [from, to] = range.split("-").map(Number);
  const number = roomNumber(room);
  return number >= from && number <= to;
}

function pageNumbers(totalPages: number) {
  return Array.from({ length: totalPages }, (_, index) => index + 1);
}

export function StatusBadge({ status }: { status: string }) {
  const className =
    status === "검증 완료" || status === "정상"
      ? "bg-[#E9F1EC] text-[#2F6B48]"
      : status === "처리 중"
        ? "bg-[#EEF1F5] text-[#263247]"
        : "bg-[#FFF2DA] text-[#A86516]";

  return (
    <span className={`inline-flex shrink-0 items-center px-2.5 py-0.5 text-[12px] ${className}`} style={{ fontWeight: 760 }}>
      {status}
    </span>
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
  options: string[] | Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[12px] text-[#667486]" style={{ fontWeight: 720 }}>
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-full appearance-none border border-[#CAD3DF] bg-white px-3 pr-8 text-[13px] text-[#14233A] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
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
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A8898]" />
      </span>
    </label>
  );
}

function GroupChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-2 border px-3 text-[12px] transition ${
        active
          ? "border-[#263247] bg-[#263247] text-white"
          : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
      }`}
      style={{ fontWeight: 720 }}
    >
      {label}
      <span className={`text-[11px] ${active ? "text-white/80" : "text-[#7A8898]"}`} style={{ fontWeight: 720 }}>
        {count}
      </span>
    </button>
  );
}

function ExtractionFilterBar({
  filters,
  floors,
  programs,
  onFiltersChange,
  onReset,
}: {
  filters: ExtractionFilters;
  floors: string[];
  programs: string[];
  onFiltersChange: (filters: ExtractionFilters) => void;
  onReset: () => void;
}) {
  const setFilter = <Key extends keyof ExtractionFilters>(key: Key, value: ExtractionFilters[Key]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <div className="border-b border-[#E3E7EE] bg-[#FAFBFC] px-4 py-3 lg:px-5">
      <div className="grid gap-2 xl:grid-cols-[minmax(220px,1fr)_120px_140px_120px_minmax(160px,1fr)_128px_auto] xl:items-end">
        <label className="block min-w-0">
          <span className="mb-1 block text-[12px] text-[#667486]" style={{ fontWeight: 720 }}>
            어르신별 검색
          </span>
          <span className="flex h-9 min-w-0 items-center border border-[#CAD3DF] bg-white px-3 transition focus-within:border-[#586A91] focus-within:ring-2 focus-within:ring-[#586A91]/12">
            <Search className="h-4 w-4 text-[#7A8898]" />
            <input
              value={filters.query}
              onChange={(event) => setFilter("query", event.target.value)}
              className="min-w-0 flex-1 bg-transparent px-2 text-[13px] outline-none placeholder:text-[#9AA9B6]"
              placeholder="이름 또는 방 번호 검색"
            />
          </span>
        </label>

        <SelectField label="층" value={filters.floor} onChange={(value) => setFilter("floor", value)} options={["전체", ...floors]} />
        <SelectField label="호실" value={filters.roomRange} onChange={(value) => setFilter("roomRange", value)} options={roomRanges} />
        <SelectField label="상태" value={filters.status} onChange={(value) => setFilter("status", value as StatusFilter)} options={["전체", "정상", "확인 필요"]} />
        <SelectField label="프로그램" value={filters.program} onChange={(value) => setFilter("program", value)} options={["전체", ...programs]} />
        <SelectField
          label="정렬"
          value={filters.sortDirection}
          onChange={(value) => setFilter("sortDirection", value as SortDirection)}
          options={["오름차순", "내림차순"]}
        />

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
    </div>
  );
}

function AdditionalNotePanel({
  scopeLabels,
  targetCount,
  message,
  onMessageChange,
}: {
  scopeLabels: string[];
  targetCount: number;
  message: string;
  onMessageChange: (value: string) => void;
}) {
  return (
    <div className="border-b border-[#E3E7EE] bg-[#FAFBFC] px-4 py-3 lg:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center bg-[#EEF1F5] text-[#263247]">
            <PencilLine className="h-3.5 w-3.5" />
          </span>
          <p className="text-[13px] text-[#253B55]" style={{ fontWeight: 760 }}>
            조회 대상 추가 안내문구
          </p>
          <span className="bg-[#EEF1F5] px-2 py-0.5 text-[11px] text-[#4E5866]" style={{ fontWeight: 720 }}>
            현재 조회 {targetCount}명
          </span>
          <span className="text-[12px] text-[#7A8898]">위 공통 인사말 뒤에 추가됩니다</span>
        </div>
        <button
          type="button"
          className="inline-flex h-8 items-center justify-center border border-[#C9D1DC] bg-white px-3 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
          style={{ fontWeight: 720 }}
        >
          임시 저장
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {scopeLabels.map((label) => (
          <span key={label} className="border border-[#D8DEE8] bg-white px-2 py-1 text-[11px] text-[#4E5866]" style={{ fontWeight: 720 }}>
            {label}
          </span>
        ))}
      </div>

      <textarea
        value={message}
        onChange={(event) => onMessageChange(event.target.value)}
        className="mt-2 min-h-[78px] w-full resize-none border border-[#CAD3DF] bg-white p-3 text-[13px] leading-relaxed text-[#14233A] outline-none focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
        maxLength={200}
        placeholder="예: 오늘 오전 체조에 참여하신 어르신들께는 활동 사진을 함께 전달드립니다."
      />
      <p className="mt-1 text-[11px] text-[#7A8898]">
        층·호실·상태·프로그램 필터로 조회된 대상자에게만 붙는 추가 문구입니다. 민감 표현이 있는지 발송 전 확인해 주세요. ({message.length}/200)
      </p>
    </div>
  );
}

function ResidentPreviewTable({
  rows,
  expandedId,
  onToggleRow,
  onAddPhoto,
  photoCounts,
}: {
  rows: ResidentPreviewRecord[];
  expandedId: string | null;
  onToggleRow: (id: string) => void;
  onAddPhoto: (id: string) => void;
  photoCounts: Record<string, number>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-left">
        <thead className="bg-[#EEF1F5] text-[12px] text-[#4F5968]">
          <tr>
            {["어르신 이름", "호실", "케어 기록", "프로그램", "상담일지", "상태"].map((head) => (
              <th key={head} className="border-b border-[#D8DEE8] px-4 py-2.5" style={{ fontWeight: 760 }}>
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E3E7EE] bg-white">
          {rows.map((resident) => {
            const expanded = expandedId === resident.id;
            const photoCount = photoCounts[resident.id] ?? 0;
            return (
              <Fragment key={resident.id}>
                <tr
                  onClick={() => onToggleRow(resident.id)}
                  className={`cursor-pointer transition hover:bg-[#F4F6F8] ${expanded ? "bg-[#F4F6F8]" : ""}`}
                >
                  <td className="px-4 py-3">
                    <p className="text-[14px] text-[#14233A]" style={{ fontWeight: 780 }}>
                      {resident.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-[11px] text-[#7A8898]">{resident.floor}</span>
                      {photoCount > 0 ? (
                        <span className="inline-flex items-center gap-0.5 bg-[#EEF1F5] px-1.5 py-0.5 text-[10px] text-[#263247]" style={{ fontWeight: 720 }}>
                          <Camera className="h-2.5 w-2.5" />
                          {photoCount}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-[#253B55]" style={{ fontWeight: 720 }}>
                    {resident.room}
                  </td>
                  <td className="max-w-[260px] px-4 py-3 text-[13px] leading-relaxed text-[#4E6074]">{resident.care}</td>
                  <td className="max-w-[220px] px-4 py-3 text-[13px] leading-relaxed text-[#4E6074]">{resident.program}</td>
                  <td className="max-w-[220px] px-4 py-3 text-[13px] leading-relaxed text-[#4E6074]">{resident.consultation}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={resident.status} />
                  </td>
                </tr>
                {expanded ? (
                  <tr className="bg-[#FAFBFC]">
                    <td colSpan={6} className="px-4 pb-3">
                      <div className="border border-[#D8DEE8] bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[12px] text-[#253B55]" style={{ fontWeight: 760 }}>
                            원본 추출 상세
                          </p>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onAddPhoto(resident.id);
                            }}
                            className="inline-flex h-8 items-center gap-1.5 border border-[#263247] bg-white px-3 text-[12px] text-[#263247] transition hover:bg-[#EEF1F5]"
                            style={{ fontWeight: 760 }}
                          >
                            <Camera className="h-3.5 w-3.5" />
                            이 입소자 사진 추가
                          </button>
                        </div>
                        <div className="mt-2 grid gap-2 md:grid-cols-3">
                          <DetailItem label="케어 기록" value={resident.care} />
                          <DetailItem label="프로그램" value={resident.program} />
                          <DetailItem label="상담일지" value={resident.consultation} />
                        </div>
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
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#F6F6F2] p-2.5">
      <p className="text-[11px] text-[#667486]">{label}</p>
      <p className="mt-0.5 text-[13px] leading-relaxed text-[#14233A]">{value}</p>
    </div>
  );
}

function PaginationControls({
  page,
  totalPages,
  totalCount,
  currentCount,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  currentCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-[#D8DEE8] bg-white px-4 py-3 md:flex-row md:items-center md:justify-between">
      <p className="text-[12px] text-[#667486]">
        총 <span className="text-[#14233A]" style={{ fontWeight: 760 }}>{totalCount}</span>명 중{" "}
        <span className="text-[#14233A]" style={{ fontWeight: 760 }}>{currentCount}</span>명 표시
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pageNumbers(totalPages).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            aria-current={pageNumber === page ? "page" : undefined}
            className={`h-8 min-w-8 px-2.5 text-[13px] ${
              pageNumber === page ? "bg-[#263247] text-white" : "border border-[#D8DEE8] bg-white text-[#4E5866]"
            }`}
            style={{ fontWeight: 720 }}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function EmptyResults() {
  return (
    <div className="flex min-h-[240px] items-center justify-center border-t border-[#D8DEE8] bg-white p-6 text-center">
      <div>
        <div className="mx-auto flex h-11 w-11 items-center justify-center bg-[#EEF1F5] text-[#7A8898]">
          <Search className="h-5 w-5" />
        </div>
        <p className="mt-3 text-[15px] text-[#14233A]" style={{ fontWeight: 780 }}>
          조건에 맞는 어르신이 없습니다
        </p>
        <p className="mt-1 text-[12px] text-[#667486]">검색어 또는 필터 조건을 다시 확인해 주세요.</p>
      </div>
    </div>
  );
}

export function ExtractionPreviewPage({
  records,
  groups,
}: {
  records: ResidentPreviewRecord[];
  groups?: DraftGroupSummary[];
}) {
  const [filters, setFilters] = useState<ExtractionFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [additionalMessages, setAdditionalMessages] = useState<Record<string, string>>({});
  const [photoCounts, setPhotoCounts] = useState<Record<string, number>>({});
  const [lastUpload, setLastUpload] = useState<{ count: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const floors = useMemo(
    () => Array.from(new Set(records.map((record) => record.floor))).sort((a, b) => a.localeCompare(b, "ko-KR")),
    [records],
  );

  const programs = useMemo(
    () =>
      Array.from(new Set(records.map((record) => record.program)))
        .filter((program) => !program.includes("불참"))
        .sort((a, b) => a.localeCompare(b, "ko-KR")),
    [records],
  );

  const selectedGroup = useMemo(
    () => (filters.group === "전체" ? null : groups?.find((group) => group.id === filters.group) ?? null),
    [filters.group, groups],
  );

  const activeScopeLabels = useMemo(() => {
    const labels: string[] = [];
    if (selectedGroup) labels.push(`그룹: ${selectedGroup.title}`);
    if (filters.floor !== "전체") labels.push(`층: ${filters.floor}`);
    if (filters.roomRange !== "전체") labels.push(`호실: ${filters.roomRange}`);
    if (filters.status !== "전체") labels.push(`상태: ${filters.status}`);
    if (filters.program !== "전체") labels.push(`프로그램: ${filters.program}`);
    if (filters.query.trim() !== "") labels.push(`검색: ${filters.query.trim()}`);
    return labels.length > 0 ? labels : ["전체 대상"];
  }, [filters, selectedGroup]);

  const additionalMessageKey = useMemo(
    () =>
      [
        filters.group,
        filters.floor,
        filters.roomRange,
        filters.status,
        filters.program,
        filters.query.trim(),
      ].join("|"),
    [filters],
  );

  const filteredRecords = useMemo(() => {
    const query = filters.query.trim().toLowerCase();

    return records
      .filter((record) => {
        const matchesQuery =
          query.length === 0 ||
          record.name.toLowerCase().includes(query) ||
          record.room.toLowerCase().includes(query);
        const matchesFloor = filters.floor === "전체" || record.floor === filters.floor;
        const matchesRoom = isRoomInRange(record.room, filters.roomRange);
        const matchesStatus = filters.status === "전체" || record.status === filters.status;
        const matchesGroup =
          filters.group === "전체" ||
          (selectedGroup?.residents.includes(record.name) ?? false);
        const matchesProgram = filters.program === "전체" || record.program === filters.program;

        return matchesQuery && matchesFloor && matchesRoom && matchesStatus && matchesGroup && matchesProgram;
      })
      .sort((a, b) => {
        const compared = a.name.localeCompare(b.name, "ko-KR");
        return filters.sortDirection === "오름차순" ? compared : compared * -1;
      });
  }, [filters, records, selectedGroup]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const pagedRecords = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filterIsActive =
    filters.query.trim() !== "" ||
    filters.floor !== "전체" ||
    filters.roomRange !== "전체" ||
    filters.status !== "전체" ||
    filters.group !== "전체" ||
    filters.program !== "전체";

  const handleBulkPhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const fileCount = files.length;
    const targetIds = filteredRecords.map((record) => record.id);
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
    setLastUpload({ count: fileCount, total: targetIds.length });
    event.target.value = "";
  };

  const handleAddPhotoToResident = (id: string) => {
    setPhotoCounts((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    setLastUpload({ count: 1, total: 1 });
  };

  useEffect(() => {
    setPage(1);
    setExpandedId(null);
  }, [filters]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="overflow-hidden border border-[#D8DEE8] bg-white">
      <div className="bg-[#FAFBFC] px-4 py-3 lg:px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-[18px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
              어르신별 추출 미리보기
            </h3>
            <p className="mt-0.5 text-[13px] text-[#667486]">
              그룹·필터로 좁힌 어르신들에게 사진을 첨부하고 추가 안내문구를 붙일 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-10 items-center gap-2 border border-[#D8DEE8] bg-white px-3">
              <span className="text-[12px] text-[#667486]" style={{ fontWeight: 720 }}>
                현재 결과
              </span>
              <span className="text-[14px] text-[#14233A]" style={{ fontWeight: 820 }}>
                {filteredRecords.length}명
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={filteredRecords.length === 0}
              className="inline-flex h-10 items-center gap-1.5 bg-[#263247] px-3 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 760 }}
            >
              <Camera className="h-4 w-4" />
              {filterIsActive
                ? `필터된 ${filteredRecords.length}명에게 사진 첨부`
                : `전체 ${filteredRecords.length}명에게 사진 첨부`}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleBulkPhotoUpload}
              className="hidden"
            />
          </div>
        </div>

        {groups && groups.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <GroupChip
              label="전체"
              count={records.length}
              active={filters.group === "전체"}
              onClick={() => setFilters({ ...filters, group: "전체" })}
            />
            {groups.map((group) => (
              <GroupChip
                key={group.id}
                label={group.title}
                count={group.count}
                active={filters.group === group.id}
                onClick={() => setFilters({ ...filters, group: group.id })}
              />
            ))}
          </div>
        ) : null}
      </div>

      <ExtractionFilterBar
        filters={filters}
        floors={floors}
        programs={programs}
        onFiltersChange={setFilters}
        onReset={() => setFilters(initialFilters)}
      />

      {lastUpload ? (
        <div className="flex items-center justify-between gap-3 border-b border-[#D8DEE8] bg-[#EEF1F5] px-4 py-2 lg:px-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#263247]" />
            <p className="text-[12px] text-[#263247]">
              <span style={{ fontWeight: 760 }}>{lastUpload.total}명</span>에게 사진{" "}
              <span style={{ fontWeight: 760 }}>{lastUpload.count}장</span>을 일괄 첨부했습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLastUpload(null)}
            aria-label="닫기"
            className="flex h-6 w-6 items-center justify-center text-[#263247] hover:bg-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {filteredRecords.length > 0 ? (
        <AdditionalNotePanel
          scopeLabels={activeScopeLabels}
          targetCount={filteredRecords.length}
          message={additionalMessages[additionalMessageKey] ?? ""}
          onMessageChange={(value) =>
            setAdditionalMessages((current) => ({ ...current, [additionalMessageKey]: value }))
          }
        />
      ) : null}

      {pagedRecords.length > 0 ? (
        <ResidentPreviewTable
          rows={pagedRecords}
          expandedId={expandedId}
          onToggleRow={(id) => setExpandedId((currentId) => (currentId === id ? null : id))}
          onAddPhoto={handleAddPhotoToResident}
          photoCounts={photoCounts}
        />
      ) : (
        <EmptyResults />
      )}

      <PaginationControls
        page={page}
        totalPages={totalPages}
        totalCount={filteredRecords.length}
        currentCount={pagedRecords.length}
        onPageChange={setPage}
      />
    </div>
  );
}
