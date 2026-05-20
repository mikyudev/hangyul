import { Loader2, Trash2, X } from "lucide-react";
import type { Guardian, Resident } from "./types";
import {
  dateInputPattern,
  isValidDateText,
  type DeleteTarget,
} from "./resident-management-utils";
export function ResidentModal({
  draft,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Resident, "id" | "guardianIds">;
  onChange: (patch: Partial<Omit<Resident, "id" | "guardianIds">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit =
    draft.name.trim().length > 0 &&
    draft.room.trim().length > 0 &&
    isValidDateText(draft.birthDate) &&
    isValidDateText(draft.admissionDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>입소자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            이름
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            층
            <input value={draft.floor} onChange={(event) => onChange({ floor: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            호실
            <input value={draft.room} onChange={(event) => onChange({ room: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            생년월일
            <input value={draft.birthDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ birthDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.birthDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            입소일
            <input value={draft.admissionDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ admissionDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.admissionDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

export function GuardianModal({
  draft,
  residents,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Guardian, "id">;
  residents: Resident[];
  onChange: (patch: Partial<Omit<Guardian, "id">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit = draft.name.trim().length > 0 && draft.phone.trim().length > 0 && draft.residentId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>보호자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            보호자명
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            관계
            <input value={draft.relation} onChange={(event) => onChange({ relation: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연락처
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(event) => onChange({ phone: event.target.value })}
              className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]"
            />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연결 입소자
            <select value={draft.residentId} onChange={(event) => onChange({ residentId: event.target.value })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {residents.map((resident) => (
                <option key={resident.id} value={resident.id}>{resident.name} · {resident.floor} {resident.room}</option>
              ))}
            </select>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

export function DeleteConfirmModal({
  target,
  busy,
  onClose,
  onConfirm,
}: {
  target: DeleteTarget;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const subjectLabel = target.kind === "resident" ? "입소자" : "보호자";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <section
        className="w-full max-w-[480px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2 text-[#9F3A3A]">
            <Trash2 className="h-5 w-5" />
            <h2 id="delete-confirm-title" className="text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
              정말 삭제하시겠습니까?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-5 text-[14px] leading-relaxed text-[#4B5563]">
          <p>
            <span className="text-[#172033]" style={{ fontWeight: 760 }}>{target.name}</span>
            {` ${subjectLabel} 정보를 삭제합니다.`}
          </p>
          <div className="border border-[#F0D1D1] bg-[#FFF8F8] px-3.5 py-3 text-[13px] text-[#5C3131]">
            삭제 후에는 목록에서 바로 사라지며, 필요한 경우 다시 등록해야 합니다.
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] disabled:cursor-not-allowed disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 border border-[#B44B4B] bg-[#B44B4B] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-70"
            style={{ fontWeight: 760 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            삭제
          </button>
        </footer>
      </section>
    </div>
  );
}
