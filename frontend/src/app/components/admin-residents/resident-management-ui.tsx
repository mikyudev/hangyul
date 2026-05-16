import { type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { ConsentStatus } from "../../lib/management-api";
import {
  consentStatusClass,
  consentStatusLabel,
  type GuardianConsentToggleValue,
  type InnerTab,
  type ResidentSortKey,
  type SortDirection,
} from "./resident-management-utils";
export function TableInput({
  value,
  onChange,
  className = "",
  pattern,
  title,
  inputMode,
  type = "text",
  autoComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  pattern?: string;
  title?: string;
  inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
  type?: "text" | "tel";
  autoComplete?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      pattern={pattern}
      title={title}
      inputMode={inputMode}
      autoComplete={autoComplete}
      className={`h-8 w-full min-w-0 border border-[#CAD3DF] bg-white px-2 text-[12.5px] text-[#172033] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12 ${className}`}
    />
  );
}

export function TableSelect<T extends string>({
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

export function DataPager({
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

export function GuardianStatusPill({ status }: { status: ConsentStatus }) {
  return (
    <span
      className={`inline-flex min-w-[76px] justify-center rounded px-2 py-1 text-[12px] ${consentStatusClass[status]}`}
      style={{ fontWeight: 720 }}
    >
      {consentStatusLabel[status]}
    </span>
  );
}

export function ConsentToggleButton({
  residentId,
  guardianId,
  status,
  onToggle,
}: {
  residentId: string;
  guardianId: string;
  status: ConsentStatus;
  onToggle: (residentId: string, guardianId: string, next: GuardianConsentToggleValue) => void;
}) {
  const isConsented = status === "CONSENTED";
  const isRevoked = status === "REVOKED";
  const consentedClass = isConsented
    ? "bg-[#E6F3E9] text-[#1E6F37] border-[#9CCFA9]"
    : "bg-white text-[#6F7C8D] border-[#D8DEE8] hover:bg-[#F4F6F8]";
  const revokedClass = isRevoked
    ? "bg-[#FFF2DA] text-[#9A661F] border-[#E7BE85]"
    : "bg-white text-[#6F7C8D] border-[#D8DEE8] hover:bg-[#F4F6F8]";
  return (
    <div className="inline-flex gap-1">
      <button
        type="button"
        aria-pressed={isConsented}
        onClick={(event) => {
          event.stopPropagation();
          if (isConsented) return;
          onToggle(residentId, guardianId, "CONSENTED");
        }}
        className={`inline-flex min-w-[68px] justify-center rounded border px-2 py-1 text-[11.5px] transition ${consentedClass}`}
        style={{ fontWeight: 720 }}
      >
        알림톡 승인
      </button>
      <button
        type="button"
        aria-pressed={!isConsented}
        onClick={(event) => {
          event.stopPropagation();
          if (isRevoked) return;
          onToggle(residentId, guardianId, "REVOKED");
        }}
        className={`inline-flex min-w-[68px] justify-center rounded border px-2 py-1 text-[11.5px] transition ${revokedClass}`}
        style={{ fontWeight: 720 }}
      >
        알림톡 미승인
      </button>
    </div>
  );
}

export function ToolbarShell({ children }: { children: ReactNode }) {
  return (
    <section className="border border-[#D8DEE8] bg-white px-5 py-4">
      {children}
    </section>
  );
}

export function SearchField({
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

export function SelectField({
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

export function IconAction({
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

export function InnerTabs({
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

export function PageToolbar({
  activeTab,
  onTabChange,
}: {
  activeTab: InnerTab;
  onTabChange: (tab: InnerTab) => void;
}) {
  const title = activeTab === "guardians" ? "보호자 데이터 관리" : "입소자 데이터 관리";

  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InnerTabs activeTab={activeTab} onChange={onTabChange} />
        </div>
      </div>
    </ToolbarShell>
  );
}

export function SortHeader({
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
