import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
} from "lucide-react";
import {
  createFacility,
  getFacility,
  updateFacility,
  type FacilityDetail,
  type FacilityUpsertRequest,
} from "../../lib/management-api";
import { ApiError } from "../../lib/api-client";
import {
  getSavedFacilityProfile,
  isFacilityDetailReady,
  isFacilityProfileReady,
  saveFacilityProfile,
} from "../../lib/facility-profile";

const cardClass =
  "border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]";
const labelClass = "text-[12px] text-[#6E7786]";
const inputClass =
  "h-10 w-full border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15 disabled:cursor-not-allowed disabled:bg-[#F7F9FC] disabled:text-[#8A94A6]";
const dateButtonClass =
  "flex h-12 w-full items-center justify-between border border-[#D8DEE8] bg-white px-4 text-left text-[15px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15 disabled:cursor-not-allowed disabled:bg-[#F7F9FC] disabled:text-[#8A94A6]";

type DraftState = {
  name: string;
  contactPhone: string;
  contactEmail: string;
  contractStartedAt: string; // YYYY-MM-DD
  contractEndedAt: string;
};

const emptyDraft: DraftState = {
  name: "",
  contactPhone: "",
  contactEmail: "",
  contractStartedAt: "",
  contractEndedAt: "",
};

function toDateInputValue(value: string | null | undefined) {
  return value ? value.slice(0, 10) : "";
}

function toDraftState(
  saved: Pick<
    FacilityDetail,
    "name" | "contactPhone" | "contactEmail" | "contractStartedAt" | "contractEndedAt"
  >,
): DraftState {
  return {
    name: saved.name,
    contactPhone: saved.contactPhone ?? "",
    contactEmail: saved.contactEmail ?? "",
    contractStartedAt: toDateInputValue(saved.contractStartedAt),
    contractEndedAt: toDateInputValue(saved.contractEndedAt),
  };
}

function getInitialDraft(): DraftState {
  const saved = getSavedFacilityProfile();
  return saved ? toDraftState(saved) : emptyDraft;
}

/** YYYY-MM-DD 형식의 날짜를 ISO OffsetDateTime(자정 기준)으로 변환 */
function toIsoOffsetDateTime(value: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // 백엔드 OffsetDateTime을 만족시키기 위해 자정 시각과 +09:00 오프셋(KST)을 붙임
  return `${trimmed}T00:00:00+09:00`;
}

const weekdayLabels = ["일", "월", "화", "수", "목", "금", "토"];
const monthOptions = Array.from({ length: 12 }, (_, index) => index);

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string | null | undefined) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function shiftMonth(year: number, month: number, amount: number) {
  const next = new Date(year, month + amount, 1);
  return { year: next.getFullYear(), month: next.getMonth() };
}

function buildCalendarCells(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const startDate = new Date(year, month, 1 - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);
    return date;
  });
}

type LargeDatePickerProps = {
  label: string;
  value: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
};

function LargeDatePicker({
  label,
  value,
  required = false,
  disabled = false,
  onChange,
}: LargeDatePickerProps) {
  const baseDate = parseDateInput(value) ?? new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(baseDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const nextBaseDate = parseDateInput(value) ?? new Date();
    setViewYear(nextBaseDate.getFullYear());
    setViewMonth(nextBaseDate.getMonth());
  }, [open, value]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const selectedYear = parseDateInput(value)?.getFullYear() ?? currentYear;
    const start = Math.min(currentYear - 10, selectedYear - 2);
    const end = Math.max(currentYear + 10, selectedYear + 2);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [value]);

  const cells = useMemo(() => buildCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const selectedValue = value;
  const todayValue = formatDateInput(new Date());

  function moveMonth(amount: number) {
    const next = shiftMonth(viewYear, viewMonth, amount);
    setViewYear(next.year);
    setViewMonth(next.month);
  }

  function selectDate(date: Date) {
    onChange(formatDateInput(date));
    setOpen(false);
  }

  return (
    <div className="relative flex flex-col gap-2">
      <span className={labelClass}>
        {label}
        {required ? " *" : ""}
      </span>
      <button
        type="button"
        className={dateButtonClass}
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value || "연도-월-일"}</span>
        <CalendarDays className="h-5 w-5 shrink-0 text-[#111827]" />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-[80] border border-[#CAD3E1] bg-white p-4 shadow-[0_24px_48px_-30px_rgba(20,35,58,0.58)]">
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center border border-[#D8DEE8] bg-white text-[#263247] transition hover:bg-[#F4F7FA]"
              onClick={() => moveMonth(-1)}
              aria-label="이전 달"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <select
              className="h-10 flex-1 border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15"
              value={viewYear}
              onChange={(event) => setViewYear(Number(event.target.value))}
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}년
                </option>
              ))}
            </select>

            <select
              className="h-10 flex-1 border border-[#D8DEE8] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/15"
              value={viewMonth}
              onChange={(event) => setViewMonth(Number(event.target.value))}
            >
              {monthOptions.map((month) => (
                <option key={month} value={month}>
                  {month + 1}월
                </option>
              ))}
            </select>

            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center border border-[#D8DEE8] bg-white text-[#263247] transition hover:bg-[#F4F7FA]"
              onClick={() => moveMonth(1)}
              aria-label="다음 달"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-[#6E7786]">
            {weekdayLabels.map((weekday) => (
              <div key={weekday} className="py-1" style={{ fontWeight: 760 }}>
                {weekday}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((date) => {
              const dateValue = formatDateInput(date);
              const isCurrentMonth = date.getMonth() === viewMonth;
              const isSelected = selectedValue === dateValue;
              const isToday = todayValue === dateValue;

              return (
                <button
                  key={dateValue}
                  type="button"
                  className={`h-11 border text-[14px] transition ${
                    isSelected
                      ? "border-[#263247] bg-[#263247] text-white"
                      : isToday
                        ? "border-[#72BF86] bg-[#F3FAF5] text-[#2F6E43]"
                        : "border-transparent bg-white text-[#172033] hover:border-[#CAD3E1] hover:bg-[#F4F7FA]"
                  } ${!isCurrentMonth && !isSelected && !isToday ? "text-[#9AA4B2]" : ""}`}
                  style={{ fontWeight: isSelected || isToday ? 760 : 600 }}
                  onClick={() => selectDate(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            {!required ? (
              <button
                type="button"
                className="h-9 border border-[#D8DEE8] px-3 text-[12.5px] text-[#6E7786] transition hover:bg-[#F4F7FA]"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                날짜 비우기
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className="h-9 border border-[#D8DEE8] px-3 text-[12.5px] text-[#3F7251] transition hover:bg-[#F3FAF5]"
              onClick={() => selectDate(new Date())}
              style={{ fontWeight: 760 }}
            >
              오늘 선택
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * 시설(Facility) 정보를 조회하고 등록/수정한다.
 *
 * 진입 시 GET /api/management/facility로 기존 정보를 채우고,
 * 저장 시 PATCH를 우선 시도한 뒤 신규 시설이면 POST로 폴백한다.
 */
export function FacilityFormSection() {
  const [draft, setDraft] = useState<DraftState>(() => getInitialDraft());
  const [isEditing, setIsEditing] = useState(false);
  const [showFirstSavePulse, setShowFirstSavePulse] = useState(
    () => !isFacilityProfileReady(),
  );
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const userEditedRef = useRef(false);

  const canSubmit = useMemo(
    () =>
      draft.name.trim().length > 0 &&
      draft.contactPhone.trim().length > 0 &&
      draft.contractStartedAt.trim().length > 0,
    [draft],
  );
  const formDisabled = !isEditing || loadingExisting || saving;

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    setLoadingExisting(true);
    getFacility({ signal: controller.signal })
      .then((facility) => {
        if (cancelled) return;
        if (!userEditedRef.current) {
          setDraft(toDraftState(facility));
        }
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;

        // 아직 시설 정보가 없는 계정은 빈 폼으로 시작하면 된다.
        if (err instanceof ApiError && [403, 404].includes(err.status)) {
          return;
        }

        setSaveError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "기존 시설 정보를 불러오지 못했습니다.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  function update<K extends keyof DraftState>(key: K, value: DraftState[K]) {
    if (!isEditing) return;
    userEditedRef.current = true;
    setDraft((current) => ({ ...current, [key]: value }));
    setShowSuccess(false);
    setSaveError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isEditing || !canSubmit || saving) return;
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
    };

    // PATCH 우선 시도 (이미 시설이 등록되어 있는 일반적 케이스).
    // 시설 미등록이면 백엔드가 4xx로 응답할 수 있어 그땐 POST로 폴백.
    try {
      const saved = await updateFacility(body);
      if (!isFacilityDetailReady(saved)) {
        setSaveError("시설명, 대표 연락처, 계약 시작일을 모두 입력해 주세요.");
        return;
      }
      saveFacilityProfile(saved);
      setShowFirstSavePulse(false);
      setIsEditing(false);
      setShowSuccess(true);
    } catch (patchErr) {
      try {
        const saved = await createFacility(body);
        if (!isFacilityDetailReady(saved)) {
          setSaveError("시설명, 대표 연락처, 계약 시작일을 모두 입력해 주세요.");
          return;
        }
        saveFacilityProfile(saved);
        setShowFirstSavePulse(false);
        setIsEditing(false);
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
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
                시설 정보 등록·수정
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#677180]">
                시설명·연락처·계약 기간을 저장합니다. 처음 이용 전 반드시 한 번 저장해 주세요.
              </p>
            </div>
            <button
              type="button"
              disabled={isEditing || loadingExisting || saving}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-[#D8DEE8] bg-white px-3 text-[12.5px] text-[#263247] transition hover:border-[#263247] hover:bg-[#F4F7FA] disabled:cursor-default disabled:border-[#D8DEE8] disabled:bg-[#F7F9FC] disabled:text-[#8A94A6]"
              style={{ fontWeight: 760 }}
              onClick={() => {
                setIsEditing(true);
                setShowSuccess(false);
                setSaveError(null);
              }}
            >
              <Pencil className="h-4 w-4" />
              {isEditing ? "수정 중" : "수정"}
            </button>
          </div>
        </header>

      <form onSubmit={handleSubmit} className="px-5 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>시설명 *</span>
            <input
              className={inputClass}
              value={draft.name}
              onChange={(event) => update("name", event.target.value)}
              disabled={formDisabled}
              maxLength={100}
              required
              placeholder="예: 한결요양원"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={labelClass}>대표 연락처 *</span>
            <input
              className={inputClass}
              value={draft.contactPhone}
              onChange={(event) => update("contactPhone", event.target.value)}
              disabled={formDisabled}
              maxLength={20}
              required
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
              disabled={formDisabled}
              maxLength={100}
              placeholder="contact@hangyeol.kr"
            />
          </label>

          <LargeDatePicker
            label="계약 시작일"
            value={draft.contractStartedAt}
            required
            disabled={formDisabled}
            onChange={(value) => update("contractStartedAt", value)}
          />

          <LargeDatePicker
            label="계약 종료일"
            value={draft.contractEndedAt}
            disabled={formDisabled}
            onChange={(value) => update("contractEndedAt", value)}
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-[20px] text-[12.5px]">
            {loadingExisting ? (
              <span className="inline-flex items-center gap-1.5 text-[#6E7786]" style={{ fontWeight: 700 }}>
                <Loader2 className="h-4 w-4 animate-spin" />
                기존 시설 정보를 불러오는 중입니다.
              </span>
            ) : saveError ? (
              <span className="text-[#B91C1C]" style={{ fontWeight: 700 }}>
                {saveError}
              </span>
            ) : showSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F7251]" style={{ fontWeight: 700 }}>
                <CheckCircle2 className="h-4 w-4" />
                시설 정보가 저장되었습니다.
              </span>
            ) : !isEditing ? (
              <span className="text-[#6E7786]" style={{ fontWeight: 700 }}>
                수정 버튼을 누르면 편집할 수 있습니다.
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={!isEditing || !canSubmit || saving}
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
