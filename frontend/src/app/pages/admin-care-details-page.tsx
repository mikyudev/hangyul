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
import {
  getNotifItemDetail,
  listNotifUploadItems,
  listNotifUploads,
  type NotifItemDetail,
  type NotifUploadItem,
  type NotifUploadSummary,
} from "../lib/notif-history-api";

type DetailStatus = "ready";

type DetailSendHistory = {
  notificationId: string;
  uploadId: string;
  date: string;
  sortAt: number;
  guardianName: string;
  status: NotifUploadItem["status"];
  templateCode: string;
  failReason: string | null;
};

type SendDetailState = {
  isLoading: boolean;
  error: string | null;
  detail?: NotifItemDetail;
};

type CareDetailRecord = {
  detailId: string;
  recordDate: string;
  updatedAt: string | null;
  status: DetailStatus;
  source?: "management" | "history";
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

const sendStatusMeta: Record<NotifUploadItem["status"], { label: string; className: string }> = {
  SENT: {
    label: "발송 완료",
    className: "border-[#B7D7C2] bg-[#EFF7F1] text-[#3F7251]",
  },
  FAILED: {
    label: "실패",
    className: "border-[#E8C1C1] bg-[#FFF5F5] text-[#B94242]",
  },
  QUEUED: {
    label: "대기",
    className: "border-[#D8DEE8] bg-white text-[#6B7785]",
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
const koreaDateTimeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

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
  const parsed = new Date(iso);
  if (!Number.isNaN(parsed.getTime())) {
    const parts = Object.fromEntries(
      koreaDateTimeFormatter.formatToParts(parsed).map((part) => [part.type, part.value]),
    );
    return `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
  }

  const date = iso.slice(0, 10).replaceAll("-", ".");
  const time = iso.slice(11, 16);
  return time ? `${date} ${time}` : date;
}

function parseIsoTime(value?: string | null): number {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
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

function getSentSnapshotText(detail?: NotifItemDetail): string {
  const text = detail?.sentTextSnapshot?.trim();
  return text || "저장된 발송 본문이 없습니다.";
}

function getSnapshotText(detail?: NotifItemDetail): string | null {
  const text = detail?.sentTextSnapshot?.trim();
  return text || null;
}

function normalizeSnapshotHeading(value: string): string {
  return value.replace(/[·ㆍ∙\s]/g, "").toLowerCase();
}

function getSnapshotSection(snapshot: string | null, heading: string): string | null {
  if (!snapshot) return null;

  const lines = snapshot
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const normalizedHeading = normalizeSnapshotHeading(heading);
  const sectionHeadings = ["건강간호", "식사신체활동", "프로그램", "사진"].map((value) =>
    normalizeSnapshotHeading(value),
  );
  const startIndex = lines.findIndex((line) =>
    normalizeSnapshotHeading(line).includes(normalizedHeading),
  );

  if (startIndex < 0) return null;

  const sectionLines: string[] = [];
  for (const line of lines.slice(startIndex + 1)) {
    const normalizedLine = normalizeSnapshotHeading(line.replace(/^[^0-9A-Za-z가-힣]+/, ""));
    if (sectionHeadings.some((section) => normalizedLine.startsWith(section))) break;
    if (line.startsWith("※")) break;
    sectionLines.push(line);
  }

  const sectionText = sectionLines.join(" ").replace(/\s+/g, " ").trim();
  return sectionText || null;
}

function compactSnapshotText(value: string | null): string | null {
  if (!value) return null;
  return value.length > 90 ? `${value.slice(0, 90)}...` : value;
}

function normalizeResidentName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

function sortCareDetailRecords(details: CareDetailRecord[]): CareDetailRecord[] {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;

    const updatedCompare = (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    if (updatedCompare !== 0) return updatedCompare;

    return Number(b.detailId) - Number(a.detailId);
  });
}

function mergeCareDetailRecords(
  currentDetails: CareDetailRecord[],
  historyDetails: CareDetailRecord[],
): CareDetailRecord[] {
  const byId = new Map<string, CareDetailRecord>();

  for (const detail of currentDetails) {
    byId.set(detail.detailId, detail);
  }

  for (const detail of historyDetails) {
    const existing = byId.get(detail.detailId);
    if (!existing || existing.source === "history") {
      byId.set(detail.detailId, detail);
    }
  }

  return sortCareDetailRecords(Array.from(byId.values()));
}

function toResidentCareDetail(
  resident: ResidentSummary,
  details: ManagementCareDetailSummary[],
): ResidentCareDetail | null {
  const sortedDetails = [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });

  return {
    residentId: String(resident.residentId),
    name: resident.name,
    room: resident.room?.trim() || "호실 미등록",
    latestSent: sortedDetails[0]
      ? formatDate(sortedDetails[0].recordDate ?? sortedDetails[0].updatedAt)
      : "-",
    details: sortedDetails.map((detail) => ({
      detailId: String(detail.detailId),
      recordDate: formatDate(detail.recordDate),
      updatedAt: detail.updatedAt,
      status: "ready",
      source: "management",
    })),
  };
}

function getRecordKey(residentId: string, detailId: string): string {
  return `${residentId}:${detailId}`;
}

function normalizeHistoryDate(value: string | null | undefined): string {
  const text = value?.trim() ?? "";
  const match = text.match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!match) return text;
  return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
}

function getSendHistoryRecordKey(residentId: string | number, recordDate: string | null | undefined): string {
  return `${residentId}:${normalizeHistoryDate(recordDate)}`;
}

function mergeSendHistories(...groups: DetailSendHistory[][]): DetailSendHistory[] {
  const byId = new Map<string, DetailSendHistory>();
  for (const group of groups) {
    for (const history of group) {
      byId.set(history.notificationId, history);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId),
  );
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
  const [sendHistoryByDetailId, setSendHistoryByDetailId] = useState<Record<string, DetailSendHistory[]>>({});
  const [sendHistoryByRecordKey, setSendHistoryByRecordKey] = useState<Record<string, DetailSendHistory[]>>({});
  const [historyResidentsById, setHistoryResidentsById] = useState<Record<string, ResidentCareDetail>>({});
  const [expandedSendIdByDetailId, setExpandedSendIdByDetailId] = useState<Record<string, string>>({});
  const [expandedSendBodyById, setExpandedSendBodyById] = useState<Record<string, boolean>>({});
  const [sendDetailStates, setSendDetailStates] = useState<Record<string, SendDetailState>>({});
  const [isLoadingSendHistory, setIsLoadingSendHistory] = useState(false);
  const [sendHistoryError, setSendHistoryError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const requestControllersRef = useRef<Set<AbortController>>(new Set());
  const componentMountedRef = useRef(true);
  const sendHistoryUploadsRef = useRef<NotifUploadSummary[] | null>(null);
  const sendHistoryScannedRef = useRef(false);
  const sendHistoryScanInFlightRef = useRef(false);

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
      componentMountedRef.current = false;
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
        setActiveDetailId("");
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

  const loadSendHistories = useCallback(() => {
    if (sendHistoryScannedRef.current || sendHistoryScanInFlightRef.current) return;

    sendHistoryScanInFlightRef.current = true;
    setIsLoadingSendHistory(true);
    setSendHistoryError("");

    void (async () => {
      try {
        let uploads = sendHistoryUploadsRef.current;
        if (!uploads) {
          const uploadData = await listNotifUploads();
          uploads = uploadData.uploads;
          sendHistoryUploadsRef.current = uploads;
        }

        const itemResults = await mapWithConcurrency(
          uploads,
          DETAIL_LIST_CONCURRENCY,
          async (upload) => {
            try {
              const itemData = await listNotifUploadItems(upload.uploadId);
              return itemData.items.map((item) => ({ item, uploadId: upload.uploadId }));
            } catch {
              return [];
            }
          },
        );

        if (!componentMountedRef.current) return;

        const nextHistory: Record<string, DetailSendHistory[]> = {};
        const nextHistoryByRecordKey: Record<string, DetailSendHistory[]> = {};
        const nextHistoryResidentsById: Record<string, ResidentCareDetail> = {};
        for (const result of itemResults) {
          for (const { item, uploadId } of result) {
            const detailId = String(item.refinedRecordId);
            const residentId = String(item.residentId);
            const sentAt = item.sentAt ?? item.createdAt;
            const history: DetailSendHistory = {
              notificationId: String(item.notificationId),
              uploadId: String(uploadId),
              date: formatDateTime(sentAt),
              sortAt: parseIsoTime(sentAt),
              guardianName: item.guardianName,
              status: item.status,
              templateCode: item.templateCode || "템플릿 미정",
              failReason: item.failReason,
            };
            const histories = nextHistory[detailId] ?? [];
            histories.push(history);
            nextHistory[detailId] = histories;

            const recordKey = getSendHistoryRecordKey(item.residentId, item.targetDate);
            const recordHistories = nextHistoryByRecordKey[recordKey] ?? [];
            recordHistories.push(history);
            nextHistoryByRecordKey[recordKey] = recordHistories;

            const historyResident = nextHistoryResidentsById[residentId] ?? {
              residentId,
              name: item.residentName?.trim() || `입소자 ${residentId}`,
              room: "발송 이력",
              latestSent: "-",
              details: [],
            };
            historyResident.details = mergeCareDetailRecords(historyResident.details, [
              {
                detailId,
                recordDate: formatDate(item.targetDate),
                updatedAt: sentAt,
                status: "ready",
                source: "history",
              },
            ]);
            historyResident.latestSent = historyResident.details[0]?.recordDate ?? "-";
            nextHistoryResidentsById[residentId] = historyResident;
          }
        }

        for (const histories of Object.values(nextHistory)) {
          histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
        }
        for (const histories of Object.values(nextHistoryByRecordKey)) {
          histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
        }

        sendHistoryScannedRef.current = true;
        setSendHistoryByDetailId(nextHistory);
        setSendHistoryByRecordKey(nextHistoryByRecordKey);
        setHistoryResidentsById(nextHistoryResidentsById);
      } catch {
        if (componentMountedRef.current) {
          setSendHistoryByDetailId({});
          setSendHistoryByRecordKey({});
          setHistoryResidentsById({});
          setSendHistoryError("발송 이력을 불러오지 못했습니다.");
        }
      } finally {
        sendHistoryScanInFlightRef.current = false;
        if (componentMountedRef.current) setIsLoadingSendHistory(false);
      }
    })();
  }, []);

  const loadSendDetail = useCallback((notificationIdValue: string) => {
    const notificationId = parsePositiveId(notificationIdValue);
    if (!notificationId) return;

    const existing = sendDetailStates[notificationIdValue];
    if (existing?.detail || existing?.isLoading) return;

    setSendDetailStates((current) => ({
      ...current,
      [notificationIdValue]: {
        isLoading: true,
        error: null,
      },
    }));

    void getNotifItemDetail(notificationId)
      .then((detail) => {
        setSendDetailStates((current) => ({
          ...current,
          [notificationIdValue]: {
            isLoading: false,
            error: null,
            detail,
          },
        }));
      })
      .catch(() => {
        setSendDetailStates((current) => ({
          ...current,
          [notificationIdValue]: {
            isLoading: false,
            error: "발송 당시 내용을 불러오지 못했습니다.",
          },
        }));
      });
  }, [sendDetailStates]);

  const residentsWithHistory = useMemo(() => {
    const nextResidents = residents.map((resident) => ({
      ...resident,
      details: [...resident.details],
    }));
    const byId = new Map(nextResidents.map((resident) => [resident.residentId, resident]));
    const byName = new Map(
      nextResidents.map((resident) => [normalizeResidentName(resident.name), resident]),
    );

    for (const historyResident of Object.values(historyResidentsById)) {
      const target =
        byId.get(historyResident.residentId) ??
        byName.get(normalizeResidentName(historyResident.name));

      if (!target) {
        const historyOnlyResident = {
          ...historyResident,
          details: sortCareDetailRecords(historyResident.details),
        };
        nextResidents.push(historyOnlyResident);
        byId.set(historyOnlyResident.residentId, historyOnlyResident);
        byName.set(normalizeResidentName(historyOnlyResident.name), historyOnlyResident);
        continue;
      }

      target.details = mergeCareDetailRecords(target.details, historyResident.details);
      target.latestSent = target.details[0]?.recordDate ?? target.latestSent;
    }

    return nextResidents;
  }, [historyResidentsById, residents]);

  const filteredResidents = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return residentsWithHistory.filter((resident) => {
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
  }, [query, residentsWithHistory, statusFilter]);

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
  const totalDetails = residentsWithHistory.reduce((sum, resident) => sum + resident.details.length, 0);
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
    setActiveDetailId("");
  }, [filteredResidents, selectedResidentId]);

  useEffect(() => {
    if (!selectedResident || !activeDetailId) return;
    const activeDetail = selectedResident.details.find((detail) => detail.detailId === activeDetailId);
    if (!activeDetail || activeDetail.source === "history") return;
    loadDetail(selectedResident.residentId, activeDetailId);
  }, [activeDetailId, loadDetail, selectedResident]);

  useEffect(() => {
    if (isLoading) return;
    loadSendHistories();
  }, [isLoading, loadSendHistories]);

  useEffect(() => {
    if (!activeDetailId) return;
    const selectedSendId = expandedSendIdByDetailId[activeDetailId];
    if (!selectedSendId) return;
    loadSendDetail(selectedSendId);
  }, [
    activeDetailId,
    expandedSendIdByDetailId,
    loadSendDetail,
  ]);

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
                    {residentsWithHistory.length}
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
                    const meta = latest ? statusMeta[latest.status] : null;

                    return (
                      <button
                        key={resident.residentId}
                        type="button"
                        onClick={() => {
                          setSelectedResidentId(resident.residentId);
                          setActiveDetailId("");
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
                      {selectedResident?.latestSent && selectedResident.latestSent !== "-"
                        ? `최근 ${selectedResident.latestSent}`
                        : selectedResident
                          ? "상세기록 없음"
                          : ""}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 p-5">
                  {(selectedResident?.details ?? []).map((detail) => {
                    const expanded = activeDetailId === detail.detailId;
                    const isHistoryDetail = detail.source === "history";
                    const meta = statusMeta[detail.status];
                    const state = selectedResident
                      ? detailStates[getRecordKey(selectedResident.residentId, detail.detailId)]
                      : undefined;
                    const loadedDetail = state?.detail;
                    const summaryText =
                      state?.error ??
                      (isHistoryDetail && !loadedDetail
                        ? "발송 이력으로 복원한 상세기록입니다. 발송 박스를 열면 당시 보낸 내용을 확인할 수 있습니다."
                        : getDetailSummary(loadedDetail));
                    const sendHistory = mergeSendHistories(
                      sendHistoryByDetailId[detail.detailId] ?? [],
                      selectedResident
                        ? sendHistoryByRecordKey[
                            getSendHistoryRecordKey(selectedResident.residentId, detail.recordDate)
                          ] ?? []
                        : [],
                    );
                    const selectedSendId = expandedSendIdByDetailId[detail.detailId] ?? "";
                    const selectedSendState = selectedSendId
                      ? sendDetailStates[selectedSendId]
                      : undefined;
                    const selectedSendHistory = sendHistory.find(
                      (history) => history.notificationId === selectedSendId,
                    );
                    const selectedSendSnapshot = getSnapshotText(selectedSendState?.detail);
                    const sendPreviewLoading =
                      Boolean(selectedSendHistory) &&
                      (!selectedSendState || selectedSendState.isLoading);
                    const historyPreviewPlaceholder = "발송 박스를 열면 확인할 수 있습니다.";
                    const healthPreviewText = selectedSendHistory
                      ? sendPreviewLoading
                        ? "발송 내용 불러오는 중"
                        : selectedSendState?.error
                          ? "확인 불가"
                          : compactSnapshotText(
                              getSnapshotSection(selectedSendSnapshot, "건강간호"),
                            ) ?? "발송 본문에서 확인"
                      : isHistoryDetail
                        ? historyPreviewPlaceholder
                        : state?.error
                        ? "확인 불가"
                        : getHealthText(loadedDetail);
                    const activityPreviewText = selectedSendHistory
                      ? sendPreviewLoading
                        ? "발송 내용 불러오는 중"
                        : selectedSendState?.error
                          ? "확인 불가"
                          : compactSnapshotText(
                              getSnapshotSection(selectedSendSnapshot, "식사신체활동"),
                            ) ?? "발송 본문에서 확인"
                      : isHistoryDetail
                        ? historyPreviewPlaceholder
                        : state?.error
                        ? "확인 불가"
                        : getActivityText(loadedDetail);
                    const programPreviewText = selectedSendHistory
                      ? sendPreviewLoading
                        ? "발송 내용 불러오는 중"
                        : selectedSendState?.error
                          ? "확인 불가"
                          : compactSnapshotText(
                              getSnapshotSection(selectedSendSnapshot, "프로그램"),
                            ) ?? "발송 본문에서 확인"
                      : isHistoryDetail
                        ? historyPreviewPlaceholder
                        : state?.error
                        ? "확인 불가"
                        : getProgramText(loadedDetail);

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
                            {isLoadingSendHistory
                              ? "발송 확인 중"
                              : sendHistory.length > 0
                                ? `발송 ${sendHistory.length}건`
                                : `상세 ID ${detail.detailId}`}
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

                            <div className="mt-5 border border-[#D8DEE8] bg-white p-4">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                  <p className="text-[13px] text-[#6B7785]">발송 이력</p>
                                  <p
                                    className="mt-1 text-[17px] leading-snug text-[#172033]"
                                    style={{ fontWeight: 800 }}
                                  >
                                    {sendHistory.length > 0
                                      ? `총 ${sendHistory.length}건`
                                      : "아직 연결된 발송 이력이 없습니다"}
                                  </p>
                                </div>
                                <span className="text-[12px] text-[#6B7785]">
                                  같은 상세기록으로 보낸 알림톡을 시간순으로 표시합니다.
                                </span>
                              </div>

                              {isLoadingSendHistory ? (
                                <div className="mt-3 flex items-center gap-2 border border-[#E1E6ED] bg-[#FAFBFD] px-3 py-2 text-[13px] text-[#6B7785]">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  발송 이력 확인 중
                                </div>
                              ) : sendHistoryError ? (
                                <p className="mt-3 border border-[#E8C1C1] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B94242]">
                                  {sendHistoryError}
                                </p>
                              ) : sendHistory.length > 0 ? (
                                <div className="mt-3 space-y-2">
                                  {sendHistory.map((history, index) => {
                                    const sendMeta = sendStatusMeta[history.status];
                                    const selected = history.notificationId === selectedSendId;
                                    const sendOrder = sendHistory.length - index;
                                    return (
                                      <div key={history.notificationId}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setExpandedSendIdByDetailId((current) => {
                                              const nextId =
                                                current[detail.detailId] === history.notificationId
                                                  ? ""
                                                  : history.notificationId;
                                              return {
                                                ...current,
                                                [detail.detailId]: nextId,
                                              };
                                            });
                                            setExpandedSendBodyById((current) => ({
                                              ...current,
                                              [history.notificationId]: false,
                                            }));
                                            if (!selected) loadSendDetail(history.notificationId);
                                          }}
                                          className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2 text-left transition ${
                                            selected
                                              ? "border-[#3F7251] bg-[#F4FAF6]"
                                              : "border-[#E1E6ED] bg-white hover:border-[#C7DBCC] hover:bg-[#FAFCFA]"
                                          }`}
                                        >
                                          <span className="text-[13px] text-[#6B7785]">#{sendOrder}</span>
                                          <span className="min-w-0 flex-1 truncate text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                                            {history.date || "-"} · {history.guardianName}
                                          </span>
                                          <span className={`hidden border px-2 py-1 text-[12px] sm:inline-flex ${sendMeta.className}`}>
                                            {sendMeta.label}
                                          </span>
                                          {selected ? (
                                            <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                          ) : (
                                            <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                          )}
                                        </button>
                                        {selected ? (
                                          <div className="border-x border-b border-[#E1E6ED] bg-white p-4">
                                            {history.failReason ? (
                                              <p className="mb-3 border border-[#E8C1C1] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B94242]">
                                                {history.failReason}
                                              </p>
                                            ) : null}
                                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                              <div className="min-w-0">
                                                <p className="text-[13px] text-[#6B7785]">보호자 화면 확인</p>
                                                <p className="mt-1 text-[16px] leading-snug text-[#172033]" style={{ fontWeight: 800 }}>
                                                  알림톡 상세페이지 미리보기
                                                </p>
                                                <p className="mt-1 text-[13px] leading-relaxed text-[#6B7785]">
                                                  {history.date} · {history.guardianName}에게 보낸 내용 기준입니다.
                                                </p>
                                              </div>
                                              {selectedResident && !isHistoryDetail ? (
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
                                              ) : null}
                                            </div>

                                            <div className="mt-4 grid gap-3 md:grid-cols-3">
                                              <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                                  <HeartPulse className="h-4 w-4" />
                                                  건강·간호
                                                </div>
                                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                                  {healthPreviewText}
                                                </p>
                                              </div>
                                              <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                                  <Activity className="h-4 w-4" />
                                                  식사·신체활동
                                                </div>
                                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                                  {activityPreviewText}
                                                </p>
                                              </div>
                                              <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                                <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                                  <ClipboardList className="h-4 w-4" />
                                                  프로그램
                                                </div>
                                                <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                                  {programPreviewText}
                                                </p>
                                              </div>
                                            </div>

                                            <div className="mt-4 border border-[#E1E6ED] bg-[#FAFBFD]">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setExpandedSendBodyById((current) => ({
                                                    ...current,
                                                    [history.notificationId]: !current[history.notificationId],
                                                  }))
                                                }
                                                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                                              >
                                                <span>
                                                  <span className="block text-[13px] text-[#6B7785]">
                                                    알림톡 발송 당시 저장된 본문입니다.
                                                  </span>
                                                  <span className="mt-0.5 block text-[12px] text-[#8A96A6]">
                                                    필요할 때만 열어서 확인합니다.
                                                  </span>
                                                </span>
                                                {expandedSendBodyById[history.notificationId] ? (
                                                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                                ) : (
                                                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                                )}
                                              </button>
                                              {expandedSendBodyById[history.notificationId] ? (
                                                <div className="border-t border-[#E1E6ED] p-4">
                                                  {sendPreviewLoading ? (
                                                    <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                                      <Loader2 className="h-4 w-4 animate-spin" />
                                                      발송 내용 불러오는 중
                                                    </div>
                                                  ) : selectedSendState?.error ? (
                                                    <p className="text-[13px] text-[#B94242]">
                                                      {selectedSendState.error}
                                                    </p>
                                                  ) : selectedSendState?.detail ? (
                                                    <p className="whitespace-pre-wrap break-words border border-[#D8DEE8] bg-white p-3 text-[14px] leading-relaxed text-[#303A49]">
                                                      {getSentSnapshotText(selectedSendState.detail)}
                                                    </p>
                                                  ) : (
                                                    <p className="text-[13px] text-[#6B7785]">
                                                      발송 이력을 열면 당시 보낸 내용이 표시됩니다.
                                                    </p>
                                                  )}
                                                </div>
                                              ) : null}
                                            </div>
                                          </div>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="mt-3 border border-[#E1E6ED] bg-[#FAFBFD] px-3 py-2 text-[13px] text-[#6B7785]">
                                  발송 내역 표에 저장된 이력이 아직 이 상세기록과 연결되지 않았습니다.
                                </p>
                              )}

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
                  {selectedResident && selectedResident.details.length === 0 ? (
                    <div className="border border-[#E1E6ED] bg-[#FAFBFD] px-5 py-10 text-center">
                      <p className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                        아직 승인된 상세 기록이 없습니다.
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#6B7785]">
                        알림톡 업로드와 AI 정제가 완료되면 이곳에 상세기록이 표시됩니다.
                      </p>
                    </div>
                  ) : null}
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
