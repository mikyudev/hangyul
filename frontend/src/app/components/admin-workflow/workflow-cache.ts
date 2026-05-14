import type { CareRecordUploadResult } from "../../lib/records-api";

export type SortField = "name" | "status" | "updatedAt";
export type SortDirection = "asc" | "desc";
export type WorkflowStage = "idle" | "loading" | "results" | "completed";

export type ProgramUploadSnapshot = {
  createdCount: number;
  matched: number;
  unmatched: number;
};

export type WorkflowPhotoUploadSnapshot = {
  programId: number;
  programName: string;
  targetDate?: string;
  photoCount: number;
  targetCount: number;
  uploadedAt: string;
};

export type WorkflowResultCache = {
  version: 1;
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
  photoUploadsByProgram: Record<string, WorkflowPhotoUploadSnapshot>;
  activityFilter: string;
  selectedId?: string;
  page: number;
  sortField: SortField;
  sortDirection: SortDirection;
};

const WORKFLOW_RESULT_CACHE_KEY = "hangyeol:admin-workflow-result";
const WORKFLOW_RESULT_CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const VALID_CACHE_STAGES: WorkflowResultCache["stage"][] = ["idle", "loading", "results"];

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

function normalizePhotoUploads(value: unknown): Record<string, WorkflowPhotoUploadSnapshot> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, WorkflowPhotoUploadSnapshot>>(
    (uploads, [programId, snapshot]) => {
      if (isPhotoUploadSnapshot(snapshot)) {
        uploads[programId] = snapshot;
      }
      return uploads;
    },
    {},
  );
}

export function readWorkflowResultCache(): WorkflowResultCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WORKFLOW_RESULT_CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw) as WorkflowResultCache;
    if (
      cache.version !== 1 ||
      !VALID_CACHE_STAGES.includes(cache.stage) ||
      Date.now() - cache.savedAt > WORKFLOW_RESULT_CACHE_MAX_AGE_MS
    ) {
      window.sessionStorage.removeItem(WORKFLOW_RESULT_CACHE_KEY);
      return null;
    }
    const lastPhotoUpload = isPhotoUploadSnapshot(cache.lastPhotoUpload) ? cache.lastPhotoUpload : null;
    const photoUploadsByProgram = normalizePhotoUploads(cache.photoUploadsByProgram);
    if (lastPhotoUpload && !photoUploadsByProgram[String(lastPhotoUpload.programId)]) {
      photoUploadsByProgram[String(lastPhotoUpload.programId)] = lastPhotoUpload;
    }
    return {
      ...cache,
      lastPhotoUpload,
      photoUploadsByProgram,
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
        version: 1,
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
