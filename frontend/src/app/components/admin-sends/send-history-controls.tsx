import { Fragment, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Download,
  Inbox,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { type InnerTab, type SortDirection } from "./send-history-utils";

export function ToolbarShell({ children }: { children: ReactNode }) {
  return <div className="px-5 py-4">{children}</div>;
}

export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-[148px] gap-1">
      <span className="text-[11px] text-[#707A89]">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full border border-[#CAD3DF] bg-white px-3 text-[13px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
      />
    </label>
  );
}

export function IconAction({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 w-8 items-center justify-center border border-[#CAD3DF] bg-white text-[#4E5866] transition hover:bg-[#F4F6F8] hover:text-[#172033]"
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
    { id: "batch", label: "발송 단위", icon: Inbox },
    { id: "by-resident", label: "어르신별", icon: UserRound },
  ];

  return (
    <div className="inline-flex border border-[#C9D1DC] bg-[#F4F6F8] p-1">
      {tabs.map((tab, index) => {
        const active = activeTab === tab.id;

        return (
          <Fragment key={tab.id}>
            {index > 0 ? (
              <span aria-hidden="true" className="my-1 w-px self-stretch bg-[#D4DCE7]" />
            ) : null}
            <button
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
          </Fragment>
        );
      })}
    </div>
  );
}

export function SortHeader<TKey extends string>({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: TKey;
  activeKey: TKey;
  direction: SortDirection;
  onSort: (key: TKey) => void;
  align?: "left" | "right" | "center";
}) {
  const active = sortKey === activeKey;
  const Icon = active
    ? direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ChevronsUpDown;

  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={`inline-flex w-full items-center gap-1 text-[12px] text-[#4F5968] transition hover:text-[#172033] ${
        align === "right"
          ? "justify-end"
          : align === "center"
            ? "justify-center"
            : "justify-start"
      }`}
      style={{ fontWeight: 760 }}
    >
      {label}
      <Icon
        className={`h-3.5 w-3.5 ${active ? "text-[#263247]" : "text-[#9AA3AE]"}`}
      />
    </button>
  );
}

export function PageToolbar({
  activeTab,
  onTabChange,
  onExport,
}: {
  activeTab: InnerTab;
  onTabChange: (tab: InnerTab) => void;
  onExport: () => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
            발송 내역
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InnerTabs activeTab={activeTab} onChange={onTabChange} />
          <button
            type="button"
            onClick={onExport}
            className="inline-flex h-10 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 740 }}
          >
            <Download className="h-4 w-4" />
            CSV 내보내기
          </button>
        </div>
      </div>
    </ToolbarShell>
  );
}
