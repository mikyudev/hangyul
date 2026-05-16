import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Home,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../lib/auth-api";
import {
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";

const BRAND_NAME = "한결";
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path
        fill="currentColor"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
      />
      <path
        fill="currentColor"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
      />
      <path
        fill="currentColor"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
      />
    </svg>
  );
}

function formatDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getMonthValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthTitle(monthValue: string) {
  const [year, month] = monthValue.split("-");
  return `${year}년 ${Number(month)}월`;
}

function shiftMonth(monthValue: string, amount: number) {
  const [yearText, monthText] = monthValue.split("-");
  const date = new Date(Number(yearText), Number(monthText) - 1 + amount, 1);
  return getMonthValue(date);
}

function getMonthButtonLabel(monthValue: string) {
  return monthValue === getMonthValue() ? "이번 달" : formatMonthTitle(monthValue);
}

function MonthNavigator({
  monthValue,
  recordCount,
  onChange,
}: {
  monthValue: string;
  recordCount: number;
  onChange: (monthValue: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [yearText, monthText] = monthValue.split("-");
  const selectedYear = Number(yearText);
  const selectedMonth = Number(monthText);
  const currentYear = new Date().getFullYear();
  const [pickerYear, setPickerYear] = useState(Number.isFinite(selectedYear) ? selectedYear : currentYear);

  useEffect(() => {
    if (pickerOpen) {
      setPickerYear(Number.isFinite(selectedYear) ? selectedYear : currentYear);
    }
  }, [currentYear, pickerOpen, selectedYear]);

  const years = Array.from(
    new Set([currentYear - 1, currentYear, currentYear + 1, pickerYear - 1, pickerYear, pickerYear + 1]),
  ).sort((a, b) => a - b);

  const selectMonth = (year: number, month: number) => {
    onChange(`${year}-${String(month).padStart(2, "0")}`);
    setPickerOpen(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, -1))}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#C7D1DE] bg-white text-[#13233C]"
          aria-label="이전 달"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen((open) => !open)}
          className="flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-[8px] border border-[#C7D1DE] bg-white px-4 text-[15px] text-[#07162E] shadow-[0_12px_24px_-22px_rgba(15,34,62,0.5)]"
          style={{ fontWeight: 880 }}
          aria-expanded={pickerOpen}
        >
          {getMonthButtonLabel(monthValue)}
          <ChevronDown className={`h-4 w-4 transition ${pickerOpen ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={() => onChange(shiftMonth(monthValue, 1))}
          className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#C7D1DE] bg-white text-[#13233C]"
          aria-label="다음 달"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-2 text-[14px] text-[#66758A]">
        {recordCount > 0 ? `전체 ${recordCount}건의 기록이 있습니다.` : "아직 표시할 기록이 없습니다."}
      </p>

      {pickerOpen ? (
        <div className="absolute left-0 top-[calc(100%+10px)] z-20 w-[308px] rounded-[12px] border border-[#C7D1DE] bg-white p-4 shadow-[0_24px_54px_-34px_rgba(15,34,62,0.45)]">
          <div className="flex items-center justify-between gap-2">
            {years.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => setPickerYear(year)}
                className={`h-9 rounded-[8px] px-3 text-[14px] ${
                  year === pickerYear ? "bg-[#071D36] text-white" : "bg-[#F3F6FA] text-[#344054]"
                }`}
                style={{ fontWeight: 820 }}
              >
                {year}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => {
              const value = `${pickerYear}-${String(month).padStart(2, "0")}`;
              const selected = pickerYear === selectedYear && month === selectedMonth;
              const current = value === getMonthValue();
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => selectMonth(pickerYear, month)}
                  className={`h-10 rounded-[8px] border text-[14px] ${
                    selected
                      ? "border-[#23734F] bg-[#23734F] text-white"
                      : current
                        ? "border-[#BFDCC8] bg-[#EDF7F1] text-[#23734F]"
                        : "border-[#E1E7EF] bg-white text-[#344054] hover:border-[#23734F]"
                  }`}
                  style={{ fontWeight: 820 }}
                >
                  {current ? "이번 달" : `${month}월`}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatDateParts(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return { monthDay: dateText, weekday: "", display: dateText };
  }
  const monthDay = `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
  const weekday = WEEKDAY_LABELS[date.getDay()];
  return {
    monthDay,
    weekday,
    display: `${monthDay} (${weekday})`,
  };
}

function buildDetailHref(resident: GuardianPortalResident, detail: GuardianPortalDetailSummary) {
  const search = new URLSearchParams({ facilityId: String(resident.facilityId) });
  return `/guardian/portal/residents/${detail.residentId}/details/${detail.detailId}?${search.toString()}`;
}

function sortDetails(details: GuardianPortalDetailSummary[]) {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return b.detailId - a.detailId;
  });
}

function getCalendarDays(monthValue: string) {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const days: Array<{ date: string; day: number; currentMonth: boolean }> = [];
  if (!Number.isFinite(year) || !Number.isFinite(month)) return days;

  const firstDay = new Date(year, month - 1, 1);
  const lastDate = new Date(year, month, 0).getDate();
  for (let index = 0; index < firstDay.getDay(); index += 1) {
    days.push({ date: "", day: 0, currentMonth: false });
  }
  for (let day = 1; day <= lastDate; day += 1) {
    days.push({
      date: `${yearText}-${monthText}-${String(day).padStart(2, "0")}`,
      day,
      currentMonth: true,
    });
  }
  while (days.length % 7 !== 0) {
    days.push({ date: "", day: 0, currentMonth: false });
  }
  return days;
}

function NotificationBell() {
  return (
    <span className="relative inline-flex h-10 w-10 items-center justify-center">
      <Bell className="h-6 w-6 text-[#0B1D38]" />
      <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F04452] px-1 text-[11px] leading-none text-white">
        3
      </span>
    </span>
  );
}

function ResidentTabs({
  residents,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  return (
    <div className="flex gap-2.5 overflow-x-auto py-3">
      {residents.map((resident) => {
        const selected = resident.residentId === selectedResidentId;
        return (
          <button
            key={resident.residentId}
            type="button"
            onClick={() => onSelect(resident.residentId)}
            className={`min-h-[52px] shrink-0 rounded-[10px] border px-6 text-[16px] transition ${
              selected
                ? "border-[#23734F] bg-[#23734F] text-white shadow-[0_14px_24px_-20px_rgba(35,115,79,0.8)]"
                : "border-[#C7D1DE] bg-white text-[#2D3A4D] hover:border-[#23734F]"
            }`}
            style={{ fontWeight: 840 }}
          >
            {resident.residentName}
            {resident.room ? <span className={selected ? "ml-2 text-white/78" : "ml-2 text-[#66758A]"}>{resident.room}</span> : null}
          </button>
        );
      })}
    </div>
  );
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
                    className="group flex min-h-[56px] items-center gap-3 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 transition hover:border-[#23734F] hover:bg-[#F8FCFA]"
                  >
                    <span className="flex w-[96px] shrink-0 items-center justify-center border-r border-[#E1E7EF] pr-3">
                      <span className="text-[16px] leading-tight text-[#07162E]" style={{ fontWeight: 900 }}>
                        {date.display}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1" />
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8E1EC] text-[#526072] transition group-hover:border-[#23734F] group-hover:text-[#23734F]">
                      <ChevronRight className="h-5 w-5" />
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
  const [guardianName, setGuardianName] = useState("보호자");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [detailsByResidentId, setDetailsByResidentId] = useState<Record<number, GuardianPortalDetailSummary[]>>({});
  const [residentState, setResidentState] = useState<LoadState>("idle");
  const [detailState, setDetailState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [monthValue, setMonthValue] = useState(() => getMonthValue());
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey());

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        const nextName = user.nickname?.trim() || user.name.trim();
        if (nextName) setGuardianName(nextName);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setResidentState("loading");
    setErrorMessage("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        setSelectedResidentId(response.residents[0]?.residentId ?? null);
        setResidentState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setResidentState("error");
        setErrorMessage("연결된 어르신 정보를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedResidentId === null) return;
    if (detailsByResidentId[selectedResidentId]) return;

    let cancelled = false;
    setDetailState("loading");
    setErrorMessage("");

    listGuardianPortalDetails(selectedResidentId)
      .then((response) => {
        if (cancelled) return;
        setDetailsByResidentId((current) => ({
          ...current,
          [selectedResidentId]: response.details,
        }));
        setDetailState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setErrorMessage("기록 목록을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [detailsByResidentId, selectedResidentId]);

  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );

  const selectedDetails = useMemo(() => {
    if (selectedResidentId === null) return [];
    return sortDetails(detailsByResidentId[selectedResidentId] ?? []);
  }, [detailsByResidentId, selectedResidentId]);

  const detailsByDate = useMemo(() => {
    const map = new Map<string, GuardianPortalDetailSummary[]>();
    selectedDetails.forEach((detail) => {
      const next = map.get(detail.recordDate) ?? [];
      next.push(detail);
      map.set(detail.recordDate, next);
    });
    return map;
  }, [selectedDetails]);

  const calendarDays = useMemo(() => getCalendarDays(monthValue), [monthValue]);
  const selectedDateDetails = detailsByDate.get(selectedDate) ?? [];
  const isLoading = residentState === "loading" || detailState === "loading";

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <header className="sticky top-0 z-30 border-b border-[#C8D3DF] bg-white">
        <div className="mx-auto flex min-h-[78px] w-full max-w-[1440px] items-center px-5">
          <a href="/guardian/portal" className="flex items-center gap-3">
            <HangyeolTreeLogo className="h-9 w-7 text-[#10241D]" />
            <span className="text-[25px] text-[#0C1E39]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>

          <nav className="ml-auto hidden h-[78px] items-center gap-8 whitespace-nowrap text-[16px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
            <a href="/guardian/portal" className="flex h-full items-center gap-2 text-[#5A6880]">
              <Home className="h-5 w-5" />
              홈
            </a>
            <a href="/guardian/portal/records" className="flex h-full items-center gap-2 border-b-[3px] border-[#23734F] text-[#17233C]">
              <ClipboardList className="h-5 w-5 text-[#23734F]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex h-full items-center gap-2 text-[#5A6880]">
              <CalendarDays className="h-5 w-5" />
              프로그램 일정
            </a>
            <a href="/guardian/portal/insights" className="flex h-full items-center gap-2 text-[#5A6880]">
              <FileText className="h-5 w-5" />
              변화 리포트
            </a>
          </nav>

          <div className="ml-4 flex items-center gap-3">
            <NotificationBell />
            <span className="hidden text-[15px] text-[#17233C] sm:inline" style={{ fontWeight: 820 }}>
              {guardianName}님
            </span>
          </div>
        </div>
      </header>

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
          <p className="text-[16px] text-[#23734F]" style={{ fontWeight: 850 }}>
            기록 보기
          </p>
          <h1 className="mt-2 break-keep text-[34px] leading-tight text-[#07162E] md:text-[44px]" style={{ fontWeight: 930 }}>
            어르신 기록을 날짜별로 확인하세요
          </h1>
          <p className="mt-3 max-w-[760px] break-keep text-[16px] leading-relaxed text-[#526072]">
            기록이 있는 날짜는 달력에 표시됩니다. 날짜를 누르면 해당 일자의 기록을 바로 확인할 수 있어요.
          </p>
        </section>

        <ResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentState === "error" || detailState === "error" ? (
          <p className="rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
        ) : null}

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section className="rounded-[12px] border border-[#C6D1DE] bg-white p-3 md:p-7">
            <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <MonthNavigator
                monthValue={monthValue}
                recordCount={selectedDetails.length}
                onChange={setMonthValue}
              />
            </div>

            <div className="grid grid-cols-7 overflow-hidden rounded-[10px] border border-[#D8E1EC]">
              {WEEKDAY_LABELS.map((label) => (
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
                      if (day.date) setSelectedDate(day.date);
                    }}
                    className={`flex min-h-[58px] flex-col items-start border-b border-r border-[#D8E1EC] p-1.5 text-left transition sm:min-h-[92px] sm:p-3 md:min-h-[118px] md:p-4 xl:min-h-[128px] ${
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
          <RecordList
            title="선택한 날짜 기록"
            description="달력에서 선택한 날짜의 기록입니다."
            details={selectedDateDetails}
            selectedResident={selectedResident}
            emptyText="이 날짜에는 등록된 기록이 없습니다."
          />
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
