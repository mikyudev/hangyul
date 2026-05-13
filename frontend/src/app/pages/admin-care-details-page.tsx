import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
  Search,
  UsersRound,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  getResidentCareDetail,
  listResidentCareDetailPhotos,
  listResidentCareDetails,
  listResidents,
  type ManagementCareDetail,
  type ManagementCareDetailPhoto,
  type ManagementCareDetailSummary,
  type ResidentSummary,
} from "../lib/management-api";

type DetailStatus = "ready";

type CareDetailRecord = {
  detailId: string;
  recordDate: string;
  updatedAt: string | null;
  status: DetailStatus;
};

type ResidentCareDetail = {
  residentId: string;
  name: string;
  room: string;
  latestSent: string;
  details: CareDetailRecord[];
};

type DetailLoadState = {
  isLoading: boolean;
  error: string | null;
  detail?: ManagementCareDetail;
  photos: ManagementCareDetailPhoto[];
  photoPage: number;
  photoTotalPages: number;
  photoHasNext: boolean;
  totalPhotos: number;
  isLoadingPhotos: boolean;
  photosError: string | null;
};

const statusMeta: Record<DetailStatus, { label: string; className: string }> = {
  ready: {
    label: "상세 보기 가능",
    className: "bg-[#E9F1EC] text-[#3F7251]",
  },
};

const statusFilterOptions = [
  { label: "전체", value: "all" },
  { label: "보기 가능", value: "ready" },
] as const;

type StatusFilterValue = (typeof statusFilterOptions)[number]["value"];

const RESIDENTS_PER_PAGE = 10;
const PHOTOS_PER_PAGE = 20;
const DETAIL_LIST_CONCURRENCY = 6;

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T, index: number) => Promise<R>,
) {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(limit, items.length);

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;
        results[currentIndex] = await mapper(items[currentIndex], currentIndex);
      }
    }),
  );

  return results;
}

function formatDate(iso?: string | null): string {
  if (!iso) return "-";
  return iso.slice(0, 10).replaceAll("-", ".");
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "";
  const date = iso.slice(0, 10).replaceAll("-", ".");
  const time = iso.slice(11, 16);
  return time ? `${date} ${time}` : date;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readPath(source: unknown, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => {
    if (!isRecord(current)) return undefined;
    return current[key];
  }, source);
}

function valueToText(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    const joined = value
      .map(valueToText)
      .filter((item): item is string => Boolean(item))
      .join(", ");
    return joined || null;
  }
  return null;
}

function firstText(source: unknown, paths: string[][]): string | null {
  for (const path of paths) {
    const text = valueToText(readPath(source, path));
    if (text) return text;
  }
  return valueToText(source);
}

function getDetailSummary(detail?: ManagementCareDetail): string {
  if (!detail) return "상세 본문을 불러오는 중입니다.";

  return (
    firstText(detail.currentText, [
      ["summary"],
      ["message"],
      ["sendText"],
      ["content"],
      ["sections", "summary"],
      ["sections", "overall", "specialNote"],
      ["sections", "healthNursing", "specialNote"],
      ["sections", "physicalSupport", "specialNote"],
      ["healthNursing", "specialNote"],
      ["physicalSupport", "specialNote"],
    ]) ??
    firstText(detail.rawData, [
      ["summary"],
      ["message"],
      ["content"],
      ["healthNursing", "specialNote"],
      ["physicalSupport", "specialNote"],
    ]) ??
    (detail.programs.length > 0
      ? `${formatDate(detail.recordDate)} 기준 프로그램 ${detail.programs.length}건이 연결되어 있습니다.`
      : "본문 기록이 없습니다.")
  );
}

function getHealthText(detail?: ManagementCareDetail): string {
  if (!detail) return "불러오는 중";

  return (
    firstText(detail.currentText, [
      ["sections", "healthNursing", "specialNote"],
      ["sections", "healthNursing", "bloodPressureTemperature"],
      ["healthNursing", "specialNote"],
      ["healthNursing", "bloodPressureTemperature"],
    ]) ??
    firstText(detail.rawData, [
      ["healthNursing", "specialNote"],
      ["healthNursing", "bloodPressureTemperature"],
      ["vitalSigns"],
    ]) ??
    "기록 없음"
  );
}

function getActivityText(detail?: ManagementCareDetail): string {
  if (!detail) return "불러오는 중";

  return (
    firstText(detail.currentText, [
      ["sections", "mealNutrition", "specialNote"],
      ["sections", "physicalSupport", "specialNote"],
      ["sections", "functionalRecovery", "programParticipation"],
      ["mealNutrition", "specialNote"],
      ["physicalSupport", "specialNote"],
      ["functionalRecovery", "programParticipation"],
    ]) ??
    firstText(detail.rawData, [
      ["mealNutrition", "specialNote"],
      ["physicalSupport", "specialNote"],
      ["functionalRecovery", "programParticipation"],
    ]) ??
    "기록 없음"
  );
}

function getProgramText(detail?: ManagementCareDetail): string {
  if (!detail) return "불러오는 중";
  if (detail.programs.length === 0) return "연결된 프로그램 없음";

  const attendedCount = detail.programs.filter((program) => program.attended === true).length;
  return `연결 ${detail.programs.length}건 · 참석 ${attendedCount}건`;
}

function toResidentCareDetail(
  resident: ResidentSummary,
  details: ManagementCareDetailSummary[],
): ResidentCareDetail | null {
  if (details.length === 0) return null;

  const sortedDetails = [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });

  return {
    residentId: String(resident.residentId),
    name: resident.name,
    room: resident.room?.trim() || "호실 미등록",
    latestSent: formatDate(sortedDetails[0]?.recordDate ?? sortedDetails[0]?.updatedAt),
    details: sortedDetails.map((detail) => ({
      detailId: String(detail.detailId),
      recordDate: formatDate(detail.recordDate),
      updatedAt: detail.updatedAt,
      status: "ready",
    })),
  };
}

function getRecordKey(residentId: string, detailId: string): string {
  return `${residentId}:${detailId}`;
}

function getGuardianPreviewHref(residentId: string, detailId: string): string {
  const search = new URLSearchParams({ residentId, detailId });
  return `/admin/care-details/preview?${search.toString()}`;
}

function parsePositiveId(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function isResidentCareDetail(value: ResidentCareDetail | null): value is ResidentCareDetail {
  return value !== null;
}

export function AdminCareDetailsPage() {
  const [residents, setResidents] = useState<ResidentCareDetail[]>([]);
  const [detailStates, setDetailStates] = useState<Record<string, DetailLoadState>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedResidentId, setSelectedResidentId] = useState("");
  const [activeDetailId, setActiveDetailId] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const requestControllersRef = useRef<Set<AbortController>>(new Set());

  const createTrackedController = useCallback(() => {
    const controller = new AbortController();
    requestControllersRef.current.add(controller);
    return controller;
  }, []);

  const releaseTrackedController = useCallback((controller: AbortController) => {
    requestControllersRef.current.delete(controller);
  }, []);

  useEffect(() => {
    return () => {
      requestControllersRef.current.forEach((controller) => controller.abort());
      requestControllersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = createTrackedController();

    void (async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const residentData = await listResidents(undefined, { signal: controller.signal });
        const rows = await mapWithConcurrency(
          residentData.residents,
          DETAIL_LIST_CONCURRENCY,
          async (resident) => {
            if (controller.signal.aborted) return null;
            try {
              const detailData = await listResidentCareDetails(
                resident.residentId,
                {},
                { signal: controller.signal },
              );
              return toResidentCareDetail(resident, detailData.details);
            } catch (error) {
              if (isAbortError(error)) return null;
              return null;
            }
          },
        );

        if (cancelled) return;

        const nextResidents = rows.filter(isResidentCareDetail);
        setResidents(nextResidents);
        setDetailStates({});
        setSelectedResidentId(nextResidents[0]?.residentId ?? "");
        setActiveDetailId(nextResidents[0]?.details[0]?.detailId ?? "");
      } catch (error) {
        if (cancelled) return;
        if (isAbortError(error)) return;
        setResidents([]);
        setDetailStates({});
        setSelectedResidentId("");
        setActiveDetailId("");
        setLoadError("상세 기록 목록을 불러오지 못했습니다.");
      } finally {
        releaseTrackedController(controller);
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      releaseTrackedController(controller);
    };
  }, [createTrackedController, releaseTrackedController]);

  const filteredResidents = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return residents.filter((resident) => {
      const latest = resident.details[0];
      const matchesSearch =
        !normalized ||
        [resident.name, resident.room, resident.latestSent, latest?.detailId ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = statusFilter === "all" || latest?.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [query, residents, statusFilter]);

  const selectedResident = useMemo(
    () =>
      filteredResidents.find((resident) => resident.residentId === selectedResidentId) ??
      filteredResidents[0] ??
      null,
    [filteredResidents, selectedResidentId],
  );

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
  const readyCount = totalDetails;

  const loadDetail = useCallback(
    (residentIdValue: string, detailIdValue: string) => {
      const key = getRecordKey(residentIdValue, detailIdValue);
      const existing = detailStates[key];
      if (existing?.detail || existing?.isLoading) return;

      const residentId = parsePositiveId(residentIdValue);
      const detailId = parsePositiveId(detailIdValue);

      if (!residentId || !detailId) {
        setDetailStates((current) => ({
          ...current,
          [key]: {
            isLoading: false,
            error: "상세 기록 ID가 올바르지 않습니다.",
            photos: [],
            photoPage: 0,
            photoTotalPages: 0,
            photoHasNext: false,
            totalPhotos: 0,
            isLoadingPhotos: false,
            photosError: null,
          },
        }));
        return;
      }

      setDetailStates((current) => ({
        ...current,
        [key]: {
          isLoading: true,
          error: null,
          photos: [],
          photoPage: 0,
          photoTotalPages: 0,
          photoHasNext: false,
          totalPhotos: 0,
          isLoadingPhotos: false,
          photosError: null,
        },
      }));

      const controller = createTrackedController();
      void (async () => {
        try {
          const [detail, photoPage] = await Promise.all([
            getResidentCareDetail(residentId, detailId, { signal: controller.signal }),
            listResidentCareDetailPhotos(residentId, detailId, 0, PHOTOS_PER_PAGE, {
              signal: controller.signal,
            }),
          ]);

          if (controller.signal.aborted) return;
          setDetailStates((current) => ({
            ...current,
            [key]: {
              isLoading: false,
              error: null,
              detail,
              photos: photoPage.photos,
              photoPage: photoPage.page,
              photoTotalPages: photoPage.totalPages,
              photoHasNext: photoPage.hasNext,
              totalPhotos: photoPage.totalElements,
              isLoadingPhotos: false,
              photosError: null,
            },
          }));
        } catch (error) {
          if (isAbortError(error)) return;
          setDetailStates((current) => ({
            ...current,
            [key]: {
              isLoading: false,
              error: "상세 기록을 불러오지 못했습니다.",
              photos: [],
              photoPage: 0,
              photoTotalPages: 0,
              photoHasNext: false,
              totalPhotos: 0,
              isLoadingPhotos: false,
              photosError: null,
            },
          }));
        } finally {
          releaseTrackedController(controller);
        }
      })();
    },
    [createTrackedController, detailStates, releaseTrackedController],
  );

  const loadMorePhotos = useCallback(
    (residentIdValue: string, detailIdValue: string) => {
      const key = getRecordKey(residentIdValue, detailIdValue);
      const existing = detailStates[key];
      if (!existing || existing.isLoadingPhotos || !existing.photoHasNext) return;

      const residentId = parsePositiveId(residentIdValue);
      const detailId = parsePositiveId(detailIdValue);
      if (!residentId || !detailId) return;

      const nextPage = existing.photoPage + 1;
      setDetailStates((current) => ({
        ...current,
        [key]: {
          ...existing,
          isLoadingPhotos: true,
          photosError: null,
        },
      }));

      const controller = createTrackedController();
      void (async () => {
        try {
          const photoPage = await listResidentCareDetailPhotos(
            residentId,
            detailId,
            nextPage,
            PHOTOS_PER_PAGE,
            { signal: controller.signal },
          );
          if (controller.signal.aborted) return;
          setDetailStates((current) => {
            const currentState = current[key] ?? existing;
            return {
              ...current,
              [key]: {
                ...currentState,
                photos: [...currentState.photos, ...photoPage.photos],
                photoPage: photoPage.page,
                photoTotalPages: photoPage.totalPages,
                photoHasNext: photoPage.hasNext,
                totalPhotos: photoPage.totalElements,
                isLoadingPhotos: false,
                photosError: null,
              },
            };
          });
        } catch (error) {
          if (isAbortError(error)) return;
          setDetailStates((current) => {
            const currentState = current[key] ?? existing;
            return {
              ...current,
              [key]: {
                ...currentState,
                isLoadingPhotos: false,
                photosError: "사진을 더 불러오지 못했습니다.",
              },
            };
          });
        } finally {
          releaseTrackedController(controller);
        }
      })();
    },
    [createTrackedController, detailStates, releaseTrackedController],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, statusFilter]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  useEffect(() => {
    if (filteredResidents.length === 0) {
      setActiveDetailId("");
      return;
    }
    if (filteredResidents.some((resident) => resident.residentId === selectedResidentId)) return;

    const firstResident = filteredResidents[0];
    setSelectedResidentId(firstResident.residentId);
    setActiveDetailId(firstResident.details[0]?.detailId ?? "");
  }, [filteredResidents, selectedResidentId]);

  useEffect(() => {
    if (!selectedResident || !activeDetailId) return;
    loadDetail(selectedResident.residentId, activeDetailId);
  }, [activeDetailId, loadDetail, selectedResident]);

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
                          <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                            {resident.name}
                          </p>
                          <p className="mt-1 truncate text-[12px] text-[#6B7785]">
                            {resident.room} · 최근 {resident.latestSent}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className={`inline-flex rounded px-2 py-1 text-[11px] ${meta.className}`}>
                            {meta.label}
                          </span>
                          <p className="mt-1 text-[12px] text-[#6B7785]">기록 {resident.details.length}건</p>
                        </div>
                      </button>
                    );
                  })}
                  {filteredResidents.length === 0 ? (
                    <div className="px-4 py-10 text-center text-[14px] text-[#6B7785]">
                      {loadError || "승인된 상세 기록이 없습니다."}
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
                    const state = selectedResident
                      ? detailStates[getRecordKey(selectedResident.residentId, detail.detailId)]
                      : undefined;
                    const loadedDetail = state?.detail;
                    const summaryText = state?.error ?? getDetailSummary(loadedDetail);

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
                                  {detail.updatedAt ? (
                                    <span className="text-[13px] text-[#6B7785]">
                                      갱신 {formatDateTime(detail.updatedAt)}
                                    </span>
                                  ) : null}
                                </div>

                                <h3
                                  className="mt-3 text-[21px] leading-snug text-[#172033]"
                                  style={{ fontWeight: 800 }}
                                >
                                  {selectedResident?.name} 어르신 상세 정보
                                </h3>
                                <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#4E5866]">
                                  {summaryText}
                                </p>
                              </div>

                              {state?.isLoading ? (
                                <span className="inline-flex h-10 shrink-0 items-center gap-2 border border-[#C8D4E1] bg-white px-3 text-[13px] text-[#6B7785]">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  본문 로딩
                                </span>
                              ) : null}
                            </div>

                            {selectedResident ? (
                              <div className="mt-5 border border-[#D8DEE8] bg-white p-4">
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                  <div className="min-w-0">
                                    <p className="text-[13px] text-[#6B7785]">
                                      보호자 화면 확인
                                    </p>
                                    <p
                                      className="mt-1 text-[17px] leading-snug text-[#172033]"
                                      style={{ fontWeight: 800 }}
                                    >
                                      알림톡 상세페이지 미리보기
                                    </p>
                                    <p className="mt-1 text-[13px] leading-relaxed text-[#6B7785]">
                                      보호자가 링크를 열었을 때 보게 되는 상세 화면을 새 창에서 확인합니다.
                                    </p>
                                  </div>
                                  <a
                                    href={getGuardianPreviewHref(
                                      selectedResident.residentId,
                                      detail.detailId,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 border border-[#263247] bg-[#263247] px-3 text-[13px] text-white transition hover:bg-[#172033]"
                                    style={{ fontWeight: 760 }}
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                    새 창으로 보기
                                  </a>
                                </div>
                              </div>
                            ) : null}

                            <div className="mt-5 grid gap-3 md:grid-cols-3">
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <HeartPulse className="h-4 w-4" />
                                  건강·간호
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {state?.error ? "확인 불가" : getHealthText(loadedDetail)}
                                </p>
                              </div>
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <Activity className="h-4 w-4" />
                                  식사·신체활동
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {state?.error ? "확인 불가" : getActivityText(loadedDetail)}
                                </p>
                              </div>
                              <div className="border border-[#E1E6ED] bg-white p-4">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <ClipboardList className="h-4 w-4" />
                                  프로그램
                                </div>
                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {state?.error ? "확인 불가" : getProgramText(loadedDetail)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-5 border border-[#E1E6ED] bg-white p-4">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                  <ImageIcon className="h-4 w-4" />
                                  사진 {state ? `${state.photos.length}/${state.totalPhotos}` : "0/0"}
                                </div>
                                {state?.photosError ? (
                                  <span className="text-[13px] text-[#B85C38]">{state.photosError}</span>
                                ) : null}
                              </div>

                              {state?.photos.length ? (
                                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                                  {state.photos.map((photo) => (
                                    <a
                                      key={photo.photoId}
                                      href={photo.photoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block aspect-[4/3] overflow-hidden border border-[#E1E6ED] bg-[#F4F6F8]"
                                    >
                                      <img
                                        src={photo.photoUrl}
                                        alt=""
                                        className="h-full w-full object-cover"
                                        loading="lazy"
                                      />
                                    </a>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-3 text-[14px] text-[#6B7785]">
                                  {state?.isLoading ? "사진을 불러오는 중입니다." : "등록된 사진이 없습니다."}
                                </p>
                              )}

                              {state?.photoHasNext && selectedResident ? (
                                <button
                                  type="button"
                                  onClick={() => loadMorePhotos(selectedResident.residentId, detail.detailId)}
                                  disabled={state.isLoadingPhotos}
                                  className="mt-3 inline-flex h-9 items-center gap-2 border border-[#C8D4E1] bg-white px-3 text-[13px] text-[#263247] transition hover:border-[#263247] hover:bg-[#F3F6F9] disabled:cursor-not-allowed disabled:opacity-50"
                                  style={{ fontWeight: 720 }}
                                >
                                  {state.isLoadingPhotos ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                                  더 보기
                                </button>
                              ) : null}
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
