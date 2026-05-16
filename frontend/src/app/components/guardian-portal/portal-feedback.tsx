import { useEffect, useState } from "react";

export const GUARDIAN_PORTAL_TEXT = {
  loading: "기록을 불러오는 중입니다.",
  errResidents: "연결된 어르신 정보를 불러오지 못했습니다.",
  errDetails: "상세 기록 목록을 불러오지 못했습니다.",
  emptyResidents: "현재 연결된 어르신이 없습니다. 시설 관리자에게 문의해 주세요.",
  emptyDetails: "새로 도착한 어르신 소식이 없습니다.",
} as const;

export function useTemporaryNotice() {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return { notice, showNotice: setNotice };
}

export function TodayRecordNotice({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      className="fixed left-1/2 top-5 z-50 w-[calc(100%-32px)] max-w-[560px] -translate-x-1/2 rounded-[12px] border border-[#BFDCC8] bg-white px-5 py-4 text-center text-[18px] text-[#071D36] shadow-[0_24px_64px_-34px_rgba(6,23,43,0.45)]"
      style={{ fontWeight: 860 }}
    >
      {message}
    </div>
  );
}

export function getGuardianLabel(name: string) {
  const trimmed = name.trim();
  if (!trimmed || trimmed === "보호자") return "보호자님";
  return `${trimmed} 보호자님`;
}
