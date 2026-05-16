import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GuardianHeader } from "../components/guardian-header";
import { GuardianMonthNavigator } from "../components/guardian-month-navigator";
import { GuardianResidentTabs } from "../components/guardian-resident-tabs";
import { useGuardianResidentDetails } from "../hooks/use-guardian-resident-details";
import {
  KOREAN_WEEKDAY_LABELS,
  formatDateKey,
  formatRecordDateParts as formatDateParts,
  getMonthCalendarDays,
  getMonthValue,
} from "../lib/guardian-date-utils";
import {
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";

function buildDetailHref(resident: GuardianPortalResident, detail: GuardianPortalDetailSummary) {
  const search = new URLSearchParams({ facilityId: String(resident.facilityId) });
  return `/guardian/portal/residents/${detail.residentId}/details/${detail.detailId}?${search.toString()}`;
}

function RecordList({
  title,
  description,
  details,
  selectedResident,
  emptyText,
  pageSize,
  enableDateFilter = false,
}: {
  title: string;
  description: string;
  details: GuardianPortalDetailSummary[];
  selectedResident: GuardianPortalResident | null;
  emptyText: string;
  pageSize?: number;
  enableDateFilter?: boolean;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterYear, setFilterYear] = useState<number | "all">("all");
  const [filterMonth, setFilterMonth] = useState<number | "all">("all");
  const filterYears = Array.from(
    new Set(
      details
        .map((detail) => Number(detail.recordDate.slice(0, 4)))
        .filter((year) => Number.isFinite(year)),
    ),
  ).sort((a, b) => b - a);
  const filteredDetails = enableDateFilter
    ? details.filter((detail) => {
        const [yearText, monthText] = detail.recordDate.split("-");
        const year = Number(yearText);
        const month = Number(monthText);
        return (filterYear === "all" || year === filterYear) && (filterMonth === "all" || month === filterMonth);
      })
    : details;
  const totalPages = pageSize ? Math.max(1, Math.ceil(filteredDetails.length / pageSize)) : 1;
  const visibleDetails = pageSize ? filteredDetails.slice((currentPage - 1) * pageSize, currentPage * pageSize) : filteredDetails;
  const pageStart = Math.min(Math.max(1, currentPage - 2), Math.max(1, totalPages - 4));
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, index) => pageStart + index);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredDetails.length, filterMonth, filterYear, pageSize, selectedResident?.residentId]);

  return (
    <section className="rounded-[12px] border border-[#C6D1DE] bg-white p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-[21px] text-[#13233C]" style={{ fontWeight: 900 }}>
            <ClipboardList className="h-5 w-5 text-[#23734F]" />
            {title}
          </h2>
          <p className="mt-1 text-[14px] text-[#66758A]">{description}</p>
        </div>
        <span className="rounded-full bg-[#EDF5F0] px-3 py-1 text-[13px] text-[#23734F]" style={{ fontWeight: 820 }}>
          {filteredDetails.length}건
        </span>
      </div>

      {enableDateFilter && details.length > 0 ? (
        <div className="mb-4 border-b border-[#E4E9F0] pb-4">
          <button
            type="button"
            onClick={() => setFilterOpen((open) => !open)}
            className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[#C7D1DE] bg-white px-4 text-[14px] text-[#13233C]"
            style={{ fontWeight: 820 }}
            aria-expanded={filterOpen}
          >
            <SlidersHorizontal className="h-4 w-4 text-[#66758A]" />
            필터
            <ChevronDown className={`h-4 w-4 transition ${filterOpen ? "rotate-180" : ""}`} />
          </button>

          {filterOpen ? (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-12 text-[14px] text-[#66758A]">연도</span>
                <button
                  type="button"
                  onClick={() => setFilterYear("all")}
                  className={`h-9 rounded-full border px-4 text-[14px] ${
                    filterYear === "all" ? "border-[#23734F] bg-[#23734F] text-white" : "border-[#C7D1DE] bg-white text-[#344054]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  전체
                </button>
                {filterYears.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => setFilterYear(year)}
                    className={`h-9 rounded-full border px-4 text-[14px] ${
                      filterYear === year ? "border-[#23734F] bg-[#23734F] text-white" : "border-[#C7D1DE] bg-white text-[#344054]"
                    }`}
                    style={{ fontWeight: 820 }}
                  >
                    {year}년
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-12 text-[14px] text-[#66758A]">월</span>
                <button
                  type="button"
                  onClick={() => setFilterMonth("all")}
                  className={`h-9 rounded-full border px-4 text-[14px] ${
                    filterMonth === "all" ? "border-[#23734F] bg-[#23734F] text-white" : "border-[#C7D1DE] bg-white text-[#344054]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  전체
                </button>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => setFilterMonth(month)}
                    className={`h-9 rounded-full border px-4 text-[14px] ${
                      filterMonth === month ? "border-[#23734F] bg-[#23734F] text-white" : "border-[#C7D1DE] bg-white text-[#344054]"
                    }`}
                    style={{ fontWeight: 820 }}
                  >
                    {month}월
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {filteredDetails.length === 0 || !selectedResident ? (
        <p className="rounded-[10px] border border-dashed border-[#CED8E4] bg-[#F8FAFC] p-5 text-[15px] text-[#66758A]">
          {details.length > 0 && enableDateFilter ? "선택한 조건에 맞는 기록이 없습니다." : emptyText}
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {visibleDetails.map((detail) => {
              const date = formatDateParts(detail.recordDate);
              return (
                <li key={detail.detailId}>
                  <a
                    href={buildDetailHref(selectedResident, detail)}
                    className="group flex min-h-[52px] items-center gap-3 rounded-[8px] border border-[#E2E8F0] bg-white px-4 py-2.5 transition hover:border-[#23734F] hover:bg-[#F8FCFA]"
                  >
                    <span className="min-w-0 flex-1 truncate text-[16px] text-[#07162E]" style={{ fontWeight: 860 }}>
                      {date.documentTitle}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D8E1EC] text-[#526072] transition group-hover:border-[#23734F] group-hover:text-[#23734F]">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          {pageSize && totalPages > 1 ? (
            <div className="mt-5 flex items-center justify-center gap-1.5">
              {pageNumbers.map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`h-9 min-w-9 rounded-[8px] px-3 text-[14px] ${
                    page === currentPage ? "bg-[#071D36] text-white" : "border border-[#D8E1EC] bg-white text-[#344054]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage >= totalPages}
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D8E1EC] bg-white text-[#344054] disabled:opacity-40"
                aria-label="다음 페이지"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

export function GuardianRecordsPage() {
  const [monthValue, setMonthValue] = useState(() => getMonthValue());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    residentState,
    detailState,
    errorMessage,
    isLoading,
    setSelectedResidentId,
  } = useGuardianResidentDetails();

  const detailsByDate = useMemo(() => {
    const map = new Map<string, GuardianPortalDetailSummary[]>();
    selectedDetails.forEach((detail) => {
      const next = map.get(detail.recordDate) ?? [];
      next.push(detail);
      map.set(detail.recordDate, next);
    });
    return map;
  }, [selectedDetails]);

  const calendarDays = useMemo(() => getMonthCalendarDays(monthValue), [monthValue]);
  const selectedDateDetails = selectedDate ? detailsByDate.get(selectedDate) ?? [] : [];
  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <GuardianHeader guardianName={guardianName} active="records" />

      <main className="mx-auto w-full max-w-[1440px] px-5 py-6">
        <a
          href="/guardian/portal"
          className="mb-5 inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#C7D1DE] px-3 text-[14px] text-[#13233C] md:hidden"
          style={{ fontWeight: 820 }}
        >
          <ChevronLeft className="h-4 w-4" />
          홈으로
        </a>

        <section className="border-b border-[#DDE5EE] pb-5">
          <h1 className="break-keep text-[34px] leading-tight text-[#07162E] md:text-[44px]" style={{ fontWeight: 930 }}>
            기록 보기
          </h1>
          <p className="mt-3 max-w-[760px] break-keep text-[16px] leading-relaxed text-[#526072]">
            기록이 있는 날짜를 달력에서 확인할 수 있어요.
          </p>
        </section>

        <GuardianResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentState === "error" || detailState === "error" ? (
          <p className="rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
        ) : null}

        <section className={`grid gap-6 ${selectedDate ? "xl:grid-cols-[minmax(0,1fr)_420px]" : ""}`}>
          <section className="rounded-[12px] border border-[#C6D1DE] bg-white p-3 md:p-7">
            <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <GuardianMonthNavigator
                monthValue={monthValue}
                description={selectedDetails.length > 0 ? `전체 ${selectedDetails.length}건의 기록이 있습니다.` : "아직 표시할 기록이 없습니다."}
                onChange={(nextMonth) => {
                  setMonthValue(nextMonth);
                  setSelectedDate(null);
                }}
              />
            </div>

            <div className="grid grid-cols-7 overflow-hidden rounded-[10px] border border-[#D8E1EC]">
              {KOREAN_WEEKDAY_LABELS.map((label) => (
                <div
                  key={label}
                  className={`border-b border-r border-[#D8E1EC] bg-[#F3F6FA] py-3.5 text-center text-[14px] last:border-r-0 ${
                    label === "일" ? "text-[#E04444]" : label === "토" ? "text-[#2D68D8]" : "text-[#46546A]"
                  }`}
                  style={{ fontWeight: 850 }}
                >
                  {label}
                </div>
              ))}
              {calendarDays.map((day, index) => {
                const records = day.date ? detailsByDate.get(day.date) ?? [] : [];
                const selected = day.date === selectedDate;
                const today = day.date === formatDateKey();
                const weekdayIndex = index % 7;
                const dateNumberColor = today
                  ? "bg-[#071D36] text-white"
                  : weekdayIndex === 0
                    ? "text-[#E04444]"
                    : weekdayIndex === 6
                      ? "text-[#2D68D8]"
                      : "text-[#13233C]";
                return (
                  <button
                    key={`${day.date || "empty"}-${index}`}
                    type="button"
                    disabled={!day.currentMonth}
                    onClick={() => {
                      if (day.date) {
                        setSelectedDate((current) => (current === day.date ? null : day.date));
                      }
                    }}
                    className={`flex min-h-[58px] flex-col items-start border-b border-r border-[#D8E1EC] p-1.5 text-left transition sm:min-h-[92px] sm:p-3 md:min-h-[118px] md:p-4 ${
                      selectedDate ? "xl:min-h-[128px]" : "xl:min-h-[176px] min-[1500px]:min-h-[190px]"
                    } ${
                      day.currentMonth ? "bg-white hover:bg-[#F7FAF8]" : "bg-[#F7F9FC]"
                    } ${selected ? "bg-[#E9F5EF] ring-2 ring-inset ring-[#23734F]" : ""}`}
                  >
                    {day.currentMonth ? (
                      <>
                        <span
                          className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[14px] sm:h-8 sm:min-w-8 sm:text-[16px] md:text-[18px] ${dateNumberColor}`}
                          style={{ fontWeight: 850 }}
                        >
                          {day.day}
                        </span>
                        {records.length > 0 ? (
                          <>
                            <span className="mt-auto block h-1.5 w-7 rounded-full bg-[#23734F] sm:hidden" aria-label={`기록 ${records.length}건`} />
                            <span className="mt-3 hidden rounded-[7px] bg-[#23734F] px-2 py-1 text-[12px] text-white sm:block" style={{ fontWeight: 820 }}>
                              기록 {records.length}건
                            </span>
                          </>
                        ) : null}
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
          {selectedDate ? (
            <RecordList
              title="선택한 날짜 기록"
              description="달력에서 선택한 날짜의 기록입니다."
              details={selectedDateDetails}
              selectedResident={selectedResident}
              emptyText="이 날짜에는 등록된 기록이 없습니다."
            />
          ) : null}
        </section>

        <div className="mt-6">
          <RecordList
            title="전체 기록"
            description={isLoading ? "기록을 불러오는 중입니다." : "최근 기록부터 모두 확인할 수 있습니다."}
            details={selectedDetails}
            selectedResident={selectedResident}
            emptyText="아직 등록된 기록이 없습니다."
            pageSize={5}
            enableDateFilter
          />
        </div>
      </main>
    </div>
  );
}
