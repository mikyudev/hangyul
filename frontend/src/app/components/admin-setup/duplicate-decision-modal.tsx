import { useEffect } from "react";
import { Check, Info, Loader2, X } from "lucide-react";
import type { SetupKind } from "./types";

type Props = {
  kind: SetupKind;
  targetPeriod: string;
  onAccept: () => void;
  onReject: () => void;
  busy?: boolean;
};

/**
 * 입소자/보호자 재업로드 시 백엔드가 `requiresDecision: true`로 돌려보내면 띄우는 안내 모달.
 */
export function DuplicateDecisionModal({ kind, targetPeriod, onAccept, onReject, busy = false }: Props) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);
  const isResident = kind === "residents";
  const subjectLabel = isResident ? "입소자" : "보호자";

  return (
    <div
      className="fixed inset-0 z-50 bg-[rgba(20,35,58,0.42)]"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute left-[50vw] top-[50dvh] max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white shadow-[0_24px_60px_-24px_rgba(20,35,58,0.35)]">
        <header className="flex items-center justify-between bg-[#F4F6F8] px-5 py-4">
          <div className="flex items-center gap-2 text-[#374151]">
            <Info className="h-5 w-5" />
            <h2 className="text-[15px]" style={{ fontWeight: 760 }}>
              {subjectLabel} 전체 명단 교체
            </h2>
          </div>
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5 space-y-3 text-[13.5px] leading-relaxed text-[#4B5563]">
          <p>
            기존에 업로드된 {subjectLabel} 명단이 새 파일로 <span className="text-[#111827]" style={{ fontWeight: 700 }}>전체 교체</span>됩니다.
          </p>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] text-[#374151]">
            <p style={{ fontWeight: 680 }}>새 파일에 없는 기존 {subjectLabel}는 자동으로 삭제됩니다.</p>
            <p className="mt-1 text-[#6B7280]">항상 전체 최신 명단이 포함된 파일을 올려 주세요.</p>
            <p className="mt-1.5 flex items-center gap-1 text-[13.5px] text-[#3F7251]" style={{ fontWeight: 680 }}>
              <Check className="h-3.5 w-3.5 shrink-0" />
              기존 보호자의 알림톡 수신 동의 상태는 유지됩니다.
            </p>
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#E5E7EB] px-5 py-4">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[13px] text-[#4B5563] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 700 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#111827] px-5 text-[13px] text-white transition hover:bg-[#374151] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 760 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            전체 명단 교체
          </button>
        </footer>
      </div>
    </div>
  );
}
