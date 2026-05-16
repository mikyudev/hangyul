import { apiFetch } from "./api-client";
import { API_PATH_FNS, API_PATHS } from "./api-paths";

export type NotifStatus = "QUEUED" | "SCHEDULED" | "SENT" | "FAILED";

export type NotifUploadSummary = {
  uploadId: number;
  fileName: string;
  targetPeriod: string;
  uploadedAt: string;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  queuedCount: number;
  lastSentAt: string | null;
};

export type NotifUploadItem = {
  notificationId: number;
  refinedRecordId: number;
  residentId: number;
  residentName: string;
  guardianId: number;
  guardianName: string;
  templateCode: string;
  targetDate: string;
  status: NotifStatus;
  sentAt: string | null;
  createdAt: string;
  failReason: string | null;
};

export type NotifItemDetail = NotifUploadItem & {
  uploadId: number;
  uploadFileName: string;
  sentTextSnapshot: string | null;
};

export type NotifResidentSummaryItem = {
  notificationId: number;
  uploadId: number | null;
  refinedRecordId: number;
  residentId: number;
  residentName: string;
  residentRoom: string | null;
  guardianId: number;
  guardianName: string;
  templateCode: string;
  targetDate: string | null;
  status: "QUEUED" | "SCHEDULED" | "SENT" | "FAILED";
  sentAt: string | null;
  createdAt: string;
  failReason: string | null;
};

async function parseData<T>(response: Response): Promise<T> {
  const json = await response.json();
  if (json && typeof json === "object" && "data" in json) {
    return json.data as T;
  }
  return json as T;
}

/** GET /api/notif/uploads — 발송 내역(엑셀 묶음 단위) 리스트 */
export async function listNotifUploads(
  startDate?: string,
  endDate?: string,
): Promise<{ uploads: NotifUploadSummary[]; totalCount: number }> {
  const params = new URLSearchParams();
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const query = params.toString();
  const url = query ? `${API_PATHS.notif.uploads}?${query}` : API_PATHS.notif.uploads;
  const res = await apiFetch(url);
  return parseData(res);
}

/** GET /api/notif/uploads/{uploadId}/items — 발송 내역 건당 리스트 */
export async function listNotifUploadItems(
  uploadId: number,
): Promise<{ uploadId: number; items: NotifUploadItem[]; totalCount: number }> {
  const res = await apiFetch(API_PATH_FNS.notifUploadItems(uploadId));
  return parseData(res);
}

/** GET /api/notif/items/{notificationId} — 발송 내역 건당 상세 */
export async function getNotifItemDetail(notificationId: number): Promise<NotifItemDetail> {
  const res = await apiFetch(API_PATH_FNS.notifItemDetail(notificationId));
  return parseData(res);
}

export async function listNotifResidentSummaries(
  startDate?: string,
  endDate?: string,
): Promise<{ items: NotifResidentSummaryItem[]; totalCount: number }> {
  const params = new URLSearchParams();
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const query = params.toString();
  const url = query
    ? `${API_PATHS.notif.residentSummary}?${query}`
    : API_PATHS.notif.residentSummary;
  const res = await apiFetch(url);
  return parseData(res);
}
