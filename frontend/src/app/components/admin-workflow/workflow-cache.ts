import type { CareRecordUploadResult } from "../../lib/records-api";

export type SortField = "name" | "status" | "updatedAt";
export type SortDirection = "asc" | "desc";
export type WorkflowStage = "idle" | "loading" | "results" | "completed";
export type CachedLoadingStep = "uploading" | "received" | "refine-requested" | "refining" | "completed";

const WORKFLOW_RESULT_CACHE_VERSION = 4;

export type ProgramUploadSnapshot = {
  createdCount: number;
  matched: number;
  unmatched: number;
};

export type WorkflowPhotoUploadSnapshot = {
  id: string;
  programId: number;
  programName: string;
  photoCount: number;
  targetCount: number;
  uploadedAt: string;
  files: WorkflowPhotoFileSnapshot[];
};

type WorkflowPhotoFileSnapshot = {
  id: string;
  fileName: string;
  photoId?: number;
  photoUrl?: string;
  uploadedAt?: string;
};

export type WorkflowResultCache = {
  version: typeof WORKFLOW_RESULT_CACHE_VERSION;
  stage: Exclude<WorkflowStage, "completed">;
  savedAt: number;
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
  loadingStep?: CachedLoadingStep;
  refineCounts?: { processed: number; expected: number };
};

const WORKFLOW_RESULT_CACHE_KEY = "hangyeol:admin-workflow-result";
const WORKFLOW_RESULT_CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const VALID_CACHE_STAGES: WorkflowResultCache["stage"][] = ["idle", "loading", "results"];

export function getWorkflowResultCacheDraftScope(
  cache: Pick<WorkflowResultCache, "careRecordUploadId" | "careRecordPrecheckResult">,
) {
  return {
    uploadId: cache.careRecordUploadId ?? cache.careRecordPrecheckResult?.uploadId ?? null,
    targetDate: cache.careRecordPrecheckResult?.targetPeriod ?? null,
  };
}

function isPhotoUploadSnapshot(value: unknown): value is WorkflowPhotoUploadSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Partial<WorkflowPhotoUploadSnapshot>;
  return (
    typeof snapshot.programId === "number" &&
    typeof snapshot.programName === "string" &&
    typeof snapshot.photoCount === "number" &&
    typeof snapshot.targetCount === "number" &&
    typeof snapshot.uploadedAt === "string"
  );
}

function normalizePhotoFiles(snapshot: Partial<WorkflowPhotoUploadSnapshot>): WorkflowPhotoFileSnapshot[] {
  if (Array.isArray(snapshot.files)) {
    const files = snapshot.files as unknown[];
    return files
      .filter((file): file is Partial<WorkflowPhotoFileSnapshot> => Boolean(file) && typeof file === "object")
      .map((file, index) => ({
        id:
          typeof file.id === "string"
            ? file.id
            : typeof file.photoId === "number"
              ? `photo-${file.photoId}`
              : `photo-${snapshot.programId ?? "unknown"}-${snapshot.uploadedAt ?? "legacy"}-${index}`,
        fileName: typeof file.fileName === "string" && file.fileName.trim() ? file.fileName : `첨부 사진 ${index + 1}`,
        photoId: typeof file.photoId === "number" ? file.photoId : undefined,
        photoUrl: typeof file.photoUrl === "string" ? file.photoUrl : undefined,
        uploadedAt: typeof file.uploadedAt === "string" ? file.uploadedAt : undefined,
      }));
  }

  const count = typeof snapshot.photoCount === "number" && snapshot.photoCount > 0 ? snapshot.photoCount : 0;
  return Array.from({ length: count }, (_, index) => ({
    id: `photo-${snapshot.programId ?? "unknown"}-${snapshot.uploadedAt ?? "legacy"}-${index}`,
    fileName: count === 1 ? "이전 첨부 사진" : `이전 첨부 사진 ${index + 1}`,
  }));
}

function withSnapshotId(snapshot: WorkflowPhotoUploadSnapshot): WorkflowPhotoUploadSnapshot {
  const next = snapshot.id
    ? snapshot
    : {
        ...snapshot,
        id: `photo-upload-${snapshot.programId}-${snapshot.uploadedAt}`,
      };

  const files = normalizePhotoFiles(next);
  return {
    ...next,
    files,
    photoCount: files.length || next.photoCount,
  };
}

function normalizePhotoUploadHistory(value: unknown): WorkflowPhotoUploadSnapshot[] {
  if (Array.isArray(value)) {
    return value.filter(isPhotoUploadSnapshot).map(withSnapshotId);
  }
  if (!value || typeof value !== "object") return [];
  return Object.values(value as Record<string, unknown>).filter(isPhotoUploadSnapshot).map(withSnapshotId);
}

export function readWorkflowResultCache(): WorkflowResultCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WORKFLOW_RESULT_CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw) as WorkflowResultCache;
    if (
      cache.version !== WORKFLOW_RESULT_CACHE_VERSION ||
      !VALID_CACHE_STAGES.includes(cache.stage) ||
      Date.now() - cache.savedAt > WORKFLOW_RESULT_CACHE_MAX_AGE_MS
    ) {
      window.sessionStorage.removeItem(WORKFLOW_RESULT_CACHE_KEY);
      return null;
    }
    const draftScope = getWorkflowResultCacheDraftScope(cache);
    if (cache.stage === "results" && draftScope.uploadId == null && !draftScope.targetDate) {
      window.sessionStorage.removeItem(WORKFLOW_RESULT_CACHE_KEY);
      return null;
    }
    const lastPhotoUpload = isPhotoUploadSnapshot(cache.lastPhotoUpload)
      ? withSnapshotId(cache.lastPhotoUpload)
      : null;
    const photoUploadHistory = normalizePhotoUploadHistory(
      (cache as WorkflowResultCache & { photoUploadsByProgram?: unknown }).photoUploadHistory ??
        (cache as WorkflowResultCache & { photoUploadsByProgram?: unknown }).photoUploadsByProgram,
    );
    const mergedPhotoHistory =
      lastPhotoUpload && !photoUploadHistory.some((item) => item.id === lastPhotoUpload.id)
        ? [...photoUploadHistory, lastPhotoUpload]
        : photoUploadHistory;
    return {
      ...cache,
      lastPhotoUpload,
      photoUploadHistory: mergedPhotoHistory,
    };
  } catch {
    return null;
  }
}

export function writeWorkflowResultCache(cache: Omit<WorkflowResultCache, "version" | "savedAt">) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      WORKFLOW_RESULT_CACHE_KEY,
      JSON.stringify({
        version: WORKFLOW_RESULT_CACHE_VERSION,
        savedAt: Date.now(),
        ...cache,
      } satisfies WorkflowResultCache),
    );
  } catch {
    // sessionStorage를 사용할 수 없는 환경에서는 현재 화면 상태만 유지한다.
  }
}

export function clearWorkflowResultCache() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(WORKFLOW_RESULT_CACHE_KEY);
  } catch {
    // sessionStorage를 사용할 수 없는 환경에서는 무시한다.
  }
}
