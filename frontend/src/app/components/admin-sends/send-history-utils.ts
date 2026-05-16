import { type NotifUploadItem, type NotifUploadSummary } from "../../lib/notif-history-api";
import { type ResidentSummary } from "../../lib/management-api";

export type InnerTab = "batch" | "by-resident";
type ChannelType = "카카오 알림톡" | "카카오 알림톡 + SMS" | "SMS";
export type SortDirection = "asc" | "desc";
export type SortKey = "date" | "template" | "channel" | "total";
export type ResidentSortKey = "name" | "room" | "totalSent" | "lastSent";

export type SendRecord = {
  id: string;
  date: string;
  template: string;
  total: number;
  channel: ChannelType;
  preview: string;
};

type ResidentSendHistory = {
  id: string;
  date: string;
  template: string;
  channel: ChannelType;
  preview: string;
};

export type ResidentSendRecord = {
  residentId: string;
  residentName: string;
  room: string;
  totalSent: number;
  lastSent: string;
  primaryChannel: ChannelType;
  history: ResidentSendHistory[];
};


const notifStatusLabels: Record<NotifUploadItem["status"], string> = {
  QUEUED: "대기",
  SENT: "성공",
  FAILED: "실패",
};

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function parseSendDate(value: string) {
  const match = value.match(/^(\d{4})\.(\d{2})\.(\d{2}) (\d{2}):(\d{2})/);
  if (!match) return 0;
  const [, year, month, day, hour, minute] = match;
  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  ).getTime();
}

export function compareText(a: string, b: string) {
  return a.localeCompare(b, "ko-KR", { numeric: true });
}

function parseDateInput(value: string) {
  if (!value) return Number.NaN;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
}

function endOfDayInput(value: string) {
  if (!value) return Number.NaN;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
}

export function withinDateRange(timestamp: number, fromInput: string, toInput: string) {
  if (fromInput) {
    const fromTs = parseDateInput(fromInput);
    if (!Number.isNaN(fromTs) && timestamp < fromTs) return false;
  }
  if (toInput) {
    const toTs = endOfDayInput(toInput);
    if (!Number.isNaN(toTs) && timestamp > toTs) return false;
  }
  return true;
}

function buildResidentHistoryPreview(item: NotifUploadItem): string {
  if (item.status === "FAILED" && item.failReason) return item.failReason;
  const status = notifStatusLabels[item.status] ?? item.status;
  return `${item.guardianName} 보호자 · ${status}`;
}

export function buildResidentSendRecords(
  items: NotifUploadItem[],
  residents: ResidentSummary[],
): ResidentSendRecord[] {
  const roomByResidentId = new Map(
    residents.map((resident) => [
      resident.residentId,
      resident.room?.trim() || "호실 미정",
    ]),
  );
  const grouped = new Map<string, ResidentSendRecord>();

  for (const item of items) {
    const residentId = String(item.residentId);
    const date = formatDateTime(item.sentAt ?? item.createdAt);
    const entry: ResidentSendHistory = {
      id: String(item.notificationId),
      date,
      template: item.templateCode || "템플릿 미정",
      channel: "카카오 알림톡",
      preview: buildResidentHistoryPreview(item),
    };
    const previous = grouped.get(residentId);
    if (previous) {
      previous.history.push(entry);
      continue;
    }
    grouped.set(residentId, {
      residentId,
      residentName: item.residentName,
      room: roomByResidentId.get(item.residentId) ?? "호실 미정",
      totalSent: 0,
      lastSent: date,
      primaryChannel: "카카오 알림톡",
      history: [entry],
    });
  }

  return Array.from(grouped.values()).map((record) => {
    const history = [...record.history].sort(
      (a, b) => parseSendDate(b.date) - parseSendDate(a.date),
    );
    return {
      ...record,
      totalSent: history.length,
      lastSent: history[0]?.date ?? "-",
      history,
    };
  });
}

export function mapUploadToSendRecord(upload: NotifUploadSummary): SendRecord {
  const preview =
    `발송 ${upload.sentCount}건 / 실패 ${upload.failedCount}건 / 대기 ${upload.queuedCount}건` +
    (upload.targetPeriod ? ` · 대상 기간 ${upload.targetPeriod}` : "");
  return {
    id: String(upload.uploadId),
    date: formatDateTime(upload.uploadedAt),
    template: upload.fileName || `업로드 #${upload.uploadId}`,
    total: upload.totalCount,
    channel: "카카오 알림톡",
    preview,
  };
}
