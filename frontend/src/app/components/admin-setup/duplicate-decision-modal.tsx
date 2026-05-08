import { useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import type { SetupKind } from "./types";

type Props = {
  kind: SetupKind;
  targetPeriod: string;
  onAccept: () => void;
  onReject: () => void;
  /** ACCEPT/REJECT 결정 후 백엔드 처리 중인 동안 버튼 비활성화 */
  busy?: boolean;
};

/**
 * 입소자/보호자 재업로드 시 백엔드가 `requiresDecision: true`로 돌려보내면 띄우는 경고 모달.
 *
 * 백엔드 동작은 단순 덮어쓰기가 아니라 "전체 명단 교체"이며, 새 파일에 없는 기존 입소자/보호자는
 * cascade 삭제(돌봄기록·알림톡 이력 포함)된다. 운영자가 "한 명만 추가하려고 한 명짜리 엑셀을
 * 올리는" 케이스에서 데이터 손실을 막기 위해 명시적인 체크박스 확인 후에만 ACCEPT를 허용한다.
 */
export function DuplicateDecisionModal({ kind, targetPeriod, onAccept, onReject, busy = false }: Props) {
  const [acknowledged, setAcknowledged] = useState(false);
  const isResident = kind === "residents";
  const subjectLabel = isResident ? "입소자" : "보호자";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[560px] border-2 border-[#DC2626] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]">
        <header className="flex items-center justify-between bg-[#DC2626] px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-white" />
            <h2 className="text-[16px] text-white" style={{ fontWeight: 800 }}>
              {subjectLabel} 명단 전체 동기화 — 신중히 진행해 주세요
            </h2>
          </div>
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5 space-y-3 text-[13.5px] leading-relaxed text-[#4E5866]">
          <p>
            대상 기간 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{targetPeriod || "-"}</span>에 이미 업로드된 데이터가 있습니다.
          </p>
          <p>
            <span className="text-[#172033]" style={{ fontWeight: 760 }}>이 업로드는 단순 추가가 아닌 "전체 명단 교체"입니다.</span>{" "}
            업로드한 엑셀에 들어있는 {subjectLabel}만 남고, 새 파일에 없는 기존 {subjectLabel}는 삭제됩니다.
          </p>
          {isResident ? (
            <div className="border border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#B91C1C]">
              <p style={{ fontWeight: 720 }}>입소자가 삭제되면 함께 삭제되는 항목</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>해당 입소자의 모든 돌봄기록 원본·정제본</li>
                <li>해당 입소자에 대해 발송 대기 중이거나 발송 완료된 알림톡 이력</li>
                <li>해당 입소자에 연결된 보호자 매핑</li>
              </ul>
            </div>
          ) : (
            <div className="border border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#B91C1C]">
              <p style={{ fontWeight: 720 }}>보호자 매핑이 삭제되면</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>해당 보호자-입소자 연결이 끊어져 알림톡이 더 이상 발송되지 않습니다</li>
                <li>그 시설에서 더 이상 연결되지 않는 보호자는 시설 매핑에서 분리됩니다</li>
              </ul>
            </div>
          )}
          <p className="text-[12.5px] text-[#7A8898]">
            한 명을 추가하려고 한 명짜리 엑셀을 올리면 기존 모든 {subjectLabel}가 삭제됩니다. 항상 <span style={{ fontWeight: 720 }}>전체 최신 명단</span>이 들어 있는 파일을 올려 주세요.
          </p>

          <label className="mt-2 flex items-start gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-2.5 text-[12.5px] text-[#172033]">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              disabled={busy}
              className="mt-0.5 h-4 w-4 cursor-pointer accent-[#DC2626] disabled:cursor-not-allowed"
            />
            <span>
              위 내용을 확인했고, 이 파일이 <span style={{ fontWeight: 720 }}>전체 명단</span>이라는 것을 알고 있습니다.
            </span>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ fontWeight: 760 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={!acknowledged || busy}
            className="inline-flex h-10 items-center gap-1.5 bg-[#DC2626] px-5 text-[13px] text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#E5A5A5]"
            style={{ fontWeight: 800 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            전체 명단 교체 진행
          </button>
        </footer>
      </div>
    </div>
  );
}
