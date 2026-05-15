const ENABLED_KEY = "hangyeol.notif.scheduledEnabled";
const SEND_DATE_KEY = "hangyeol.notif.sendDate";
const SEND_TIME_KEY = "hangyeol.notif.sendTime";
const LAST_RESERVATION_KEY = "hangyeol.notif.lastReservation";

export const DEFAULT_SEND_TIME = "18:00";

export type ScheduledSendSettings = {
  enabled: boolean;
  sendDate: string;
  sendTime: string;
};

export type ScheduledReservationSummary = {
  recipientCount: number;
  scheduledAt: string;
  scheduledAtLabel: string;
  savedAt: number;
};

function isValidTime(value: string) {
  return /^\d{2}:\d{2}$/.test(value);
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeSendDate(value: string | null) {
  const today = getTodayDateString();
  if (!value || !isValidDate(value)) return today;
  return value < today ? today : value;
}

export function normalizeScheduledSendSettings(settings: ScheduledSendSettings): ScheduledSendSettings {
  const sendTime = isValidTime(settings.sendTime) ? settings.sendTime : DEFAULT_SEND_TIME;
  const sendDate = normalizeSendDate(settings.sendDate);

  return {
    enabled: settings.enabled,
    sendDate,
    sendTime,
  };
}

export function getScheduledSendSettings(): ScheduledSendSettings {
  if (typeof window === "undefined") {
    return { enabled: false, sendDate: getTodayDateString(), sendTime: DEFAULT_SEND_TIME };
  }

  const enabled = window.localStorage.getItem(ENABLED_KEY) === "true";
  const sendDate = normalizeSendDate(window.localStorage.getItem(SEND_DATE_KEY));
  const storedTime = window.localStorage.getItem(SEND_TIME_KEY);
  const sendTime = storedTime && isValidTime(storedTime) ? storedTime : DEFAULT_SEND_TIME;

  return normalizeScheduledSendSettings({ enabled, sendDate, sendTime });
}

export function saveScheduledSendSettings(settings: ScheduledSendSettings) {
  if (typeof window === "undefined") return;
  const normalized = normalizeScheduledSendSettings(settings);
  window.localStorage.setItem(ENABLED_KEY, String(normalized.enabled));
  window.localStorage.setItem(SEND_DATE_KEY, normalized.sendDate);
  window.localStorage.setItem(SEND_TIME_KEY, normalized.sendTime);
}

export function formatScheduledSendLabel(settings: ScheduledSendSettings) {
  const normalized = normalizeScheduledSendSettings(settings);
  const date = normalized.sendDate.replaceAll("-", ".");
  return `${date} ${normalized.sendTime}`;
}

export function getScheduledSendOffsetDateTime(settings: ScheduledSendSettings) {
  const normalized = normalizeScheduledSendSettings(settings);
  return `${normalized.sendDate}T${normalized.sendTime}:00+09:00`;
}

export function getScheduledSendDate(settings: ScheduledSendSettings) {
  const normalized = normalizeScheduledSendSettings(settings);
  return new Date(`${normalized.sendDate}T${normalized.sendTime}:00`);
}

export function isScheduledSendInPast(settings: ScheduledSendSettings) {
  return getScheduledSendDate(settings).getTime() <= Date.now();
}

export function formatScheduledAtLabel(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}.${month}.${day} ${hours}:${minutes}`;
}

export function saveScheduledReservationSummary(summary: {
  recipientCount: number;
  scheduledAt: string;
  scheduledAtLabel?: string | null;
}) {
  if (typeof window === "undefined") return;
  const scheduledAtLabel = summary.scheduledAtLabel ?? formatScheduledAtLabel(summary.scheduledAt);
  if (!scheduledAtLabel) return;

  window.localStorage.setItem(
    LAST_RESERVATION_KEY,
    JSON.stringify({
      recipientCount: summary.recipientCount,
      scheduledAt: summary.scheduledAt,
      scheduledAtLabel,
      savedAt: Date.now(),
    } satisfies ScheduledReservationSummary),
  );
}

export function getScheduledReservationSummary(): ScheduledReservationSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_RESERVATION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ScheduledReservationSummary>;
    if (
      typeof parsed.recipientCount !== "number" ||
      typeof parsed.scheduledAt !== "string" ||
      typeof parsed.scheduledAtLabel !== "string" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }

    const scheduledDate = new Date(parsed.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      return null;
    }

    return {
      recipientCount: parsed.recipientCount,
      scheduledAt: parsed.scheduledAt,
      scheduledAtLabel: parsed.scheduledAtLabel,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function clearScheduledReservationSummary() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LAST_RESERVATION_KEY);
}
