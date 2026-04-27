import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw, Search } from "lucide-react";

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

type StatusFilter = "전체" | ResidentPreviewStatus;
type SortMode = "가나다순" | "호실순";

type ExtractionFilters = {
  query: string;
  floor: string;
  roomRange: string;
  status: StatusFilter;
  sort: SortMode;
};

const PAGE_SIZE = 10;

const initialFilters: ExtractionFilters = {
  query: "",
  floor: "전체",
  roomRange: "전체",
  status: "전체",
  sort: "가나다순",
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
      ? "bg-[#EAF5EE] text-[#276F4E]"
      : status === "처리 중"
        ? "bg-[#EEF6FF] text-[#256FC1]"
        : "bg-[#FFF3E1] text-[#996118]";

  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-4 py-2 text-[14px] ${className}`} style={{ fontWeight: 800 }}>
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
      <span className="mb-1.5 block text-[13px] text-[#667486]" style={{ fontWeight: 760 }}>
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full appearance-none rounded-lg border border-[#CFE0F2] bg-white px-3 pr-9 text-[15px] text-[#14233A] outline-none transition focus:border-[#256FC1] focus:ring-4 focus:ring-[#256FC1]/10"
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
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8898]" />
      </span>
    </label>
  );
}

function ExtractionFilterBar({
  filters,
  floors,
  onFiltersChange,
  onReset,
}: {
  filters: ExtractionFilters;
  floors: string[];
  onFiltersChange: (filters: ExtractionFilters) => void;
  onReset: () => void;
}) {
  const setFilter = <Key extends keyof ExtractionFilters>(key: Key, value: ExtractionFilters[Key]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <div className="border-b border-[#DCE6F2] bg-[#F7FAFE] p-4 lg:p-5">
      <div className="grid gap-3 xl:grid-cols-[minmax(280px,1fr)_150px_180px_150px_150px_auto]">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[13px] text-[#667486]" style={{ fontWeight: 760 }}>
            어르신별 검색
          </span>
          <span className="flex h-11 min-w-0 items-center rounded-lg border border-[#CFE0F2] bg-white px-3 transition focus-within:border-[#256FC1] focus-within:ring-4 focus-within:ring-[#256FC1]/10">
            <Search className="h-5 w-5 text-[#7A8898]" />
            <input
              value={filters.query}
              onChange={(event) => setFilter("query", event.target.value)}
              className="min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none placeholder:text-[#9AA9B6]"
              placeholder="이름 또는 방 번호 검색"
            />
          </span>
        </label>

        <SelectField label="층별 필터" value={filters.floor} onChange={(value) => setFilter("floor", value)} options={["전체", ...floors]} />
        <SelectField label="호실별 필터" value={filters.roomRange} onChange={(value) => setFilter("roomRange", value)} options={roomRanges} />
        <SelectField label="상태 필터" value={filters.status} onChange={(value) => setFilter("status", value as StatusFilter)} options={["전체", "정상", "확인 필요"]} />
        <SelectField label="정렬" value={filters.sort} onChange={(value) => setFilter("sort", value as SortMode)} options={["가나다순", "호실순"]} />

        <button
          type="button"
          onClick={onReset}
          className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#DCE6F2] bg-white px-4 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
          style={{ fontWeight: 760 }}
        >
          <RotateCcw className="h-4 w-4" />
          초기화
        </button>
      </div>
    </div>
  );
}

function ResidentPreviewTable({
  rows,
  expandedId,
  onToggleRow,
}: {
  rows: ResidentPreviewRecord[];
  expandedId: string | null;
  onToggleRow: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead className="bg-white text-[15px] text-[#667486]">
          <tr>
            {["어르신 이름", "호실", "케어 기록", "프로그램", "상담일지", "상태"].map((head) => (
              <th key={head} className="border-b border-[#DCE6F2] px-5 py-4" style={{ fontWeight: 820 }}>
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E6EEF7] bg-white">
          {rows.map((resident) => {
            const expanded = expandedId === resident.id;
            return (
              <Fragment key={resident.id}>
                <tr
                  onClick={() => onToggleRow(resident.id)}
                  className={`cursor-pointer transition hover:bg-[#F7FAFE] ${expanded ? "bg-[#F7FAFE]" : ""}`}
                >
                  <td className="px-5 py-5">
                    <p className="text-[19px] text-[#14233A]" style={{ fontWeight: 840 }}>
                      {resident.name}
                    </p>
                    <p className="mt-1 text-[13px] text-[#7A8898]">{resident.floor}</p>
                  </td>
                  <td className="px-5 py-5 text-[17px] text-[#253B55]" style={{ fontWeight: 780 }}>
                    {resident.room}
                  </td>
                  <td className="max-w-[280px] px-5 py-5 text-[16px] leading-relaxed text-[#253B55]">{resident.care}</td>
                  <td className="max-w-[240px] px-5 py-5 text-[16px] leading-relaxed text-[#253B55]">{resident.program}</td>
                  <td className="max-w-[240px] px-5 py-5 text-[16px] leading-relaxed text-[#253B55]">{resident.consultation}</td>
                  <td className="px-5 py-5">
                    <StatusBadge status={resident.status} />
                  </td>
                </tr>
                {expanded ? (
                  <tr className="bg-[#FBFDFF]">
                    <td colSpan={6} className="px-5 pb-5">
                      <div className="rounded-lg border border-[#DCE6F2] bg-white p-4">
                        <p className="text-[15px] text-[#253B55]" style={{ fontWeight: 800 }}>
                          원본 추출 상세
                        </p>
                        <div className="mt-3 grid gap-3 md:grid-cols-3">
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
    <div className="rounded-lg bg-[#F6FAFE] p-3">
      <p className="text-[12px] text-[#667486]">{label}</p>
      <p className="mt-1 text-[15px] leading-relaxed text-[#14233A]">{value}</p>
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
    <div className="flex flex-col gap-3 border-t border-[#DCE6F2] bg-white px-5 py-4 md:flex-row md:items-center md:justify-between">
      <p className="text-[14px] text-[#667486]">
        총 <span className="text-[#14233A]" style={{ fontWeight: 800 }}>{totalCount}</span>명 중 현재 페이지{" "}
        <span className="text-[#14233A]" style={{ fontWeight: 800 }}>{currentCount}</span>명 표시
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE6F2] bg-white text-[#4E6074] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageNumbers(totalPages).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            aria-current={pageNumber === page ? "page" : undefined}
            className={`h-10 min-w-10 rounded-lg px-3 text-[15px] ${
              pageNumber === page ? "bg-[#256FC1] text-white" : "border border-[#DCE6F2] bg-white text-[#4E6074]"
            }`}
            style={{ fontWeight: 780 }}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE6F2] bg-white text-[#4E6074] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function EmptyResults() {
  return (
    <div className="flex min-h-[320px] items-center justify-center border-t border-[#DCE6F2] bg-white p-8 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-[#F2F5F8] text-[#7A8898]">
          <Search className="h-6 w-6" />
        </div>
        <p className="mt-4 text-[20px] text-[#14233A]" style={{ fontWeight: 820 }}>
          조건에 맞는 어르신이 없습니다
        </p>
        <p className="mt-2 text-[15px] text-[#667486]">검색어 또는 필터 조건을 다시 확인해 주세요.</p>
      </div>
    </div>
  );
}

export function ExtractionPreviewPage({ records }: { records: ResidentPreviewRecord[] }) {
  const [filters, setFilters] = useState<ExtractionFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const floors = useMemo(() => Array.from(new Set(records.map((record) => record.floor))).sort((a, b) => a.localeCompare(b, "ko-KR")), [records]);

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

        return matchesQuery && matchesFloor && matchesRoom && matchesStatus;
      })
      .sort((a, b) => {
        if (filters.sort === "호실순") return roomNumber(a.room) - roomNumber(b.room);
        return a.name.localeCompare(b.name, "ko-KR");
      });
  }, [filters, records]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const pagedRecords = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
    setExpandedId(null);
  }, [filters]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="overflow-hidden rounded-lg border border-[#DCE6F2] bg-white">
      <div className="flex flex-col gap-4 bg-[#F7FAFE] px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-[28px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 860 }}>
            어르신별 추출 미리보기
          </h3>
          <p className="mt-2 text-[17px] leading-relaxed text-[#667486]">이름, 방 번호, 원본 항목이 맞게 들어왔는지 확인합니다.</p>
        </div>
        <div className="rounded-lg border border-[#DCE6F2] bg-white px-4 py-3">
          <p className="text-[13px] text-[#667486]">현재 결과</p>
          <p className="mt-1 text-[24px] text-[#14233A]" style={{ fontWeight: 860 }}>
            {filteredRecords.length}명
          </p>
        </div>
      </div>

      <ExtractionFilterBar filters={filters} floors={floors} onFiltersChange={setFilters} onReset={() => setFilters(initialFilters)} />

      {pagedRecords.length > 0 ? (
        <ResidentPreviewTable
          rows={pagedRecords}
          expandedId={expandedId}
          onToggleRow={(id) => setExpandedId((currentId) => (currentId === id ? null : id))}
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
