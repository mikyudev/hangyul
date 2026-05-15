import { apiFetch } from "./api-client";
import { API_PATHS } from "./api-paths";

export type NotifSendRecordResult = {
  refinedRecordId: number;
  residentId: number;
  dispatched: number;
  scheduled: number;
  skipped: number;
  failed: number;
};

export type NotifSendResult = {
  dispatched: number;
  scheduled: number;
  skipped: number;
  failed: number;
  scheduledAt: string | null;
  perRecord: NotifSendRecordResult[];
};

export type NotifDeliveryMode = "IMMEDIATE" | "SCHEDULED";

export type SendNotifsOptions = {
  deliveryMode?: NotifDeliveryMode;
  sendTime?: string;
  scheduledAt?: string;
};

async function parseData<T>(response: Response): Promise<T> {
  const json = await response.json();
  if (json && typeof json === "object" && "data" in json) {
    return json.data as T;
  }
  return json as T;
}

/** 승인된 초안(refinedRecordIds)에 대해 보호자에게 실제 알림톡을 발송한다. */
export async function sendNotifs(
  refinedRecordIds: number[],
  options: SendNotifsOptions = {},
): Promise<NotifSendResult> {
  const res = await apiFetch(API_PATHS.notif.send, {
    method: "POST",
    body: {
      refinedRecordIds,
      deliveryMode: options.deliveryMode ?? "IMMEDIATE",
      sendTime: options.sendTime,
      scheduledAt: options.scheduledAt,
    },
  });
  return parseData(res);
}
