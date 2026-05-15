import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import {
  DEFAULT_SEND_TIME,
  getScheduledSendSettings,
  getTodayDateString,
  normalizeScheduledSendSettings,
  saveScheduledSendSettings,
  type ScheduledSendSettings,
} from "../../lib/notification-settings";

const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";
const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15 disabled:cursor-not-allowed disabled:bg-[#F4F6F9] disabled:text-[#9AA3AE]";

export function SendTimeSection() {
  const [saved, setSaved] = useState<ScheduledSendSettings>(() => getScheduledSendSettings());
  const [draft, setDraft] = useState<ScheduledSendSettings>(saved);
  const [showSuccess, setShowSuccess] = useState(false);

  const dirty = useMemo(
    () => draft.enabled !== saved.enabled || draft.sendDate !== saved.sendDate || draft.sendTime !== saved.sendTime,
    [draft, saved],
  );

  function update<K extends keyof ScheduledSendSettings>(key: K, value: ScheduledSendSettings[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setShowSuccess(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty) return;
    const normalized = normalizeScheduledSendSettings(draft);
    saveScheduledSendSettings(normalized);
    setDraft(normalized);
    setSaved(normalized);
    setShowSuccess(true);
  }

  return (
    <section className={cardClass}>
      <header className="border-b border-[#E1E6ED] px-5 py-4">
        <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
          예약 발송 설정
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#677180]">
          사용 안 함 상태에서는 알림톡 발송 화면에서 직접 보낼 때만 발송됩니다.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[14px] text-[#172033]" style={{ fontWeight: 720 }}>
              매일 같은 시각에 자동 발송
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#677180]">
              승인된 알림톡이 설정된 시각에 일괄 발송됩니다.
            </p>
          </div>
          <label className="inline-flex items-center gap-2">
            <span className="text-[12.5px] text-[#4E5866]">
              {draft.enabled ? "사용" : "사용 안 함"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              onClick={() => update("enabled", !draft.enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                draft.enabled ? "bg-[#263247]" : "bg-[#C4CCD8]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-[0_1px_2px_rgba(20,35,58,0.25)] transition-transform duration-200 ${
                  draft.enabled ? "translate-x-[22px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[200px_200px_1fr] sm:items-end">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>예약 발송 날짜</span>
            <input
              type="date"
              min={getTodayDateString()}
              className={inputClass}
              value={draft.sendDate}
              onChange={(event) => update("sendDate", event.target.value)}
              disabled={!draft.enabled}
              required={draft.enabled}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>예약 발송 시각</span>
            <input
              type="time"
              className={inputClass}
              value={draft.sendTime}
              onChange={(event) => update("sendTime", event.target.value)}
              disabled={!draft.enabled}
              required={draft.enabled}
            />
          </label>

          <p className="text-[12.5px] text-[#7A8898] sm:pb-2.5">
            기본값은 {DEFAULT_SEND_TIME}입니다. 발송 직전 1시간 이내에는 변경이 반영되지 않을 수 있습니다.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
            {showSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                <CheckCircle2 className="h-4 w-4" />
                예약 발송 설정이 저장되었습니다.
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={!dirty}
            className="h-10 border border-[#263247] bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#1c2b46] disabled:cursor-not-allowed disabled:border-[#AEB8C8] disabled:bg-[#AEB8C8]"
            style={{ fontWeight: 760 }}
          >
            저장
          </button>
        </div>
      </form>
    </section>
  );
}
