import type {
  ManagementCareDetail,
  ManagementCareDetailSummary,
  ResidentSummary,
} from "../../lib/management-api";
import type { NotifItemDetail } from "../../lib/notif-history-api";
import type { CareDetailRecord, DetailSendHistory, ResidentCareDetail } from "./types";

const koreaDateTimeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

export async function mapWithConcurrency<T, R>(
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

export function formatDate(iso?: string | null): string {
  if (!iso) return "-";
  return iso.slice(0, 10).replaceAll("-", ".");
}

export function formatDateTime(iso?: string | null): string {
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

export function parseIsoTime(value?: string | null): number {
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

export function getDetailSummary(detail?: ManagementCareDetail): string {
  if (!detail) return "상세 본문을 불러오는 중입니다.";

  return (
    firstText(detail.currentText, [
      ["summary"],
      ["message"],
      ["content"],
      ["sections", "summary"],
      ["healthNursing", "summary"],
      ["mealNutrition", "summary"],
      ["physicalSupport", "summary"],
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

export function getHealthText(detail?: ManagementCareDetail): string {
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

export function getActivityText(detail?: ManagementCareDetail): string {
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

export function getProgramText(detail?: ManagementCareDetail): string {
  if (!detail) return "불러오는 중";
  if (detail.programs.length === 0) return "연결된 프로그램 없음";

  const attendedCount = detail.programs.filter((program) => program.attended === true).length;
  return `연결 ${detail.programs.length}건 · 참석 ${attendedCount}건`;
}

export function getSentSnapshotText(detail?: NotifItemDetail): string {
  const text = detail?.sentTextSnapshot?.trim();
  return text || "저장된 발송 본문이 없습니다.";
}

export function getSnapshotText(detail?: NotifItemDetail): string | null {
  const text = detail?.sentTextSnapshot?.trim();
  return text || null;
}

function normalizeSnapshotHeading(value: string): string {
  return value.replace(/[·•\s]/g, "").toLowerCase();
}

export function getSnapshotSection(snapshot: string | null, heading: string): string | null {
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

export function compactSnapshotText(value: string | null): string | null {
  if (!value) return null;
  return value.length > 90 ? `${value.slice(0, 90)}...` : value;
}

export function normalizeResidentName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

export function sortCareDetailRecords(details: CareDetailRecord[]): CareDetailRecord[] {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;

    const updatedCompare = (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    if (updatedCompare !== 0) return updatedCompare;

    return Number(b.detailId) - Number(a.detailId);
  });
}

export function mergeCareDetailRecords(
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

export function toResidentCareDetail(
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

export function getRecordKey(residentId: string, detailId: string): string {
  return `${residentId}:${detailId}`;
}

function normalizeHistoryDate(value: string | null | undefined): string {
  const text = value?.trim() ?? "";
  const match = text.match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!match) return text;
  return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
}

export function getSendHistoryRecordKey(
  residentId: string | number,
  recordDate: string | null | undefined,
): string {
  return `${residentId}:${normalizeHistoryDate(recordDate)}`;
}

export function mergeSendHistories(...groups: DetailSendHistory[][]): DetailSendHistory[] {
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

export function getGuardianPreviewHref(residentId: string, detailId: string): string {
  const search = new URLSearchParams({ residentId, detailId });
  return `/admin/care-details/preview?${search.toString()}`;
}

export function parsePositiveId(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function isResidentCareDetail(
  value: ResidentCareDetail | null,
): value is ResidentCareDetail {
  return value !== null;
}
