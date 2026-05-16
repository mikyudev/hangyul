import { Fragment } from "react";
import { ChevronRight, Eye } from "lucide-react";
import { DateField, IconAction, SortHeader, ToolbarShell } from "./send-history-controls";
import {
  type ResidentSendRecord,
  type ResidentSortKey,
  type SendRecord,
  type SortDirection,
  type SortKey,
} from "./send-history-utils";

export function SendFilters({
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

export function SendSheet({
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

export function ResidentSendFilters({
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

export function ResidentSendSheet({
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
