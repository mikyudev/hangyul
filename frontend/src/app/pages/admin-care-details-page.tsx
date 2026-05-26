import { Loader2 } from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  CareDetailsSummaryHeader,
  ResidentListPanel,
} from "../components/admin-care-details/care-details-panels";
import { CareDetailRecordsPanel } from "../components/admin-care-details/care-detail-records-panel";
import { useAdminCareDetails } from "../components/admin-care-details/use-admin-care-details";

export function AdminCareDetailsPage() {
  const {
    residentsWithHistory,
    filteredResidents,
    paginatedResidents,
    selectedResident,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    detailStates,
    expandedSendIdByDetailId,
    setExpandedSendIdByDetailId,
    expandedSendBodyById,
    setExpandedSendBodyById,
    sendDetailStates,
    sendHistoryByDetailId,
    sendHistoryByRecordKey,
    isLoading,
    loadError,
    isLoadingSendHistory,
    sendHistoryError,
    currentPage,
    setCurrentPage,
    pageCount,
    pageNumbers,
    firstVisibleIndex,
    lastVisibleIndex,
    totalDetails,
    readyCount,
    setSelectedResidentId,
    activeDetailId,
    setActiveDetailId,
    loadMorePhotos,
    resolvePhotoUrl,
    loadSendDetail,
  } = useAdminCareDetails();

  if (isLoading) {
    return (
      <div className="bg-slate-50 text-[#172033]">
        <div className="flex min-h-[var(--app-vh)] items-start">
          <AdminSidebar />
          <main className="admin-dashboard-enter min-w-0 flex-1">
            <div className="flex items-center justify-center gap-2 px-4 py-20 text-[13px] text-[#687383]">
              <Loader2 className="h-4 w-4 animate-spin" />
              상세 기록을 불러오는 중입니다.
            </div>
          </main>
        </div>
        <AdminFooter />
      </div>
    );
  }

  return (
    <div className="bg-slate-50 text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:py-9">
            <CareDetailsSummaryHeader
              residentCount={residentsWithHistory.length}
              totalDetails={totalDetails}
              readyCount={readyCount}
            />
            <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
              <ResidentListPanel
                residents={paginatedResidents}
                filteredCount={filteredResidents.length}
                selectedResidentId={selectedResident?.residentId}
                query={query}
                statusFilter={statusFilter}
                firstVisibleIndex={firstVisibleIndex}
                lastVisibleIndex={lastVisibleIndex}
                loadError={loadError}
                currentPage={currentPage}
                pageCount={pageCount}
                pageNumbers={pageNumbers}
                onQueryChange={setQuery}
                onStatusFilterChange={setStatusFilter}
                onResidentSelect={(residentId) => {
                  setSelectedResidentId(residentId);
                  setActiveDetailId("");
                }}
                onPageChange={setCurrentPage}
              />
              <CareDetailRecordsPanel
                selectedResident={selectedResident}
                detailStates={detailStates}
                activeDetailId={activeDetailId}
                setActiveDetailId={setActiveDetailId}
                sendHistoryByDetailId={sendHistoryByDetailId}
                sendHistoryByRecordKey={sendHistoryByRecordKey}
                expandedSendIdByDetailId={expandedSendIdByDetailId}
                setExpandedSendIdByDetailId={setExpandedSendIdByDetailId}
                expandedSendBodyById={expandedSendBodyById}
                setExpandedSendBodyById={setExpandedSendBodyById}
                sendDetailStates={sendDetailStates}
                isLoadingSendHistory={isLoadingSendHistory}
                sendHistoryError={sendHistoryError}
                loadSendDetail={loadSendDetail}
                loadMorePhotos={loadMorePhotos}
                resolvePhotoUrl={resolvePhotoUrl}
              />
            </div>
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
