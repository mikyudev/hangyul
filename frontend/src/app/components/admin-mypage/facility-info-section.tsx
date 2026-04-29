import { useMemo, useState, type FormEvent } from "react";
import { Building2, CheckCircle2 } from "lucide-react";

type FacilityInfo = {
  name: string;
  contactPhone: string;
  contactEmail: string;
  contractStartedAt: string;
  contractEndedAt: string;
};

const initialFacility: FacilityInfo = {
  name: "한결요양원",
  contactPhone: "02-1234-5678",
  contactEmail: "admin@hangyeol.kr",
  contractStartedAt: "2025-09-01",
  contractEndedAt: "2026-08-31",
};

const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";
const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15";
const readOnlyClass =
  "h-10 w-full border border-[#E1E6ED] bg-[#F4F6F9] px-3 text-[14px] text-[#4E5866]";

export function FacilityInfoSection() {
  const [saved, setSaved] = useState<FacilityInfo>(initialFacility);
  const [draft, setDraft] = useState<FacilityInfo>(initialFacility);
  const [showSuccess, setShowSuccess] = useState(false);

  const dirty = useMemo(
    () =>
      draft.name !== saved.name ||
      draft.contactPhone !== saved.contactPhone ||
      draft.contactEmail !== saved.contactEmail,
    [draft, saved],
  );

  function update<K extends keyof FacilityInfo>(key: K, value: FacilityInfo[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setShowSuccess(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty) return;
    setSaved(draft);
    setShowSuccess(true);
  }

  function handleReset() {
    setDraft(saved);
    setShowSuccess(false);
  }

  return (
    <section className={cardClass}>
      <header className="flex items-start gap-3 border-b border-[#E1E6ED] px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
          <Building2 className="h-[18px] w-[18px]" />
        </span>
        <div>
          <p className="text-[11px] uppercase text-[#6E7786]">Facility</p>
          <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
            시설 정보
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#677180]">
            계약 정보는 운영팀이 관리합니다. 연락 가능한 정보를 최신 상태로 유지해 주세요.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>시설명</span>
            <input
              className={inputClass}
              value={draft.name}
              onChange={(event) => update("name", event.target.value)}
              maxLength={100}
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>대표 연락처</span>
            <input
              className={inputClass}
              value={draft.contactPhone}
              onChange={(event) => update("contactPhone", event.target.value)}
              placeholder="02-0000-0000"
              maxLength={20}
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={labelClass}>이메일</span>
            <input
              type="email"
              className={inputClass}
              value={draft.contactEmail}
              onChange={(event) => update("contactEmail", event.target.value)}
              maxLength={100}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>계약 시작일</span>
            <input className={readOnlyClass} value={draft.contractStartedAt} readOnly tabIndex={-1} />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>계약 종료일</span>
            <input className={readOnlyClass} value={draft.contractEndedAt} readOnly tabIndex={-1} />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
            {showSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                <CheckCircle2 className="h-4 w-4" />
                시설 정보가 저장되었습니다.
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty}
              className="h-10 border border-[#D8DEE8] bg-white px-4 text-[13px] text-[#4E5866] transition hover:border-[#AEB8C8] hover:bg-[#F3F6FB] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 700 }}
            >
              되돌리기
            </button>
            <button
              type="submit"
              disabled={!dirty}
              className="h-10 border border-[#263247] bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#1c2b46] disabled:cursor-not-allowed disabled:border-[#AEB8C8] disabled:bg-[#AEB8C8]"
              style={{ fontWeight: 760 }}
            >
              저장
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
