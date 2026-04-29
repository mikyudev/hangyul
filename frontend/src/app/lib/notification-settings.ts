const ENABLED_KEY = "hangyeol.notif.scheduledEnabled";
const SEND_TIME_KEY = "hangyeol.notif.sendTime";

export const DEFAULT_SEND_TIME = "18:00";

export type ScheduledSendSettings = {
  enabled: boolean;
  sendTime: string;
};

function isValidTime(value: string) {
  return /^\d{2}:\d{2}$/.test(value);
}

export function getScheduledSendSettings(): ScheduledSendSettings {
  if (typeof window === "undefined") {
    return { enabled: false, sendTime: DEFAULT_SEND_TIME };
  }

  const enabled = window.localStorage.getItem(ENABLED_KEY) === "true";
  const storedTime = window.localStorage.getItem(SEND_TIME_KEY);
  const sendTime = storedTime && isValidTime(storedTime) ? storedTime : DEFAULT_SEND_TIME;

  return { enabled, sendTime };
}

export function saveScheduledSendSettings(settings: ScheduledSendSettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ENABLED_KEY, String(settings.enabled));
  window.localStorage.setItem(SEND_TIME_KEY, settings.sendTime);
}
