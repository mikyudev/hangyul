import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  HeartPulse,
  Loader2,
  Search,
  UsersRound,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { getDrafts, type DraftSummary } from "../lib/records-api";

type DetailStatus = "ready" | "review" | "empty";

type CareDetailRecord = {
  detailId: string;
  recordDate: string;
  summary: string;
  status: DetailStatus;
  health: string;
  activity: string;
};

type ResidentCareDetail = {
  residentId: string;
  name: string;
  room: string;
  careGrade: string;
  guardian: string;
  latestSent: string;
  details: CareDetailRecord[];
};

function approvalToStatus(approvalStatus: string): DetailStatus {
  if (approvalStatus === "APPROVED") return "ready";
  if (approvalStatus === "DRAFT" || approvalStatus === "PENDING") return "review";
  return "empty";
}

function formatDate(iso: string): string {
  return iso.replaceAll("-", ".");
}

function groupDraftsByResident(drafts: DraftSummary[]): ResidentCareDetail[] {
  const map = new Map<number, { name: string; drafts: DraftSummary[] }>();
  for (const draft of drafts) {
    const entry = map.get(draft.residentId);
    if (entry) {
      entry.drafts.push(draft);
    } else {
      map.set(draft.residentId, { name: draft.residentName, drafts: [draft] });
    }
  }
  const result: ResidentCareDetail[] = [];
  for (const [residentId, { name, drafts: items }] of map) {
    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    result.push({
      residentId: String(residentId),
      name,
      room: "",
      careGrade: "",
      guardian: "",
      latestSent: items[0] ? formatDate(items[0].updatedAt.slice(0, 10)) : "",
      details: items.map((d) => ({
        detailId: String(d.draftId),
        recordDate: formatDate(d.updatedAt.slice(0, 10)),
        summary: d.previewText || "기록 내용 없음",
        status: approvalToStatus(d.approvalStatus),
        health: "",
        activity: "",
      })),
    });
  }
  return result;
}

const statusMeta: Record<DetailStatus, { label: string; className: string }> = {
  ready: {
    label: "상세 보기 가능",
    className: "bg-[#E9F1EC] text-[#3F7251]",
  },
  review: {
    label: "확인 권장",
    className: "bg-[#FFF6E8] text-[#B7761F]",
  },
  empty: {
    label: "기록 대기",
    className: "bg-[#F4F6F8] text-[#596371]",
  },
};

const statusFilterOptions = [
  { label: "전체", value: "all" },
  { label: "보기 가능", value: "ready" },
  { label: "확인 권장", value: "review" },
  { label: "기록 대기", value: "empty" },
] as const;

const gradeFilterOptions = [
  { label: "전체 등급", value: "all" },
  { label: "1등급", value: "1등급" },
  { label: "2등급", value: "2등급" },
  { label: "3등급", value: "3등급" },
  { label: "등급외", value: "등급외" },
] as const;

type StatusFilterValue = (typeof statusFilterOptions)[number]["value"];
type GradeFilterValue = (typeof gradeFilterOptions)[number]["value"];

const RESIDENTS_PER_PAGE = 10;

function getCareReportUrl(residentId: string, detailId: string) {
  const query = new URLSearchParams({ residentId, detailId });
  return `/care-report?${query.toString()}`;
}

export function AdminCareDetailsPage() {
  const [residents, setResidents] = useState<ResidentCareDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedResidentId, setSelectedResidentId] = useState("");
  const [activeDetailId, setActiveDetailId] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await getDrafts();
        if (cancelled) return;
        const grouped = groupDraftsByResident(data.drafts);
        setResidents(grouped);
        if (grouped.length > 0) {
          setSelectedResidentId(grouped[0].residentId);
          setActiveDetailId(grouped[0].details[0]?.detailId ?? "");
        }
      } catch {
        // 실패 시 빈 목록
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [gradeFilter, setGradeFilter] = useState<GradeFilterValue>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const selectedResident =
    residents.find((resident) => resident.residentId === selectedResidentId) ?? residents[0] ?? null;
  const filteredResidents = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return residents.filter((resident) => {
      const latest = resident.details[0];
      const matchesSearch =
        !normalized ||
        [resident.name, resident.room, resident.careGrade, resident.guardian]
        .join(" ")
        .toLowerCase()
          .includes(normalized);
      const matchesStatus = statusFilter === "all" || latest.status === statusFilter;
      const matchesGrade = gradeFilter === "all" || resident.careGrade === gradeFilter;

      return matchesSearch && matchesStatus && matchesGrade;
    });
  }, [gradeFilter, query, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredResidents.length / RESIDENTS_PER_PAGE));
  const paginatedResidents = useMemo(() => {
    const startIndex = (currentPage - 1) * RESIDENTS_PER_PAGE;
    return filteredResidents.slice(startIndex, startIndex + RESIDENTS_PER_PAGE);
  }, [currentPage, filteredResidents]);
  const pageNumbers = useMemo(() => {
    const maxVisiblePages = 5;
    const startPage = Math.max(
      1,
      Math.min(currentPage - Math.floor(maxVisiblePages / 2), pageCount - maxVisiblePages + 1),
    );
    const endPage = Math.min(pageCount, startPage + maxVisiblePages - 1);

    return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
  }, [currentPage, pageCount]);
  const firstVisibleIndex =
    filteredResidents.length === 0 ? 0 : (currentPage - 1) * RESIDENTS_PER_PAGE + 1;
  const lastVisibleIndex = Math.min(currentPage * RESIDENTS_PER_PAGE, filteredResidents.length);
  const totalDetails = residents.reduce((sum, resident) => sum + resident.details.length, 0);
  const readyCount = residents.reduce(
    (sum, resident) => sum + resident.details.filter((detail) => detail.status === "ready").length,
    0,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [gradeFilter, query, statusFilter]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  useEffect(() => {
    if (filteredResidents.length === 0) return;
    if (filteredResidents.some((resident) => resident.residentId === selectedResidentId)) return;

    const firstResident = filteredResidents[0];
    setSelectedResidentId(firstResident.residentId);
    setActiveDetailId(firstResident.details[0]?.detailId ?? "");
  }, [filteredResidents, selectedResidentId]);

  if (isLoading) {
    return (
      <div className="bg-slate-50 text-[#172033]">
        <div className="flex min-h-[var(--app-vh)] items-start">
          <AdminSidebar />
          <main className="admin-dashboard-enter min-w-0 flex-1">
            <div className="flex items-center justify-center gap-2 px-4 py-20 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              상세 기록을 불러오는 중입니다.
            </div>
          </main>
        </div>
        <AdminFooter />
      </div>
    );
  }

  return (
    <div className="bg-slate-50 text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:py-9">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[13px] text-[#6B7785]">보호자 알림톡</p>
                <h1 className="mt-1 text-[30px] leading-tight text-[#172033]" style={{ fontWeight: 820 }}>
                  상세 보기 관리
                </h1>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:min-w-[420px]">
                <div className="border border-[#D8DEE8] bg-white p-4">
                  <p className="text-[12px] text-[#6B7785]">입소자</p>
                  <p className="mt-1 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
                    {residents.length}
                  </p>
                </div>
                <div className="border border-[#D8DEE8] bg-white p-4">
                  <p className="text-[12px] text-[#6B7785]">상세 기록</p>
                  <p className="mt-1 text-[22px] text-[#172033]" style={{ fontWeight: 820 }}>
                    {totalDetails}
                  </p>
                </div>
                <div className="border border-[#D8DEE8] bg-white p-4">
                  <p className="text-[12px] text-[#6B7785]">보기 가능</p>
                  <p className="mt-1 text-[22px] text-[#3F7251]" style={{ fontWeight: 820 }}>
                    {readyCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
              <section className="border border-[#D8DEE8] bg-white">
                <div className="border-b border-[#E1E6ED] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
                        입소자 목록
                      </h2>
                      <p className="mt-1 text-[12px] text-[#6B7785]">
                        {filteredResidents.length === 0
                          ? "0명 표시"
                          : `${firstVisibleIndex}-${lastVisibleIndex}명 표시 · 전체 ${filteredResidents.length}명`}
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
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="이름, 기록지, 등급 검색"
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
                          onClick={() => setStatusFilter(option.value)}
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

                  <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                    {gradeFilterOptions.map((option) => {
                      const selected = gradeFilter === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setGradeFilter(option.value)}
                          className={`h-8 shrink-0 border px-2.5 text-[12px] transition ${
                            selected
                              ? "border-[#263247] bg-[#263247] text-white"
                              : "border-[#E1E6ED] bg-white text-[#6B7785] hover:border-[#AEB9C7]"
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
                  {paginatedResidents.map((resident) => {
                    const selected = resident.residentId === selectedResident?.residentId;
                    const latest = resident.details[0];
                    const meta = statusMeta[latest.status];

                    return (
                      <button
                        key={resident.residentId}
                        type="button"
                        onClick={() => {
                          setSelectedResidentId(resident.residentId);
                          setActiveDetailId(resident.details[0]?.detailId ?? "");
                        }}
                        className={`flex min-h-[68px] w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition ${
                          selected
                            ? "border-l-[#3F7251] bg-[#F4FAF6]"
                            : "border-l-transparent bg-white hover:border-l-[#C7DBCC] hover:bg-[#FAFCFA]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                              {resident.name}
                            </p>
                            <span className="shrink-0 text-[12px] text-[#6B7785]">{resident.careGrade}</span>
                          </div>
                          <p className="mt-1 truncate text-[12px] text-[#6B7785]">
                            {resident.room} · 최근 {resident.latestSent}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className={`inline-flex rounded px-2 py-1 text-[11px] ${meta.className}`}>
                            {meta.label}
                          </span>
                          <p className="mt-1 text-[12px] text-[#6B7785]">발송 {resident.details.length}건</p>
                        </div>
                      </button>
                    );
                  })}
                  {filteredResidents.length === 0 ? (
                    <div className="px-4 py-10 text-center text-[14px] text-[#6B7785]">
                      조건에 맞는 입소자가 없습니다.
                    </div>
                  ) : null}
                </div>

                {filteredResidents.length > 0 ? (
                  <div className="flex items-center justify-between gap-2 border-t border-[#E1E6ED] bg-[#FAFBFD] px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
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
                            onClick={() => setCurrentPage(1)}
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
                            onClick={() => setCurrentPage(page)}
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
                            onClick={() => setCurrentPage(pageCount)}
                            className="h-8 min-w-8 border border-[#D8DEE8] bg-white px-2 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7]"
                          >
                            {pageCount}
                          </button>
                        </>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
                      disabled={currentPage === pageCount}
                      className="h-8 border border-[#D8DEE8] bg-white px-2.5 text-[12px] text-[#4E5866] transition hover:border-[#AEB9C7] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      다음
                    </button>
                  </div>
                ) : null}
              </section>

              <section className="border border-[#D8DEE8] bg-white">
                <div className="border-b border-[#E1E6ED] p-5">
                  <div>
                    <p className="text-[13px] text-[#6B7785]">선택 입소자</p>
                    <h2 className="mt-1 text-[26px] text-[#172033]" style={{ fontWeight: 820 }}>
                      {selectedResident?.name ?? "선택 없음"}
                    </h2>
                    <p className="mt-1 text-[14px] text-[#6B7785]">
                      {selectedResident?.latestSent ? `최근 ${selectedResident.latestSent}` : ""}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 p-5">
                  {(selectedResident?.details ?? []).map((detail) => {
                    const expanded = activeDetailId === detail.detailId;
                    const meta = statusMeta[detail.status];
                    const href = getCareReportUrl(selectedResident?.residentId ?? "", detail.detailId);

                    return (
                      <div key={detail.detailId}>
                        <button
                          type="button"
                          onClick={() => setActiveDetailId(expanded ? "" : detail.detailId)}
                          className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2 text-left transition ${
                            expanded
                              ? "border-[#3F7251] bg-[#F4FAF6]"
                              : "border-[#E1E6ED] bg-white hover:border-[#C7DBCC] hover:bg-[#FAFCFA]"
                          }`}
                        >
                          <span className={`rounded px-2.5 py-1 text-[12px] ${meta.className}`}>
                            {meta.label}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[14px] text-[#4E5866]">
                            <CalendarDays className="h-4 w-4" />
                            {detail.recordDate}
                          </span>
                          <span className="ml-auto hidden text-[13px] text-[#6B7785] sm:inline">
                            {detail.detailId}
                          </span>
                          {expanded ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                          )}
                        </button>

                        {expanded ? (
                          <article className="border-x border-b border-[#E1E6ED] bg-[#FAFBFD] p-5">
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`rounded px-2.5 py-1 text-[12px] ${meta.className}`}>
                                    {meta.label}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[#6B7785]">
                                    <CalendarDays className="h-4 w-4" />
                                    {detail.recordDate}
                                  </span>
                                </div>

                                <h3
                                  className="mt-3 text-[21px] leading-snug text-[#172033]"
                                  style={{ fontWeight: 800 }}
                                >
                                  {selectedResident?.name} 어르신 상세 정보
                                </h3>
                                <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#4E5866]">
                                  {detail.summary}
                                </p>
                              </div>

                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 border border-[#C8D4E1] bg-white px-4 text-[14px] text-[#263247] transition hover:border-[#263247] hover:bg-[#F3F6F9]"
                                style={{ fontWeight: 760 }}
                              >
                                새 창에서 보기
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </div>

                            <div className="mt-5 grid gap-3 md:grid-cols-3">
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <HeartPulse className="h-4 w-4" />
                                  건강·간호
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {detail.health}
                                </p>
                              </div>
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <Activity className="h-4 w-4" />
                                  식사·신체활동
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {detail.activity}
                                </p>
                              </div>
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <ClipboardList className="h-4 w-4" />
                                  상세 ID
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {detail.detailId}
                                </p>
                              </div>
                            </div>
                          </article>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
