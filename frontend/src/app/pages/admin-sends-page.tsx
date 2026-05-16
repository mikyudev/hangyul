import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { NotifBatchItemsModal } from "../components/admin-sends/notif-batch-items-modal";
import { NotifItemDetailModal } from "../components/admin-sends/notif-item-detail-modal";
import { PageToolbar } from "../components/admin-sends/send-history-controls";
import { ResidentSendFilters, ResidentSendSheet, SendFilters, SendSheet } from "../components/admin-sends/send-history-sections";
import {
  buildResidentSendRecords,
  compareText,
  mapUploadToSendRecord,
  parseSendDate,
  withinDateRange,
  type InnerTab,
  type ResidentSendRecord,
  type ResidentSortKey,
  type SendRecord,
  type SortDirection,
  type SortKey,
} from "../components/admin-sends/send-history-utils";
import { listNotifUploadItems, listNotifUploads } from "../lib/notif-history-api";
import { ApiError } from "../lib/api-client";
import { listResidents } from "../lib/management-api";

function SendsView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("batch");
  const [records, setRecords] = useState<SendRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUploadId, setSelectedUploadId] = useState<number | null>(null);
  const [selectedNotificationId, setSelectedNotificationId] = useState<number | null>(null);
  const [residentRecords, setResidentRecords] = useState<ResidentSendRecord[]>([]);
  const [residentLoading, setResidentLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [residentDateFrom, setResidentDateFrom] = useState("");
  const [residentDateTo, setResidentDateTo] = useState("");
  const [residentSortKey, setResidentSortKey] =
    useState<ResidentSortKey>("totalSent");
  const [residentSortDirection, setResidentSortDirection] =
    useState<SortDirection>("desc");
  const [expandedResidentId, setExpandedResidentId] = useState<string | null>(
    null,
  );

  const filteredRecords = useMemo(() => {
    const filtered = records.filter((record) => {
      if (!withinDateRange(parseSendDate(record.date), dateFrom, dateTo)) return false;
      return true;
    });

    const direction = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let result = 0;
      if (sortKey === "date")
        result = parseSendDate(a.date) - parseSendDate(b.date);
      if (sortKey === "template") result = compareText(a.template, b.template);
      if (sortKey === "channel") result = compareText(a.channel, b.channel);
      if (sortKey === "total") result = a.total - b.total;
      return result * direction;
    });
  }, [records, dateFrom, dateTo, sortKey, sortDirection]);

  const filteredResidentRecords = useMemo(() => {
    const filtered = residentRecords.filter((record) => {
      if (residentDateFrom || residentDateTo) {
        return record.history.some((entry) =>
          withinDateRange(parseSendDate(entry.date), residentDateFrom, residentDateTo),
        );
      }
      return true;
    });

    const direction = residentSortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let result = 0;
      if (residentSortKey === "name")
        result = compareText(a.residentName, b.residentName);
      if (residentSortKey === "room") result = compareText(a.room, b.room);
      if (residentSortKey === "totalSent") result = a.totalSent - b.totalSent;
      if (residentSortKey === "lastSent")
        result = parseSendDate(a.lastSent) - parseSendDate(b.lastSent);
      return result * direction;
    });
  }, [
    residentRecords,
    residentDateFrom,
    residentDateTo,
    residentSortKey,
    residentSortDirection,
  ]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "date" ? "desc" : "asc");
  }

  function handleResidentSort(key: ResidentSortKey) {
    if (residentSortKey === key) {
      setResidentSortDirection((current) =>
        current === "asc" ? "desc" : "asc",
      );
      return;
    }
    setResidentSortKey(key);
    setResidentSortDirection(
      key === "totalSent" || key === "lastSent" ? "desc" : "asc",
    );
  }

  // API 1: 발송 내역 (엑셀 묶음 단위) 리스트 — 마운트 시 + 날짜 필터 변경 시 재호출
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const result = await listNotifUploads(
          dateFrom || undefined,
          dateTo || undefined,
        );
        if (!cancelled) setRecords(result.uploads.map(mapUploadToSendRecord));
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "발송 내역을 불러오지 못했습니다.";
        setLoadError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dateFrom, dateTo]);

  useEffect(() => {
    if (activeTab !== "by-resident") return;
    let cancelled = false;
    setResidentLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const [uploadResult, residentResult] = await Promise.all([
          listNotifUploads(residentDateFrom || undefined, residentDateTo || undefined),
          listResidents(),
        ]);
        const itemResults = await Promise.all(
          uploadResult.uploads.map((upload) => listNotifUploadItems(upload.uploadId)),
        );
        const items = itemResults.flatMap((result) => result.items);
        if (!cancelled) {
          setResidentRecords(buildResidentSendRecords(items, residentResult.residents));
        }
      } catch (err) {
        if (cancelled) return;
        setResidentRecords([]);
        const msg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "어르신별 발송 내역을 불러오지 못했습니다.";
        setLoadError(msg);
      } finally {
        if (!cancelled) setResidentLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, residentDateFrom, residentDateTo]);

  function handleExport() {
  }

  // API 2 호출 트리거: 발송 단위 row의 Eye 클릭 시 batch items 모달 오픈
  function handleView(id: string) {
    const numericId = Number(id);
    if (Number.isFinite(numericId)) {
      setSelectedUploadId(numericId);
    }
  }

  // batch items 모달 안에서 row 클릭 → 상세 모달 오픈 (API 3)
  function handleSelectItem(notificationId: number) {
    setSelectedNotificationId(notificationId);
  }

  function handleToggleResident(residentId: string) {
    setExpandedResidentId((current) =>
      current === residentId ? null : residentId,
    );
  }

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)] divide-y divide-[#E3E7EE]">
      <PageToolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onExport={handleExport}
      />

      {loadError ? (
        <div className="flex items-start gap-2.5 border-b border-[#F5C6CB] bg-[#FEF2F2] px-5 py-2.5 text-[13px] text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1 leading-relaxed">{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            aria-label="닫기"
            className="text-[#B91C1C] hover:opacity-70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {activeTab === "batch" ? (
        <>
          <SendFilters
            dateFrom={dateFrom}
            dateTo={dateTo}
            visibleCount={filteredRecords.length}
            totalCount={records.length}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
          />
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              발송 내역을 불러오는 중입니다.
            </div>
          ) : (
            <SendSheet
              records={filteredRecords}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={handleSort}
              onView={handleView}
            />
          )}
        </>
      ) : (
        <>
          <ResidentSendFilters
            dateFrom={residentDateFrom}
            dateTo={residentDateTo}
            visibleCount={filteredResidentRecords.length}
            totalCount={residentRecords.length}
            onDateFromChange={setResidentDateFrom}
            onDateToChange={setResidentDateTo}
          />
          {residentLoading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-10 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              어르신별 발송 내역을 불러오는 중입니다.
            </div>
          ) : (
            <ResidentSendSheet
              records={filteredResidentRecords}
              expandedId={expandedResidentId}
              sortKey={residentSortKey}
              sortDirection={residentSortDirection}
              onSort={handleResidentSort}
              onToggle={handleToggleResident}
            />
          )}
        </>
      )}

      <NotifBatchItemsModal
        uploadId={selectedUploadId}
        onClose={() => setSelectedUploadId(null)}
        onSelectItem={handleSelectItem}
      />
      <NotifItemDetailModal
        notificationId={selectedNotificationId}
        onClose={() => setSelectedNotificationId(null)}
      />
    </section>
  );
}

export function AdminSendsPage() {
  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
            <SendsView />
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
