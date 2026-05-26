import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { CareRecordUploadResult } from "../../lib/records-api";
import type { CareRecordLoadingStep, RefineCounts } from "./use-workflow-care-record-sse";
import {
  clearWorkflowResultCache,
  getWorkflowResultCacheDraftScope,
  readWorkflowResultCache,
  writeWorkflowResultCache,
  type ProgramUploadSnapshot,
  type SortDirection,
  type SortField,
  type WorkflowPhotoUploadSnapshot,
  type WorkflowResultCache,
  type WorkflowStage,
} from "./workflow-cache";

type DuplicateWarningState = {
  pendingFileName: string;
  targetPeriod: string;
  pendingUploadId: number | null;
} | null;

type FetchDraftsAndSetRows = (restore?: {
  activityFilter?: string;
  selectedId?: string;
  page?: number;
  uploadId?: number | null;
  targetDate?: string | null;
}) => Promise<void>;

type UseWorkflowResultCacheArgs = {
  workflowCacheReady: MutableRefObject<boolean>;
  workflowRestoringFromCache: MutableRefObject<boolean>;
  stage: WorkflowStage;
  careRecordFileName?: string;
  careRecordPrecheckResult: CareRecordUploadResult | null;
  careRecordDuplicateConfirmed: boolean;
  careRecordUploadId: number | null;
  fileName?: string;
  progress: number;
  programFileName?: string;
  programUploadResult: ProgramUploadSnapshot | null;
  uploadedProgramDates: string[];
  lastPhotoUpload: WorkflowPhotoUploadSnapshot | null;
  photoUploadHistory: WorkflowPhotoUploadSnapshot[];
  activityFilter: string;
  selectedId?: string;
  page: number;
  sortField: SortField;
  sortDirection: SortDirection;
  fetchDraftsAndSetRows: FetchDraftsAndSetRows;
  restorePhotoUploads: (lastUpload: WorkflowPhotoUploadSnapshot | null, history: WorkflowPhotoUploadSnapshot[]) => void;
  restoreProgramUpload: (
    fileName: string | undefined,
    uploadResult: ProgramUploadSnapshot | null,
    dates: string[],
  ) => void;
  loadingStep: CareRecordLoadingStep;
  refineCounts: RefineCounts;
  subscribeToSse: (uploadId: number, resume?: { step: CareRecordLoadingStep; refineCounts: RefineCounts }) => void;
  setActiveCareRecordUploadId: Dispatch<SetStateAction<number | null>>;
  setActivityFilter: Dispatch<SetStateAction<string>>;
  setCareRecordDuplicateConfirmed: Dispatch<SetStateAction<boolean>>;
  setCareRecordFileName: Dispatch<SetStateAction<string | undefined>>;
  setCareRecordPrecheckResult: Dispatch<SetStateAction<CareRecordUploadResult | null>>;
  setDuplicateWarning: Dispatch<SetStateAction<DuplicateWarningState>>;
  setFileName: Dispatch<SetStateAction<string | undefined>>;
  setPage: Dispatch<SetStateAction<number>>;
  setProgress: Dispatch<SetStateAction<number>>;
  setSelectedId: Dispatch<SetStateAction<string | undefined>>;
  setSortDirection: Dispatch<SetStateAction<SortDirection>>;
  setSortField: Dispatch<SetStateAction<SortField>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
};

export function useWorkflowResultCache({
  workflowCacheReady,
  workflowRestoringFromCache,
  stage,
  careRecordFileName,
  careRecordPrecheckResult,
  careRecordDuplicateConfirmed,
  careRecordUploadId,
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
}: UseWorkflowResultCacheArgs) {
  const persistWorkflowCache = (overrides: Partial<Omit<WorkflowResultCache, "version" | "savedAt">> = {}) => {
    const nextStage = overrides.stage ?? (stage === "completed" ? "idle" : stage);
    writeWorkflowResultCache({
      stage: nextStage,
      careRecordFileName,
      careRecordPrecheckResult,
      careRecordDuplicateConfirmed,
      careRecordUploadId,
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
      ...overrides,
    });
  };

  useEffect(() => {
    if (workflowCacheReady.current) return;
    workflowCacheReady.current = true;

    const cache = readWorkflowResultCache();
    if (!cache) return;
    const { uploadId: restoredUploadId, targetDate: restoredTargetDate } = getWorkflowResultCacheDraftScope(cache);
    if (cache.stage === "results" && restoredUploadId == null && !restoredTargetDate) {
      clearWorkflowResultCache();
      setStage("idle");
      return;
    }

    setFileName(cache.fileName);
    setCareRecordFileName(cache.careRecordFileName ?? cache.fileName);
    setCareRecordPrecheckResult(cache.careRecordPrecheckResult ?? null);
    setCareRecordDuplicateConfirmed(cache.careRecordDuplicateConfirmed ?? false);
    setActiveCareRecordUploadId(restoredUploadId);
    restoreProgramUpload(cache.programFileName, cache.programUploadResult, cache.uploadedProgramDates);
    restorePhotoUploads(cache.lastPhotoUpload ?? null, cache.photoUploadHistory ?? []);
    setActivityFilter(cache.activityFilter);
    setSelectedId(cache.selectedId);
    setPage(cache.page);
    setSortField(cache.sortField);
    setSortDirection(cache.sortDirection);
    setProgress(cache.progress ?? (cache.stage === "results" ? 100 : 0));

    if (cache.stage === "results") {
      workflowRestoringFromCache.current = true;
      void fetchDraftsAndSetRows({
        activityFilter: cache.activityFilter,
        selectedId: cache.selectedId,
        page: cache.page,
        uploadId: restoredUploadId,
        targetDate: restoredTargetDate,
      });
      return;
    }

    if (cache.stage === "loading" && restoredUploadId != null) {
      setStage("loading");
      subscribeToSse(restoredUploadId, {
        step: cache.loadingStep ?? "uploading",
        refineCounts: cache.refineCounts ?? { processed: 0, expected: 0 },
      });
      return;
    }

    setStage("idle");
    if (cache.careRecordPrecheckResult?.requiresDecision && !cache.careRecordDuplicateConfirmed) {
      setDuplicateWarning({
        pendingFileName: cache.careRecordFileName,
        targetPeriod: cache.careRecordPrecheckResult.targetPeriod ?? "",
        pendingUploadId: cache.careRecordPrecheckResult.pendingUploadId,
      });
    }
  }, []);

  useEffect(() => {
    if (!workflowCacheReady.current) return;
    if (workflowRestoringFromCache.current) return;

    if (stage === "completed") {
      clearWorkflowResultCache();
      return;
    }

    const hasWorkflowState =
      stage !== "idle" ||
      Boolean(careRecordPrecheckResult) ||
      Boolean(careRecordFileName) ||
      Boolean(programUploadResult) ||
      Boolean(programFileName);

    if (!hasWorkflowState) {
      clearWorkflowResultCache();
      return;
    }

    persistWorkflowCache();
  }, [
    activityFilter,
    careRecordDuplicateConfirmed,
    careRecordFileName,
    careRecordPrecheckResult,
    careRecordUploadId,
    fileName,
    lastPhotoUpload,
    loadingStep,
    page,
    photoUploadHistory,
    progress,
    programFileName,
    programUploadResult,
    refineCounts,
    selectedId,
    sortDirection,
    sortField,
    stage,
    uploadedProgramDates,
  ]);

  return {
    persistWorkflowCache,
  };
}
