import { Search, UsersRound } from "lucide-react";
import { statusFilterOptions, statusMeta, type StatusFilterValue } from "./constants";
import type { ResidentCareDetail } from "./types";

export function CareDetailsSummaryHeader({
  residentCount,
  totalDetails,
  readyCount,
}: {
  residentCount: number;
  totalDetails: number;
  readyCount: number;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="text-[13px] text-[#6B7785]">보호자 알림톡</p>
        <h1 className="mt-1 text-[30px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
          상세 보기 관리
        </h1>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:min-w-[420px]">
        <SummaryCard label="입소자" value={residentCount} />
        <SummaryCard label="상세 기록" value={totalDetails} />
        <SummaryCard label="보기 가능" value={readyCount} emphasize />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: number;
  emphasize?: boolean;
}) {
  return (
    <div className="border border-[#D8DEE8] bg-white p-4">
      <p className="text-[12px] text-[#6B7785]">{label}</p>
      <p
        className={`mt-1 text-[22px] ${emphasize ? "text-[#3F7251]" : "text-[#172033]"}`}
        style={{ fontWeight: 820 }}
      >
        {value}
      </p>
    </div>
  );
}

export function ResidentListPanel({
  residents,
  filteredCount,
  selectedResidentId,
  query,
  statusFilter,
  firstVisibleIndex,
  lastVisibleIndex,
  loadError,
  currentPage,
  pageCount,
  pageNumbers,
  onQueryChange,
  onStatusFilterChange,
  onResidentSelect,
  onPageChange,
}: {
  residents: ResidentCareDetail[];
  filteredCount: number;
  selectedResidentId?: string;
  query: string;
  statusFilter: StatusFilterValue;
  firstVisibleIndex: number;
  lastVisibleIndex: number;
  loadError: string;
  currentPage: number;
  pageCount: number;
  pageNumbers: number[];
  onQueryChange: (value: string) => void;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  onResidentSelect: (residentId: string) => void;
  onPageChange: (page: number) => void;
}) {
  return (
    <section className="border border-[#D8DEE8] bg-white">
      <div className="border-b border-[#E1E6ED] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
              입소자 목록
            </h2>
            <p className="mt-1 text-[12px] text-[#6B7785]">
              {filteredCount === 0
                ? "0명 표시"
                : `${firstVisibleIndex}-${lastVisibleIndex}명 표시 · 전체 ${filteredCount}명`}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center bg-[#EEF1F5] text-[#263247]">
            <UsersRound className="h-5 w-5" />
          </span>
        </div>

        <label className="mt-3 flex h-10 items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFD] px-3">
          <Search className="h-4 w-4 text-[#7A8898]" />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="이름, 호실, 최근 기록일 검색"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#172033] outline-none placeholder:text-[#9AA5B1]"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {statusFilterOptions.map((option) => {
            const selected = statusFilter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onStatusFilterChange(option.value)}
                className={`h-8 border px-2.5 text-[12px] transition ${
                  selected
                    ? "border-[#3F7251] bg-[#E9F1EC] text-[#3F7251]"
                    : "border-[#E1E6ED] bg-white text-[#6B7785] hover:border-[#C7DBCC]"
                }`}
                style={{ fontWeight: selected ? 760 : 620 }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-[#E1E6ED]">
        {residents.map((resident) => (
          <ResidentListItem
            key={resident.residentId}
            resident={resident}
            selected={resident.residentId === selectedResidentId}
            onSelect={onResidentSelect}
          />
        ))}
        {filteredCount === 0 ? (
          <div className="px-4 py-10 text-center text-[14px] text-[#6B7785]">
            {loadError || "승인된 상세 기록이 없습니다."}
          </div>
        ) : null}
      </div>

      {filteredCount > 0 ? (
        <ResidentPager
          currentPage={currentPage}
          pageCount={pageCount}
          pageNumbers={pageNumbers}
          onPageChange={onPageChange}
        />
      ) : null}
    </section>
  );
}

function ResidentListItem({
  resident,
  selected,
  onSelect,
}: {
  resident: ResidentCareDetail;
  selected: boolean;
  onSelect: (residentId: string) => void;
}) {
  const latest = resident.details[0];
  const meta = latest ? statusMeta[latest.status] : null;

  return (
    <button
      type="button"
      onClick={() => onSelect(resident.residentId)}
      className={`flex min-h-[68px] w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition ${
        selected
          ? "border-l-[#3F7251] bg-[#F4FAF6]"
          : "border-l-transparent bg-white hover:border-l-[#C7DBCC] hover:bg-[#FAFCFA]"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
          {resident.name}
        </p>
        <p className="mt-1 truncate text-[12px] text-[#6B7785]">
          {resident.room} · {resident.latestSent === "-" ? "상세기록 없음" : `최근 ${resident.latestSent}`}
        </p>
      </div>
      <div className="shrink-0 text-right">
        {meta ? (
          <span className={`inline-flex rounded px-2 py-1 text-[11px] ${meta.className}`}>
            {meta.label}
          </span>
        ) : (
          <span className="inline-flex rounded bg-[#F4F6F8] px-2 py-1 text-[11px] text-[#6B7785]">
            기록 없음
          </span>
        )}
        <p className="mt-1 text-[12px] text-[#6B7785]">기록 {resident.details.length}건</p>
      </div>
    </button>
  );
}

function ResidentPager({
  currentPage,
  pageCount,
  pageNumbers,
  onPageChange,
}: {
  currentPage: number;
  pageCount: number;
  pageNumbers: number[];
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[#E1E6ED] bg-[#FAFBFD] px-3 py-3">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="h-8 border border-[#D8DEE8] bg-white px-2.5 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7] disabled:cursor-not-allowed disabled:opacity-40"
      >
        이전
      </button>

      <div className="flex min-w-0 items-center justify-center gap-1">
        {pageNumbers[0] > 1 ? (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="h-8 min-w-8 border border-[#D8DEE8] bg-white px-2 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7]"
            >
              1
            </button>
            <span className="px-1 text-[12px] text-[#9AA5B1]">...</span>
          </>
        ) : null}

        {pageNumbers.map((page) => {
          const selected = page === currentPage;

          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`h-8 min-w-8 border px-2 text-[12px] transition ${
                selected
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D8DEE8] bg-white text-[#4E5866] hover:border-[#AEB9C7]"
              }`}
              style={{ fontWeight: selected ? 760 : 620 }}
            >
              {page}
            </button>
          );
        })}

        {pageNumbers[pageNumbers.length - 1] < pageCount ? (
          <>
            <span className="px-1 text-[12px] text-[#9AA5B1]">...</span>
            <button
              type="button"
              onClick={() => onPageChange(pageCount)}
              className="h-8 min-w-8 border border-[#D8DEE8] bg-white px-2 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7]"
            >
              {pageCount}
            </button>
          </>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(pageCount, currentPage + 1))}
        disabled={currentPage === pageCount}
        className="h-8 border border-[#D8DEE8] bg-white px-2.5 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7] disabled:cursor-not-allowed disabled:opacity-40"
      >
        다음
      </button>
    </div>
  );
}
