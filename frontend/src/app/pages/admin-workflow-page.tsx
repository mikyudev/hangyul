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
import { KakaoPreviewPanel, ResultPanel, SectionEditorPanel } from "../components/admin-workflow/review-panels";
import { UploadHero } from "../components/admin-workflow/upload-hero";
import {
  ActionBar,
  DuplicateUploadWarningModal,
  ProgramDuplicateWarningModal,
  ProgramUploadModal,
  SendConfirmModal,
} from "../components/admin-workflow/workflow-overlays";
import {
  WorkflowCompletedPanel,
  WorkflowPageHeader,
  WorkflowSetupRequiredModal,
  WorkflowUploadErrorBanner,
} from "../components/admin-workflow/workflow-page-shell";
import { useWorkflowCareRecordSse } from "../components/admin-workflow/use-workflow-care-record-sse";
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
  const [fileName, setFileName] = useState<string>();
  const [sortField, setSortField] = useState<SortField>("status");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [activityFilter, setActivityFilter] = useState("전체");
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
    clearLastPhotoUpload,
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
    refreshPrograms,
    restoreProgramUpload,
    resetProgramUpload,
    uploadProgramFile,
    handleProgramFileChange,
    handleProgramDuplicateConfirm,
    cancelProgramDuplicateWarning,
  } = useWorkflowProgramUpload({
    stage,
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
    careRecordPrechecking,
    careRecordPrecheckResult,
    careRecordDuplicateConfirmed,
    duplicateWarning,
    programUploadResult,
    clearLastPhotoUpload,
    closeCareRecordSse,
    persistWorkflowCache,
    subscribeToSse,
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

  const handleReupload = () => {
    closeCareRecordSse();
    setStage("idle");
    setProgress(0);
    setFileName(undefined);
    setCareRecordFileName(undefined);
    setCareRecordPrecheckResult(null);
    setCareRecordDuplicateConfirmed(false);
    setCareRecordPrechecking(false);
    setActiveCareRecordUploadId(null);
    resetProgramUpload();
    setRows([]);
    setSelectedId(undefined);
    clearLastPhotoUpload();
    setPage(1);
    resetSendFlow();
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
  };

  const {
    selectedRow,
    normalCount,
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
                    selectedCareRecordFileName={careRecordFileName}
                    programFileName={programFileName}
                    programUploading={programUploading}
                    programUploadError={programUploadError}
                    programUploadDone={Boolean(programUploadResult)}
                    canContinue={uploadReady}
                    onDrop={handleDrop}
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
                    onContinue={handleStartPreparedUpload}
                  />
                </div>
              </div>
            ) : null}

            {stage === "loading" ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="w-full max-w-[760px]">
                  <LoadingStage fileName={fileName} progress={progress} />
                </div>
              </div>
            ) : null}

            {stage === "results" ? (
              <div className="flex flex-col gap-2 pb-28">
                <div className="grid min-w-[860px] grid-cols-[minmax(280px,0.95fr)_minmax(320px,1.2fr)_minmax(260px,0.85fr)] items-start gap-3 bg-white">
                  <ResultPanel
                    filteredCount={filteredRows.length}
                    pagedRows={pagedRows}
                    selectedId={selectedId}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    page={currentPage}
                    pageCount={pageCount}
                    bulkPhotoTargetCount={bulkPhotoTargetCount}
                    bulkPhotoInputRef={bulkPhotoInputRef}
                    photoUploadHistory={photoUploadHistory}
                    photoHistoryOpen={photoHistoryOpen}
                    expandedPhotoUploadIds={expandedPhotoUploadIds}
                    photoDeletingIds={photoDeletingIds}
                    photoUploading={photoUploading}
                    activityFilter={activityFilter}
                    activityOptions={activityOptions}
                    selectedCount={filteredSelectedCount}
                    sendableCount={filteredSendableCount}
                    programParticipantsLoading={programParticipantsLoading}
                    onActivityChange={(value) => {
                      setActivityFilter(value);
                      setPage(1);
                      setPhotoError(null);
                    }}
                    onSelectRow={selectRow}
                    onToggleRowChecked={toggleRowChecked}
                    onToggleAllChecked={toggleAllChecked}
                    onSort={updateSort}
                    onPageChange={setPage}
                    onBulkPhotoClick={() => {
                      if (selectedProgramId === null) {
                        setPhotoError("먼저 상단 필터에서 프로그램을 선택해 주세요.");
                        return;
                      }
                      if (programParticipantsLoading) {
                        setPhotoError("프로그램 참가자 정보를 확인하는 중입니다. 잠시 후 다시 시도해 주세요.");
                        return;
                      }
                      setPhotoError(null);
                      bulkPhotoInputRef.current?.click();
                    }}
                    onBulkPhotoChange={(event) =>
                      handleBulkPhotoChange(event, {
                        selectedProgramId,
                        programParticipantsLoading,
                        targetCount: bulkPhotoTargetCount,
                        programs,
                        activityOptions,
                      })
                    }
                    onTogglePhotoHistory={togglePhotoHistory}
                    onTogglePhotoUpload={togglePhotoUpload}
                    onDeletePhotoUpload={(uploadId) => {
                      void deletePhotoUpload(uploadId);
                    }}
                    onDeletePhotoFile={(uploadId, fileId) => {
                      void deletePhotoFile(uploadId, fileId);
                    }}
                    photoUploadEnabled={photoUploadEnabled}
                    photoError={photoError}
                    onDismissPhotoError={() => setPhotoError(null)}
                  />

                  <SectionEditorPanel
                    selectedResident={selectedRow}
                    notablePosition={notablePosition}
                    totalNotable={totalNotable}
                    onPrevNotable={goToPrevNotable}
                    onNextNotable={goToNextNotable}
                    onResidentSectionChange={updateRowSection}
                  />

                  <KakaoPreviewPanel resident={selectedRow} />
                </div>

                <ActionBar
                  activeMode={confirmMode}
                  selectedCount={selectedCount}
                  sendableCount={sendableCount}
                  onImmediateSend={() => handleOpenSendSelected("immediate")}
                  onScheduledSend={() => handleOpenSendSelected("scheduled")}
                  onClearSelection={clearSelection}
                />
              </div>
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
