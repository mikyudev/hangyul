import { useEffect, useState } from "react";
import { ArrowRight, Clock, X } from "lucide-react";
import {
  clearScheduledReservationSummary,
  getScheduledReservationSummary,
} from "../../lib/notification-settings";

function formatReservationNoticeTime(scheduledAt: string) {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  if (sameDay(date, now)) return `오늘 ${time}`;
  if (sameDay(date, tomorrow)) return `내일 ${time}`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${time}`;
}

function formatReservationCompleteTime(scheduledAt: string) {
  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return null;
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return `${month}월 ${day}일 ${time}`;
}

export function ScheduledReservationStatus() {
  const [reservationSummary, setReservationSummary] = useState(() => getScheduledReservationSummary());

  useEffect(() => {
    const refresh = () => {
      setReservationSummary(getScheduledReservationSummary());
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const scheduledTime = reservationSummary ? new Date(reservationSummary.scheduledAt).getTime() : null;
  const reservationCompleted = typeof scheduledTime === "number" && Number.isFinite(scheduledTime) && scheduledTime <= Date.now();

  useEffect(() => {
    if (!reservationSummary || reservationCompleted || typeof scheduledTime !== "number" || !Number.isFinite(scheduledTime)) return;
    const delay = Math.max(0, scheduledTime - Date.now()) + 500;
    const timer = window.setTimeout(() => {
      setReservationSummary(getScheduledReservationSummary());
    }, Math.min(delay, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [reservationCompleted, reservationSummary, scheduledTime]);

  if (!reservationSummary || typeof scheduledTime !== "number" || !Number.isFinite(scheduledTime)) return null;

  const noticeTime = formatReservationNoticeTime(reservationSummary.scheduledAt) ?? reservationSummary.scheduledAtLabel;
  const completeTime = formatReservationCompleteTime(reservationSummary.scheduledAt) ?? reservationSummary.scheduledAtLabel;
  const handleClose = () => {
    clearScheduledReservationSummary();
    setReservationSummary(null);
  };

  if (!reservationCompleted) {
    return (
      <div className="border border-[#D7E5D8] bg-[#F6FBF6] px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-white text-[#2F6B48]">
              <Clock className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[15px] text-[#172033]" style={{ fontWeight: 800 }}>
                예약 발송 대기 중
              </p>
              <p className="mt-1 text-[13px] text-[#477253]">
                {reservationSummary.recipientCount}명에게 보낼 알림톡이 {noticeTime}에 발송될 예정입니다.
              </p>
            </div>
          </div>
          <a
            href="/admin/workflow"
            className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            알림톡 발송으로 이동
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4">
      <div className="w-full max-w-[520px] border border-[#D7E5D8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]">
        <header className="flex items-center justify-between border-b border-[#E5EAF0] bg-[#F3F8F4] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-white text-[#2F6B48]">
              <Clock className="h-5 w-5" />
            </span>
            <p className="text-[16px] text-[#172033]" style={{ fontWeight: 800 }}>
              예약 발송이 완료되었습니다
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#4E5866] transition hover:bg-white hover:text-[#172033]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5">
          <p className="text-[15px] leading-relaxed text-[#263247]" style={{ fontWeight: 720 }}>
            {completeTime}에 예약한 {reservationSummary.recipientCount}명에게 알림톡이 발송되었습니다!
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#677180]">
            발송 내역에서 예약 발송 결과를 다시 확인할 수 있습니다.
          </p>
        </div>
        <div className="flex justify-end border-t border-[#E5EAF0] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="h-10 bg-[#263247] px-5 text-[13px] text-white transition hover:bg-[#172033]"
            style={{ fontWeight: 760 }}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
