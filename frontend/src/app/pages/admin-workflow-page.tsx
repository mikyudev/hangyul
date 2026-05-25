import {
  useRef,
  useState,
  type DragEvent,
} from "react";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  type SortDirection,
  type SortField,
  type WorkflowStage,
} from "../components/admin-workflow/workflow-cache";
import { LoadingStage } from "../components/admin-workflow/loading-stage";
import { UploadHero } from "../components/admin-workflow/upload-hero";
import { WorkflowResultsStage } from "../components/admin-workflow/workflow-results-stage";
import {
  DuplicateUploadWarningModal,
  ProgramDuplicateWarningModal,
  SendConfirmModal,
} from "../components/admin-workflow/workflow-overlays";
import {
  WorkflowCompletedPanel,
  WorkflowPageHeader,
  WorkflowSetupRequiredModal,
  WorkflowUploadErrorBanner,
} from "../components/admin-workflow/workflow-page-shell";
import {
  useWorkflowCareRecordSse,
  type CareRecordLoadingStep,
  type RefineCounts,
} from "../components/admin-workflow/use-workflow-care-record-sse";
import { useWorkflowDraftReview } from "../components/admin-workflow/use-workflow-draft-review";
import { useWorkflowPhotoUploads } from "../components/admin-workflow/use-workflow-photo-uploads";
import { useWorkflowProgramFilter } from "../components/admin-workflow/use-workflow-program-filter";
import { useWorkflowProgramUpload } from "../components/admin-workflow/use-workflow-program-upload";
import { useWorkflowReviewTable } from "../components/admin-workflow/use-workflow-review-table";
import { useWorkflowResultCache } from "../components/admin-workflow/use-workflow-result-cache";
import { useWorkflowSendFlow } from "../components/admin-workflow/use-workflow-send-flow";
import {
  createWorkflowCareRecordUploadHandlers,
  type DuplicateWarningState,
} from "../components/admin-workflow/workflow-care-record-upload";
import { getWorkflowRowSummary, getWorkflowUploadReadiness } from "../components/admin-workflow/workflow-summary";
import { type UploadRow } from "../components/admin-workflow/workflow-row-utils";
import { type CareRecordUploadResult } from "../lib/records-api";

// ─── Page component ───────────────────────────────────────────────────────────

export function AdminWorkflowPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const workflowCacheReady = useRef(false);
  const workflowRestoringFromCache = useRef(false);
  const [stage, setStage] = useState<WorkflowStage>("idle");
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProgramDragging, setIsProgramDragging] = useState(false);
  const [careRecordPrechecking, setCareRecordPrechecking] = useState(false);
  const [careRecordPrecheckResult, setCareRecordPrecheckResult] = useState<CareRecordUploadResult | null>(null);
  const [careRecordDuplicateConfirmed, setCareRecordDuplicateConfirmed] = useState(false);
  const [careRecordFileName, setCareRecordFileName] = useState<string>();
  const [activeCareRecordUploadId, setActiveCareRecordUploadId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [loadingStep, setLoadingStep] = useState<CareRecordLoadingStep>("uploading");
  const [refineCounts, setRefineCounts] = useState<RefineCounts>({ processed: 0, expected: 0 });
  const [fileName, setFileName] = useState<string>();
  const [sortField, setSortField] = useState<SortField>("status");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [activityFilter, setActivityFilter] = useState("전체");
  const [selectedUploadDate, setSelectedUploadDate] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(1);
  const {
    lastPhotoUpload,
    photoUploadHistory,
    photoHistoryOpen,
    expandedPhotoUploadIds,
    photoDeletingIds,
    photoUploading,
    photoError,
    setPhotoError,
    clearPhotoUploads,
    restorePhotoUploads,
    togglePhotoHistory,
    togglePhotoUpload,
    deletePhotoFile,
    deletePhotoUpload,
    handleBulkPhotoChange,
  } = useWorkflowPhotoUploads();
  const [programParticipantIds, setProgramParticipantIds] = useState<Set<number> | null>(null);
  const [programParticipantsLoading, setProgramParticipantsLoading] = useState(false);
  const {
    programs,
    uploadedProgramDates,
    programUploading,
    programUploadError,
    setProgramUploadError,
    programFileName,
    programUploadResult,
    programUploadInputRef,
    programDuplicateWarning,
    restoreProgramUpload,
    resetProgramUpload,
    uploadProgramFile,
    handleProgramFileChange,
    handleProgramDuplicateConfirm,
    cancelProgramDuplicateWarning,
  } = useWorkflowProgramUpload({
    stage,
    selectedUploadDate,
    setActivityFilter,
    setProgramParticipantIds,
    setProgramParticipantsLoading,
  });
  const {
    activityOptions,
    selectedProgramId,
    filteredRows,
  } = useWorkflowProgramFilter({
    programs,
    rows,
    stage,
    activityFilter,
    programParticipantIds,
    sortField,
    sortDirection,
    setPhotoError,
    setProgramParticipantIds,
    setProgramParticipantsLoading,
  });
  const {
    pageCount,
    currentPage,
    pagedRows,
    filteredSendableCount,
    filteredSelectedCount,
    toggleRowChecked,
    clearSelection,
    toggleAllChecked,
    updateSort,
  } = useWorkflowReviewTable({
    filteredRows,
    page,
    sortField,
    sortDirection,
    setPage,
    setRows,
    setSortField,
    setSortDirection,
  });
  // pendingUploadId: 중복 업로드 결정 대기 중인 ID
  const [duplicateWarning, setDuplicateWarning] = useState<{
    pendingFileName: string;
    targetPeriod: string;
    pendingUploadId: number | null;
  } | null>(null);
  // 업로드/API 오류 메시지
  const [uploadError, setUploadError] = useState<string | null>(null);
  // 입소자/보호자 미등록 경고 모달
  const [setupRequiredOpen, setSetupRequiredOpen] = useState(false);

  const {
    fetchDraftsAndSetRows,
    goToNextNotable,
    goToPrevNotable,
    notablePosition,
    selectRow,
    totalNotable,
    updateRowSection,
  } = useWorkflowDraftReview({
    careRecordUploadId: activeCareRecordUploadId,
    careRecordTargetDate: careRecordPrecheckResult?.targetPeriod ?? (selectedUploadDate || null),
    rows,
    selectedId,
    setActivityFilter,
    setPage,
    setProgramParticipantIds,
    setProgramParticipantsLoading,
    setRows,
    setSelectedId,
    setStage,
    setUploadError,
    onRestoreComplete: () => {
      workflowRestoringFromCache.current = false;
    },
  });

  const { closeCareRecordSse, subscribeToSse } = useWorkflowCareRecordSse({
    fetchDraftsAndSetRows,
    setActiveCareRecordUploadId,
    setProgress,
    setStage,
    setUploadError,
    setLoadingStep,
    setRefineCounts,
  });

  const { persistWorkflowCache } = useWorkflowResultCache({
    workflowCacheReady,
    workflowRestoringFromCache,
    stage,
    careRecordFileName,
    careRecordPrecheckResult,
    careRecordDuplicateConfirmed,
    careRecordUploadId: activeCareRecordUploadId,
    fileName,
    progress,
    loadingStep,
    refineCounts,
    programFileName,
    programUploadResult,
    uploadedProgramDates,
    lastPhotoUpload,
    photoUploadHistory,
    activityFilter,
    selectedId,
    page,
    sortField,
    sortDirection,
    fetchDraftsAndSetRows,
    restorePhotoUploads,
    restoreProgramUpload,
    subscribeToSse,
    setActiveCareRecordUploadId,
    setActivityFilter,
    setCareRecordDuplicateConfirmed,
    setCareRecordFileName,
    setCareRecordPrecheckResult,
    setDuplicateWarning,
    setFileName,
    setPage,
    setProgress,
    setSelectedId,
    setSortDirection,
    setSortField,
    setStage,
  });

  const {
    handleDrop,
    handleDuplicateCancel,
    handleDuplicateConfirm,
    handleInputChange,
    handleStartPreparedUpload,
  } = createWorkflowCareRecordUploadHandlers({
    careRecordFileName,
    fileName,
    careRecordPrechecking,
    careRecordPrecheckResult,
    careRecordDuplicateConfirmed,
    duplicateWarning,
    programUploadResult,
    clearPhotoUploads,
    closeCareRecordSse,
    persistWorkflowCache,
    subscribeToSse,
    selectedUploadDate,
    setActiveCareRecordUploadId,
    setActivityFilter,
    setCareRecordDuplicateConfirmed,
    setCareRecordFileName,
    setCareRecordPrechecking,
    setCareRecordPrecheckResult,
    setDuplicateWarning,
    setFileName,
    setPage,
    setProgramParticipantIds,
    setProgramParticipantsLoading,
    setProgramUploadError,
    setProgress,
    setRows,
    setSelectedId,
    setSetupRequiredOpen,
    setStage,
    setUploadError,
  });

  const handleProgramDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsProgramDragging(false);
    if (programUploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadProgramFile(file);
    }
  };

  const handleReupload = () => {
    closeCareRecordSse();
    setStage("idle");
    setProgress(0);
    setLoadingStep("uploading");
    setRefineCounts({ processed: 0, expected: 0 });
    setFileName(undefined);
    setCareRecordFileName(undefined);
    setCareRecordPrecheckResult(null);
    setCareRecordDuplicateConfirmed(false);
    setCareRecordPrechecking(false);
    setActiveCareRecordUploadId(null);
    resetProgramUpload();
    setRows([]);
    setSelectedId(undefined);
    clearPhotoUploads();
    setPage(1);
    resetSendFlow();
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
  };

  const {
    selectedRow,
    notableCount,
    errorCount,
    selectedCount,
    sendableCount,
    selectedRecipientNames,
    sendPhotoSummaries,
  } = getWorkflowRowSummary({ rows, selectedId, photoUploadHistory });
  const {
    scheduleSettings,
    confirmMode,
    confirmScheduleError,
    sendingNotifs,
    sentSummary,
    updateScheduleSettings,
    resetSendFlow,
    setConfirmMode,
    handleOpenSendSelected,
    handleSend,
  } = useWorkflowSendFlow({
    rows,
    selectedCount,
    setRows,
    setStage,
    setUploadError,
  });
  // ─── Send flow (발송 단계) ───────────────────────────────────────────────────
  const bulkPhotoTargetCount = filteredSendableCount;
  const photoUploadEnabled = selectedProgramId !== null && !photoUploading && !programParticipantsLoading;
  const { careRecordUploadReady, uploadReady } = getWorkflowUploadReadiness({
    careRecordFileName,
    careRecordPrecheckResult,
    careRecordPrechecking,
    careRecordDuplicateConfirmed,
    programUploadResult,
    programUploading,
  });

  const subtitle =
    stage === "idle"
      ? ""
      : stage === "loading"
        ? "AI가 업로드된 문서를 분석하고 있습니다. 완료되면 입소자별 결과가 표시됩니다."
        : stage === "completed"
          ? sentSummary?.scheduled
            ? "예약 발송이 등록되었습니다."
            : "보호자에게 알림톡이 발송되었습니다."
          : "섹션별 요약과 특이사항을 검토한 뒤 보호자에게 발송하세요.";

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)]">
        <AdminSidebar />
        <main className="flex flex-1 min-w-0 flex-col">
          <div className="mx-auto flex w-full max-w-[1840px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-7 lg:py-7">
            <WorkflowPageHeader
              stage={stage}
              subtitle={subtitle}
              fileName={fileName}
              rowsLength={rows.length}
              notableCount={notableCount}
              errorCount={errorCount}
              onReupload={handleReupload}
            />

            <div className="mt-4 flex flex-1 flex-col gap-3">
            <WorkflowUploadErrorBanner message={uploadError} onDismiss={() => setUploadError(null)} />

            {stage === "idle" ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-[1080px] min-[1800px]:max-w-[1280px]">
                  <UploadHero
                    isDragging={isDragging}
                    isProgramDragging={isProgramDragging}
                    careRecordChecking={careRecordPrechecking}
                    careRecordVerified={careRecordUploadReady}
                    inputRef={inputRef}
                    programInputRef={programUploadInputRef}
                    selectedUploadDate={selectedUploadDate}
                    selectedCareRecordFileName={careRecordFileName}
                    programFileName={programFileName}
                    programUploading={programUploading}
                    programUploadError={programUploadError}
                    programUploadDone={Boolean(programUploadResult)}
                    canContinue={uploadReady}
                    onDrop={(event) => {
                      setIsDragging(false);
                      handleDrop(event);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!careRecordPrechecking) {
                        setIsDragging(true);
                      }
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onProgramDrop={handleProgramDrop}
                    onProgramDragOver={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (!programUploading) {
                        setIsProgramDragging(true);
                      }
                    }}
                    onProgramDragLeave={() => setIsProgramDragging(false)}
                    onUploadClick={() => {
                      if (!careRecordPrechecking) {
                        inputRef.current?.click();
                      }
                    }}
                    onInputChange={handleInputChange}
                    onProgramUploadClick={() => {
                      if (!programUploading) {
                        programUploadInputRef.current?.click();
                      }
                    }}
                    onProgramInputChange={handleProgramFileChange}
                    onSelectedUploadDateChange={setSelectedUploadDate}
                    onContinue={handleStartPreparedUpload}
                  />
                </div>
              </div>
            ) : null}

            {stage === "loading" ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-[760px]">
                  <LoadingStage
                    fileName={fileName}
                    progress={progress}
                    step={loadingStep}
                    processedCount={refineCounts.processed}
                    expectedCount={refineCounts.expected}
                  />
                </div>
              </div>
            ) : null}

            {stage === "results" ? (
              <WorkflowResultsStage
                activityFilter={activityFilter}
                activityOptions={activityOptions}
                bulkPhotoInputRef={bulkPhotoInputRef}
                bulkPhotoTargetCount={bulkPhotoTargetCount}
                clearSelection={clearSelection}
                confirmMode={confirmMode}
                currentPage={currentPage}
                deletePhotoFile={deletePhotoFile}
                deletePhotoUpload={deletePhotoUpload}
                expandedPhotoUploadIds={expandedPhotoUploadIds}
                filteredRows={filteredRows}
                filteredSelectedCount={filteredSelectedCount}
                filteredSendableCount={filteredSendableCount}
                goToNextNotable={goToNextNotable}
                goToPrevNotable={goToPrevNotable}
                handleBulkPhotoChange={handleBulkPhotoChange}
                handleOpenSendSelected={handleOpenSendSelected}
                notablePosition={notablePosition}
                pageCount={pageCount}
                pagedRows={pagedRows}
                photoDeletingIds={photoDeletingIds}
                photoError={photoError}
                photoHistoryOpen={photoHistoryOpen}
                photoUploadEnabled={photoUploadEnabled}
                photoUploadHistory={photoUploadHistory}
                photoUploading={photoUploading}
                programParticipantsLoading={programParticipantsLoading}
                programs={programs}
                selectedCount={selectedCount}
                selectedId={selectedId}
                selectedProgramId={selectedProgramId}
                selectedRow={selectedRow}
                sendableCount={sendableCount}
                setActivityFilter={setActivityFilter}
                setPage={setPage}
                setPhotoError={setPhotoError}
                sortDirection={sortDirection}
                sortField={sortField}
                toggleAllChecked={toggleAllChecked}
                togglePhotoHistory={togglePhotoHistory}
                togglePhotoUpload={togglePhotoUpload}
                toggleRowChecked={toggleRowChecked}
                totalNotable={totalNotable}
                updateRowSection={updateRowSection}
                updateSort={updateSort}
                selectRow={selectRow}
              />
            ) : null}

            {stage === "completed" && sentSummary ? (
              <WorkflowCompletedPanel
                sentSummary={sentSummary}
                scheduleSettings={scheduleSettings}
                onReupload={handleReupload}
              />
            ) : null}
            </div>
          </div>

          <SendConfirmModal
            open={confirmMode !== null}
            mode={confirmMode ?? "immediate"}
            targetCount={selectedCount}
            selectedNames={selectedRecipientNames}
            photoSummaries={sendPhotoSummaries}
            scheduleSettings={scheduleSettings}
            scheduleError={confirmScheduleError}
            confirming={sendingNotifs}
            onScheduleChange={updateScheduleSettings}
            onCancel={() => {
              if (!sendingNotifs) setConfirmMode(null);
            }}
            onConfirm={() => {
              if (confirmMode) void handleSend(confirmMode);
            }}
          />

          <DuplicateUploadWarningModal
            open={duplicateWarning !== null}
            targetPeriod={duplicateWarning?.targetPeriod ?? ""}
            pendingFileName={duplicateWarning?.pendingFileName}
            confirmLabel="덮어쓰기 확인"
            onCancel={handleDuplicateCancel}
            onConfirm={() => { void handleDuplicateConfirm(); }}
          />

          {/* 프로그램 중복 등록 경고 모달 */}
          <ProgramDuplicateWarningModal
            open={programDuplicateWarning !== null}
            targetPeriod={programDuplicateWarning?.targetPeriod ?? ""}
            pendingFileName={programDuplicateWarning?.pendingFileName}
            overlappingDates={programDuplicateWarning?.overlappingDates ?? []}
            onCancel={cancelProgramDuplicateWarning}
            onConfirm={() => { void handleProgramDuplicateConfirm(); }}
          />

          {/* 입소자/보호자 미등록 경고 모달 */}
          <WorkflowSetupRequiredModal
            open={setupRequiredOpen}
            onClose={() => setSetupRequiredOpen(false)}
            onGoDashboard={() => { window.location.href = "/admin/dashboard"; }}
          />
        </main>
      </div>
    </div>
  );
}
