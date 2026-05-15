import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  createFacility,
  updateFacility,
  type FacilityUpsertRequest,
} from "../../lib/management-api";
import { ApiError } from "../../lib/api-client";
import {
  getSavedFacilityProfile,
  isFacilityProfileReady,
  saveFacilityProfile,
} from "../../lib/facility-profile";

const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";
const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15";

type DraftState = {
  name: string;
  contactPhone: string;
  contactEmail: string;
  contractStartedAt: string; // YYYY-MM-DD
  contractEndedAt: string;
  sendTime: string; // HH:mm
};

const emptyDraft: DraftState = {
  name: "",
  contactPhone: "",
  contactEmail: "",
  contractStartedAt: "",
  contractEndedAt: "",
  sendTime: "18:00",
};

function toDateInputValue(value: string | null | undefined) {
  return value ? value.slice(0, 10) : "";
}

function toTimeInputValue(value: string | null | undefined) {
  return value ? value.slice(0, 5) : "18:00";
}

function getInitialDraft(): DraftState {
  const saved = getSavedFacilityProfile();
  if (!saved) return emptyDraft;

  return {
    name: saved.name,
    contactPhone: saved.contactPhone ?? "",
    contactEmail: saved.contactEmail ?? "",
    contractStartedAt: toDateInputValue(saved.contractStartedAt),
    contractEndedAt: toDateInputValue(saved.contractEndedAt),
    sendTime: toTimeInputValue(saved.sendTime),
  };
}

/** YYYY-MM-DD 형식의 날짜를 ISO OffsetDateTime(자정 기준)으로 변환 */
function toIsoOffsetDateTime(value: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // 백엔드 OffsetDateTime을 만족시키기 위해 자정 시각과 +09:00 오프셋(KST)을 붙임
  return `${trimmed}T00:00:00+09:00`;
}

/** "HH:mm" 입력값을 백엔드 LocalTime 호환 문자열로 정규화 */
function normalizeSendTime(value: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // "HH:mm" → "HH:mm:00"
  return /^\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
}

/**
 * 시설(Facility) 정보를 등록/수정한다.
 *
 * 백엔드 제약: GET /api/management/facility 엔드포인트가 없어 현재 등록된 시설 정보를 미리 불러올 수 없다.
 * 따라서 폼은 빈 상태로 시작하며, 사용자가 채워서 PATCH(수정)을 시도한다. 시설 row가 아직 없는 신규 시설이면
 * PATCH가 실패할 수 있으므로 그 경우에 한해 POST(등록)로 폴백한다.
 */
export function FacilityFormSection() {
  const [draft, setDraft] = useState<DraftState>(() => getInitialDraft());
  const [showFirstSavePulse, setShowFirstSavePulse] = useState(
    () => !isFacilityProfileReady(),
  );
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => draft.name.trim().length > 0 && draft.contractStartedAt.trim().length > 0,
    [draft],
  );

  function update<K extends keyof DraftState>(key: K, value: DraftState[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setShowSuccess(false);
    setSaveError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || saving) return;
    setSaving(true);
    setSaveError(null);
    setShowSuccess(false);

    const startedAt = toIsoOffsetDateTime(draft.contractStartedAt);
    if (!startedAt) {
      setSaveError("계약 시작일을 입력해 주세요.");
      setSaving(false);
      return;
    }

    const body: FacilityUpsertRequest = {
      name: draft.name.trim(),
      contactPhone: draft.contactPhone.trim() || null,
      contactEmail: draft.contactEmail.trim() || null,
      contractStartedAt: startedAt,
      contractEndedAt: toIsoOffsetDateTime(draft.contractEndedAt),
      sendTime: normalizeSendTime(draft.sendTime),
    };

    // PATCH 우선 시도 (이미 시설이 등록되어 있는 일반적 케이스).
    // 시설 미등록이면 백엔드가 4xx로 응답할 수 있어 그땐 POST로 폴백.
    try {
      const saved = await updateFacility(body);
      saveFacilityProfile(saved);
      setShowFirstSavePulse(false);
      setShowSuccess(true);
    } catch (patchErr) {
      try {
        const saved = await createFacility(body);
        saveFacilityProfile(saved);
        setShowFirstSavePulse(false);
        setShowSuccess(true);
      } catch (postErr) {
        const err = postErr;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "시설 정보 저장 중 오류가 발생했습니다.";
        setSaveError(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <style>{`
        @keyframes hangyeolFacilityPulse {
          0%, 100% {
            border-color: #D8DEE8;
            box-shadow: 0 14px 34px -32px rgba(20, 35, 58, 0.45), 0 0 0 0 rgba(82, 170, 111, 0.26);
            transform: scale(1);
          }
          50% {
            border-color: #72BF86;
            box-shadow: 0 18px 42px -28px rgba(20, 35, 58, 0.42), 0 0 0 5px rgba(82, 170, 111, 0.13), 0 0 28px rgba(82, 170, 111, 0.28);
            transform: scale(1.004);
          }
        }
        .hangyeol-facility-first-save-pulse {
          animation: hangyeolFacilityPulse 1.65s ease-in-out infinite;
          transform-origin: center;
        }
      `}</style>
      <section
        className={`${cardClass} transition ${
          showFirstSavePulse ? "hangyeol-facility-first-save-pulse" : ""
        }`}
        onPointerDownCapture={() => {
          if (showFirstSavePulse) setShowFirstSavePulse(false);
        }}
      >
      <header className="border-b border-[#E1E6ED] px-5 py-4">
        <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
          시설 정보 등록·수정
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#677180]">
          시설명·연락처·계약 기간·기본 발송 시각을 한 번에 저장합니다. 처음 이용 전 반드시 한 번 저장해 주세요.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>시설명 *</span>
            <input
              className={inputClass}
              value={draft.name}
              onChange={(event) => update("name", event.target.value)}
              maxLength={100}
              required
              placeholder="예: 한결요양원"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>대표 연락처</span>
            <input
              className={inputClass}
              value={draft.contactPhone}
              onChange={(event) => update("contactPhone", event.target.value)}
              maxLength={20}
              placeholder="02-0000-0000"
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={labelClass}>대표 이메일</span>
            <input
              type="email"
              className={inputClass}
              value={draft.contactEmail}
              onChange={(event) => update("contactEmail", event.target.value)}
              maxLength={100}
              placeholder="contact@hangyeol.kr"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>계약 시작일 *</span>
            <input
              type="date"
              className={inputClass}
              value={draft.contractStartedAt}
              onChange={(event) => update("contractStartedAt", event.target.value)}
              required
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>계약 종료일</span>
            <input
              type="date"
              className={inputClass}
              value={draft.contractEndedAt}
              onChange={(event) => update("contractEndedAt", event.target.value)}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>기본 발송 시각</span>
            <input
              type="time"
              className={inputClass}
              value={draft.sendTime}
              onChange={(event) => update("sendTime", event.target.value)}
            />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
            {saveError ? (
              <span className="text-[#B91C1C]" style={{ fontWeight: 700 }}>
                {saveError}
              </span>
            ) : showSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                <CheckCircle2 className="h-4 w-4" />
                시설 정보가 저장되었습니다.
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="inline-flex h-10 items-center gap-1.5 border border-[#263247] bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#1c2b46] disabled:cursor-not-allowed disabled:border-[#AEB8C8] disabled:bg-[#AEB8C8]"
            style={{ fontWeight: 760 }}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {saving ? "저장 중" : "시설 정보 저장"}
          </button>
        </div>
      </form>
      </section>
    </>
  );
}
