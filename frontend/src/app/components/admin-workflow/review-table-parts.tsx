import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { type SortDirection, type SortField } from "./workflow-cache";
import {
  hasRealNotable,
  statusDotColor,
  type ReviewStatus,
  type SectionState,
} from "./workflow-row-utils";

export function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span
      role="img"
      aria-label={status}
      title={status}
      className={`inline-block h-2.5 w-2.5 rounded-full ${statusDotColor[status]}`}
    />
  );
}
export function SectionStateBadge({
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
export function SectionCell({ section, disabled }: { section: SectionState; disabled: boolean }) {
  if (disabled) {
    return <span className="text-[13px] text-[#A8B1BF]">—</span>;
  }
  return <SectionStateBadge section={section} disabled={false} />;
}

export function SortableHeader({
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

export function Pagination({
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
    <div className="flex items-center justify-center gap-2 bg-white px-4 py-1.5">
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
