import { useEffect, useState } from "react";
import { AlertTriangle, ChevronRight, Inbox, Loader2, X } from "lucide-react";
import {
  listNotifUploadItems,
  type NotifStatus,
  type NotifUploadItem,
} from "../../lib/notif-history-api";
import { ApiError } from "../../lib/api-client";

type Props = {
  uploadId: number | null;
  onClose: () => void;
  onSelectItem: (notificationId: number) => void;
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
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${month}.${day} ${hours}:${minutes}`;
}

export function NotifBatchItemsModal({ uploadId, onClose, onSelectItem }: Props) {
  const [items, setItems] = useState<NotifUploadItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (uploadId == null) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setItems([]);
    void (async () => {
      try {
        const result = await listNotifUploadItems(uploadId);
        if (!cancelled) setItems(result.items);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "발송 건 리스트를 불러오지 못했습니다.";
        setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uploadId]);

  useEffect(() => {
    if (uploadId == null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [uploadId, onClose]);

  if (uploadId == null) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[860px] flex-col border border-[#D8DEE8] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]"
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-[#263247]" />
            <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 780 }}>
              발송 건별 리스트
            </h2>
            <span className="text-[12px] text-[#687383]">총 {items.length}건</span>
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

        <div className="min-h-0 flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              불러오는 중입니다.
            </div>
          ) : error ? (
            <div className="m-5 flex items-start gap-2.5 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : items.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13px] text-[#687383]">
              발송 건이 없습니다.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="sticky top-0 z-10 bg-[#EEF1F5] text-[12px] text-[#4F5968]">
                <tr className="border-b border-[#C9D1DC]">
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    상태
                  </th>
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    입소자
                  </th>
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    보호자
                  </th>
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    템플릿
                  </th>
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    대상일
                  </th>
                  <th className="border-r border-[#D8DEE8] px-3 py-2.5" style={{ fontWeight: 760 }}>
                    발송 시각
                  </th>
                  <th className="px-3 py-2.5 text-right" style={{ fontWeight: 760 }}>
                    상세
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.notificationId}
                    className="cursor-pointer border-b border-[#E3E7EE] last:border-b-0 hover:bg-[#F7FAFE]"
                    onClick={() => onSelectItem(item.notificationId)}
                  >
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-[11.5px] ${statusClass[item.status]}`}
                        style={{ fontWeight: 720 }}
                      >
                        {statusLabel[item.status]}
                      </span>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5 text-[#172033]" style={{ fontWeight: 720 }}>
                      {item.residentName}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5 text-[#303A49]">
                      {item.guardianName}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5 text-[#303A49]">
                      {item.templateCode}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5 tabular-nums text-[#303A49]">
                      {item.targetDate}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5 tabular-nums text-[#303A49]">
                      {formatDateTime(item.sentAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[#263247]">
                      <ChevronRight className="ml-auto h-4 w-4" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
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
