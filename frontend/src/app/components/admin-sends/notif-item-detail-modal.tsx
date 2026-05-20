import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, MessageCircle, X } from "lucide-react";
import {
  getNotifItemDetail,
  type NotifItemDetail,
  type NotifStatus,
} from "../../lib/notif-history-api";
import { ApiError } from "../../lib/api-client";

type Props = {
  notificationId: number | null;
  onClose: () => void;
};

const statusLabel: Record<NotifStatus, string> = {
  SCHEDULED: "예약",
  QUEUED: "대기",
  SENT: "성공",
  FAILED: "실패",
};

const statusClass: Record<NotifStatus, string> = {
  SCHEDULED: "bg-[#EAF2FF] text-[#2456A6]",
  QUEUED: "bg-[#FFF2DA] text-[#9A661F]",
  SENT: "bg-[#E9F1EC] text-[#2F6B48]",
  FAILED: "bg-[#FCEEEE] text-[#B23A3A]",
};

function formatDateTime(value: string | null): string {
  if (!value) return "-";
  // 백엔드는 ISO_OFFSET_DATE_TIME 형식이라 그대로 Date로 파싱 가능
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${year}.${month}.${day} ${hours}:${minutes}`;
}

export function NotifItemDetailModal({ notificationId, onClose }: Props) {
  const [detail, setDetail] = useState<NotifItemDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (notificationId == null) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetail(null);
    void (async () => {
      try {
        const result = await getNotifItemDetail(notificationId);
        if (!cancelled) setDetail(result);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "발송 상세를 불러오지 못했습니다.";
        setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [notificationId]);

  useEffect(() => {
    if (notificationId == null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [notificationId, onClose]);

  if (notificationId == null) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[640px] border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#263247]" />
            <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 780 }}>
              발송 건 상세
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-[#4E5866] transition hover:bg-[#F4F6F8] hover:text-[#172033]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="px-5 py-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              상세 정보를 불러오는 중입니다.
            </div>
          ) : error ? (
            <div className="flex items-start gap-2.5 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : detail ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <DetailField label="입소자" value={detail.residentName} />
                <DetailField label="보호자" value={detail.guardianName} />
                <DetailField label="템플릿" value={detail.templateCode} />
                <DetailField label="대상일" value={detail.targetDate} />
                <DetailField label="업로드 파일" value={detail.uploadFileName} />
                <DetailField
                  label="상태"
                  value={
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11.5px] ${statusClass[detail.status]}`}
                      style={{ fontWeight: 720 }}
                    >
                      {detail.status === "SENT" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : detail.status === "FAILED" ? (
                        <AlertTriangle className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {statusLabel[detail.status]}
                    </span>
                  }
                />
                <DetailField label="발송 시각" value={formatDateTime(detail.sentAt)} />
                <DetailField label="생성 시각" value={formatDateTime(detail.createdAt)} />
              </div>

              {detail.failReason ? (
                <div className="border border-[#E8C8C6] bg-[#FCEEEE] px-3 py-2.5 text-[12.5px] text-[#B23A3A]">
                  <p style={{ fontWeight: 720 }}>실패 사유</p>
                  <p className="mt-1 leading-relaxed">{detail.failReason}</p>
                </div>
              ) : null}

              {detail.sentTextSnapshot ? (
                <div className="border border-[#E3E7EE] bg-[#FAFBFC] px-3 py-3">
                  <p className="text-[12px] text-[#687383]" style={{ fontWeight: 720 }}>
                    발송 본문
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#172033]">
                    {detail.sentTextSnapshot}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <footer className="flex justify-end border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            닫기
          </button>
        </footer>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
        {label}
      </p>
      <p className="mt-0.5 text-[13px] text-[#172033]">{value}</p>
    </div>
  );
}
