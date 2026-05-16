import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Eye,
  Inbox,
  Loader2,
  RotateCcw,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { NotifBatchItemsModal } from "../components/admin-sends/notif-batch-items-modal";
import { NotifItemDetailModal } from "../components/admin-sends/notif-item-detail-modal";
import {
  buildResidentSendRecords,
  compareText,
  mapUploadToSendRecord,
  parseSendDate,
  withinDateRange,
  type InnerTab,
  type ResidentSendRecord,
  type ResidentSortKey,
  type SendRecord,
  type SortDirection,
  type SortKey,
} from "../components/admin-sends/send-history-utils";
import {
  listNotifUploadItems,
  listNotifUploads,
} from "../lib/notif-history-api";
import { ApiError } from "../lib/api-client";
import { listResidents } from "../lib/management-api";

function ToolbarShell({ children }: { children: ReactNode }) {
  return <div className="px-5 py-4">{children}</div>;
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
            const optionValue =
              typeof option === "string" ? option : option.value;
            const optionLabel =
              typeof option === "string" ? option : option.label;
            return (
              <option key={optionValue} value={optionValue}>
                {optionLabel}
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7C8D]" />
      </span>
    </label>
  );
}

function DateField({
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

function IconAction({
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

function SortHeader<TKey extends string>({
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

function PageToolbar({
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

function SendFilters({
  dateFrom,
  dateTo,
  visibleCount,
  totalCount,
  onDateFromChange,
  onDateToChange,
}: {
  dateFrom: string;
  dateTo: string;
  visibleCount: number;
  totalCount: number;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 xl:flex xl:items-end">
          <DateField label="기간 시작" value={dateFrom} onChange={onDateFromChange} />
          <DateField label="기간 종료" value={dateTo} onChange={onDateToChange} />
        </div>
        <p className="text-[13px] text-[#677180]">
          총 {totalCount}건 중{" "}
          <span className="text-[#172033]" style={{ fontWeight: 760 }}>
            {visibleCount}건
          </span>{" "}
          표시
        </p>
      </div>
    </ToolbarShell>
  );
}

function SendSheet({
  records,
  sortKey,
  sortDirection,
  onSort,
  onView,
}: {
  records: SendRecord[];
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSort: (key: SortKey) => void;
  onView: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2
            className="text-[20px] text-[#172033]"
            style={{ fontWeight: 780 }}
          >
            발송 내역 표
          </h2>
        </div>
        <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
          표 보기
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[940px] w-full border-collapse text-left">
          <thead className="bg-[#EEF1F5]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="w-[160px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="발송 일시"
                  sortKey="date"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="min-w-[200px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="템플릿"
                  sortKey="template"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="w-[180px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="채널"
                  sortKey="channel"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="w-[88px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="대상"
                  sortKey="total"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  align="right"
                />
              </th>
              <th
                className="min-w-[300px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]"
                style={{ fontWeight: 760 }}
              >
                본문 미리보기
              </th>
              <th
                className="w-[80px] px-3 py-3 text-center text-[12px] text-[#4F5968]"
                style={{ fontWeight: 760 }}
              >
                작업
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr
                key={record.id}
                className="border-b border-[#E3E7EE] text-[13px] transition last:border-b-0 hover:bg-[#F8FAFC]"
              >
                <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                  {record.date}
                </td>
                <td
                  className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]"
                  style={{ fontWeight: 760 }}
                >
                  {record.template}
                </td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                  {record.channel}
                </td>
                <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                  {record.total}명
                </td>
                <td className="max-w-[360px] border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                  <p className="line-clamp-1">{record.preview}</p>
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-center">
                    <IconAction
                      label={`${record.template} 상세보기`}
                      icon={Eye}
                      onClick={() => onView(record.id)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {records.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 발송 내역이 없습니다. 필터를 조정해 주세요.
        </div>
      ) : null}
    </div>
  );
}

function ResidentSendFilters({
  dateFrom,
  dateTo,
  visibleCount,
  totalCount,
  onDateFromChange,
  onDateToChange,
}: {
  dateFrom: string;
  dateTo: string;
  visibleCount: number;
  totalCount: number;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 xl:flex xl:items-end">
          <DateField label="기간 시작" value={dateFrom} onChange={onDateFromChange} />
          <DateField label="기간 종료" value={dateTo} onChange={onDateToChange} />
        </div>
        <p className="text-[13px] text-[#677180]">
          총 {totalCount}명 중{" "}
          <span className="text-[#172033]" style={{ fontWeight: 760 }}>
            {visibleCount}명
          </span>{" "}
          표시
        </p>
      </div>
    </ToolbarShell>
  );
}

function ResidentSendSheet({
  records,
  expandedId,
  sortKey,
  sortDirection,
  onSort,
  onToggle,
}: {
  records: ResidentSendRecord[];
  expandedId: string | null;
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  onSort: (key: ResidentSortKey) => void;
  onToggle: (residentId: string) => void;
}) {
  return (
    <div className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2
            className="text-[20px] text-[#172033]"
            style={{ fontWeight: 780 }}
          >
            어르신별 발송 내역
          </h2>
        </div>
        <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
          행을 클릭하면 메시지 이력이 펼쳐집니다
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[960px] w-full border-collapse text-left">
          <thead className="bg-[#EEF1F5]">
            <tr className="border-b border-[#C9D1DC]">
              <th
                className="w-[44px] border-r border-[#D8DEE8] px-3 py-3"
                aria-label="펼치기"
              />
              <th className="min-w-[160px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="어르신"
                  sortKey="name"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="w-[120px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="호실"
                  sortKey="room"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="w-[120px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="누적 발송"
                  sortKey="totalSent"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  align="right"
                />
              </th>
              <th className="w-[180px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader
                  label="최근 발송"
                  sortKey="lastSent"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th
                className="min-w-[200px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]"
                style={{ fontWeight: 760 }}
              >
                주 채널
              </th>
              <th
                className="w-[80px] px-3 py-3 text-center text-[12px] text-[#4F5968]"
                style={{ fontWeight: 760 }}
              >
                작업
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => {
              const expanded = expandedId === record.residentId;

              return (
                <Fragment key={record.residentId}>
                  <tr
                    onClick={() => onToggle(record.residentId)}
                    className={`cursor-pointer border-b border-[#E3E7EE] text-[13px] transition ${
                      expanded ? "bg-[#F0F3FA]" : "bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                      <ChevronRight
                        className={`mx-auto h-4 w-4 text-[#6F7C8D] transition-transform ${
                          expanded ? "rotate-90" : ""
                        }`}
                      />
                    </td>
                    <td
                      className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]"
                      style={{ fontWeight: 760 }}
                    >
                      {record.residentName}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {record.room}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                      {record.totalSent}건
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                      {record.lastSent}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {record.primaryChannel}
                    </td>
                    <td
                      className="px-3 py-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex justify-center">
                        <IconAction
                          label={`${record.residentName} 발송 이력`}
                          icon={Eye}
                          onClick={() => onToggle(record.residentId)}
                        />
                      </div>
                    </td>
                  </tr>
                  {expanded ? (
                    <tr className="border-b border-[#E3E7EE] bg-[#FAFBFC]">
                      <td colSpan={7} className="px-5 py-4">
                        <h3
                          className="text-[15px] text-[#172033]"
                          style={{ fontWeight: 760 }}
                        >
                          {record.residentName} · {record.room} 보호자에게 보낸
                          메시지
                        </h3>
                        <div className="mt-3 overflow-x-auto border border-[#E3E7EE] bg-white">
                          <table className="min-w-[760px] w-full border-collapse text-left text-[13px]">
                            <thead className="bg-[#F4F6F8] text-[12px] text-[#4F5968]">
                              <tr className="border-b border-[#E3E7EE]">
                                <th className="w-[160px] border-r border-[#E3E7EE] px-3 py-2">
                                  발송 일시
                                </th>
                                <th className="min-w-[180px] border-r border-[#E3E7EE] px-3 py-2">
                                  템플릿
                                </th>
                                <th className="w-[160px] border-r border-[#E3E7EE] px-3 py-2">
                                  채널
                                </th>
                                <th className="min-w-[300px] px-3 py-2">
                                  본문 미리보기
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {record.history.map((entry) => (
                                <tr
                                  key={entry.id}
                                  className="border-b border-[#E3E7EE] last:border-b-0"
                                >
                                  <td className="border-r border-[#E3E7EE] px-3 py-2 tabular-nums text-[#303A49]">
                                    {entry.date}
                                  </td>
                                  <td
                                    className="border-r border-[#E3E7EE] px-3 py-2 text-[#172033]"
                                    style={{ fontWeight: 740 }}
                                  >
                                    {entry.template}
                                  </td>
                                  <td className="border-r border-[#E3E7EE] px-3 py-2 text-[#303A49]">
                                    {entry.channel}
                                  </td>
                                  <td className="px-3 py-2 text-[#303A49]">
                                    <p className="line-clamp-1">
                                      {entry.preview}
                                    </p>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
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

      {records.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 어르신이 없습니다. 필터를 조정해 주세요.
        </div>
      ) : null}
    </div>
  );
}

function SendsView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("batch");
  const [records, setRecords] = useState<SendRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUploadId, setSelectedUploadId] = useState<number | null>(null);
  const [selectedNotificationId, setSelectedNotificationId] = useState<number | null>(null);
  const [residentRecords, setResidentRecords] = useState<ResidentSendRecord[]>([]);
  const [residentLoading, setResidentLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [residentDateFrom, setResidentDateFrom] = useState("");
  const [residentDateTo, setResidentDateTo] = useState("");
  const [residentSortKey, setResidentSortKey] =
    useState<ResidentSortKey>("totalSent");
  const [residentSortDirection, setResidentSortDirection] =
    useState<SortDirection>("desc");
  const [expandedResidentId, setExpandedResidentId] = useState<string | null>(
    null,
  );

  const filteredRecords = useMemo(() => {
    const filtered = records.filter((record) => {
      if (!withinDateRange(parseSendDate(record.date), dateFrom, dateTo)) return false;
      return true;
    });

    const direction = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let result = 0;
      if (sortKey === "date")
        result = parseSendDate(a.date) - parseSendDate(b.date);
      if (sortKey === "template") result = compareText(a.template, b.template);
      if (sortKey === "channel") result = compareText(a.channel, b.channel);
      if (sortKey === "total") result = a.total - b.total;
      return result * direction;
    });
  }, [records, dateFrom, dateTo, sortKey, sortDirection]);

  const filteredResidentRecords = useMemo(() => {
    const filtered = residentRecords.filter((record) => {
      if (residentDateFrom || residentDateTo) {
        return record.history.some((entry) =>
          withinDateRange(parseSendDate(entry.date), residentDateFrom, residentDateTo),
        );
      }
      return true;
    });

    const direction = residentSortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let result = 0;
      if (residentSortKey === "name")
        result = compareText(a.residentName, b.residentName);
      if (residentSortKey === "room") result = compareText(a.room, b.room);
      if (residentSortKey === "totalSent") result = a.totalSent - b.totalSent;
      if (residentSortKey === "lastSent")
        result = parseSendDate(a.lastSent) - parseSendDate(b.lastSent);
      return result * direction;
    });
  }, [
    residentRecords,
    residentDateFrom,
    residentDateTo,
    residentSortKey,
    residentSortDirection,
  ]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "date" ? "desc" : "asc");
  }

  function handleResidentSort(key: ResidentSortKey) {
    if (residentSortKey === key) {
      setResidentSortDirection((current) =>
        current === "asc" ? "desc" : "asc",
      );
      return;
    }
    setResidentSortKey(key);
    setResidentSortDirection(
      key === "totalSent" || key === "lastSent" ? "desc" : "asc",
    );
  }

  // API 1: 발송 내역 (엑셀 묶음 단위) 리스트 — 마운트 시 + 날짜 필터 변경 시 재호출
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const result = await listNotifUploads(
          dateFrom || undefined,
          dateTo || undefined,
        );
        if (!cancelled) setRecords(result.uploads.map(mapUploadToSendRecord));
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "발송 내역을 불러오지 못했습니다.";
        setLoadError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dateFrom, dateTo]);

  useEffect(() => {
    if (activeTab !== "by-resident") return;
    let cancelled = false;
    setResidentLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const [uploadResult, residentResult] = await Promise.all([
          listNotifUploads(residentDateFrom || undefined, residentDateTo || undefined),
          listResidents(),
        ]);
        const itemResults = await Promise.all(
          uploadResult.uploads.map((upload) => listNotifUploadItems(upload.uploadId)),
        );
        const items = itemResults.flatMap((result) => result.items);
        if (!cancelled) {
          setResidentRecords(buildResidentSendRecords(items, residentResult.residents));
        }
      } catch (err) {
        if (cancelled) return;
        setResidentRecords([]);
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "어르신별 발송 내역을 불러오지 못했습니다.";
        setLoadError(msg);
      } finally {
        if (!cancelled) setResidentLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, residentDateFrom, residentDateTo]);

  function handleExport() {
  }

  // API 2 호출 트리거: 발송 단위 row의 Eye 클릭 시 batch items 모달 오픈
  function handleView(id: string) {
    const numericId = Number(id);
    if (Number.isFinite(numericId)) {
      setSelectedUploadId(numericId);
    }
  }

  // batch items 모달 안에서 row 클릭 → 상세 모달 오픈 (API 3)
  function handleSelectItem(notificationId: number) {
    setSelectedNotificationId(notificationId);
  }

  function handleToggleResident(residentId: string) {
    setExpandedResidentId((current) =>
      current === residentId ? null : residentId,
    );
  }

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)] divide-y divide-[#E3E7EE]">
      <PageToolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onExport={handleExport}
      />

      {loadError ? (
        <div className="flex items-start gap-2.5 border-b border-[#F5C6CB] bg-[#FEF2F2] px-5 py-2.5 text-[13px] text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1 leading-relaxed">{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            aria-label="닫기"
            className="text-[#B91C1C] hover:opacity-70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {activeTab === "batch" ? (
        <>
          <SendFilters
            dateFrom={dateFrom}
            dateTo={dateTo}
            visibleCount={filteredRecords.length}
            totalCount={records.length}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
          />
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              발송 내역을 불러오는 중입니다.
            </div>
          ) : (
            <SendSheet
              records={filteredRecords}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={handleSort}
              onView={handleView}
            />
          )}
        </>
      ) : (
        <>
          <ResidentSendFilters
            dateFrom={residentDateFrom}
            dateTo={residentDateTo}
            visibleCount={filteredResidentRecords.length}
            totalCount={residentRecords.length}
            onDateFromChange={setResidentDateFrom}
            onDateToChange={setResidentDateTo}
          />
          {residentLoading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              어르신별 발송 내역을 불러오는 중입니다.
            </div>
          ) : (
            <ResidentSendSheet
              records={filteredResidentRecords}
              expandedId={expandedResidentId}
              sortKey={residentSortKey}
              sortDirection={residentSortDirection}
              onSort={handleResidentSort}
              onToggle={handleToggleResident}
            />
          )}
        </>
      )}

      <NotifBatchItemsModal
        uploadId={selectedUploadId}
        onClose={() => setSelectedUploadId(null)}
        onSelectItem={handleSelectItem}
      />
      <NotifItemDetailModal
        notificationId={selectedNotificationId}
        onClose={() => setSelectedNotificationId(null)}
      />
    </section>
  );
}

export function AdminSendsPage() {
  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
            <SendsView />
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
