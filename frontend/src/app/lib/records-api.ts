import { ApiError, apiFetch } from "./api-client";
import { API_PATH_FNS, API_PATHS } from "./api-paths";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

type ApiRequestOptions = {
  signal?: AbortSignal;
};

// ─── Response types ──────────────────────────────────────────────────────────

export type DraftSummary = {
  draftId: number;
  residentId: number;
  residentName: string;
  previewText: string;
  approvalStatus: string;
  updatedAt: string;
};

export type DraftPreview = {
  draftId: number;
  residentId: number;
  residentName: string;
  sendText: string;
  /** "건강·간호" 영역의 요약 (백엔드 buildTemplateVariables 결과) */
  healthSummary: string | null;
  /** "건강·간호" 영역의 특이사항 */
  healthSpecial: string | null;
  /** "식사·신체활동" 영역의 요약 */
  mealSummary: string | null;
  /** "식사·신체활동" 영역의 특이사항 */
  mealSpecial: string | null;
  approvalStatus: string;
  updatedAt: string;
};

export type EditResponse = {
  draftId: number;
  refinedText: string;
  approvalStatus: string;
};

type ApproveDuplicateTarget = {
  draftId: number;
  residentId: number;
  residentName: string;
  targetDate: string;
  guardianId: number;
  guardianName: string;
  guardianPhoneMasked: string;
  lastSentAt: string;
  sentCount: number;
};

export type ApproveResult = {
  approvedDraftIds: number[];
  approvedCount: number;
  approvalStatus: string;
  pendingApprovalId: number | null;
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  duplicateTargets: ApproveDuplicateTarget[];
};

export type CareRecordUploadResult = {
  uploadId: number | null;
  pendingUploadId: number | null;
  targetPeriod: string;
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  totalSheets: number;
  matchedResidentCount: number;
  unmatchedResidentCount: number;
  createdRawRecordCount: number;
  createdRefinedRecordCount: number;
  publishedItemCount: number;
};

export type ResidentBaseUploadResult = {
  uploadId: number | null;
  pendingUploadId: number | null;
  targetPeriod: string;
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  totalRows: number;
  createdResidentCount: number;
  existingResidentCount: number;
  skippedRowCount: number;
};

export type GuardianBaseUploadResult = {
  uploadId: number | null;
  pendingUploadId: number | null;
  targetPeriod: string;
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  totalRows: number;
  totalGuardianSlots: number;
  createdGuardianCount: number;
  existingGuardianCount: number;
  linkedFacilityGuardianCount: number;
  linkedResidentGuardianCount: number;
  unmatchedResidentCount: number;
  skippedGuardianSlotCount: number;
};

// ─── Wrapper parser ──────────────────────────────────────────────────────────

async function parseData<T>(response: Response): Promise<T> {
  const json = await response.json();
  // Backend wraps responses in { status, message, data }
  if (json && typeof json === "object" && "data" in json) {
    return json.data as T;
  }
  return json as T;
}

// ─── Draft API ───────────────────────────────────────────────────────────────

export async function getDrafts(params?: {
  uploadId?: number | null;
  targetDate?: string | null;
}): Promise<{ drafts: DraftSummary[]; totalCount: number }> {
  const search = new URLSearchParams();
  if (params?.uploadId != null) {
    search.set("uploadId", String(params.uploadId));
  }
  if (params?.targetDate) {
    search.set("targetDate", params.targetDate);
  }

  const qs = search.toString();
  const res = await apiFetch(`${API_PATHS.records.drafts}${qs ? `?${qs}` : ""}`);
  return parseData(res);
}

export async function getDraftPreview(draftId: number): Promise<DraftPreview> {
  const res = await apiFetch(API_PATH_FNS.draftPreview(draftId));
  return parseData(res);
}

export async function updateDraftText(draftId: number, refinedText: string): Promise<EditResponse> {
  const res = await apiFetch(API_PATH_FNS.draftText(draftId), {
    method: "PATCH",
    body: { refinedText },
  });
  return parseData(res);
}

export async function approveDrafts(draftIds: number[]): Promise<ApproveResult> {
  const res = await apiFetch(API_PATHS.records.approveDrafts, {
    method: "PATCH",
    body: { draftIds },
  });
  return parseData(res);
}

export async function approveDecision(
  pendingApprovalId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<ApproveResult> {
  const res = await apiFetch(API_PATH_FNS.approveDecision(pendingApprovalId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}

// ─── Upload API ──────────────────────────────────────────────────────────────

export async function uploadCareRecords(file: File, targetDate: string): Promise<CareRecordUploadResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("targetDate", targetDate);
  const res = await apiFetch(API_PATHS.records.careRecordsUpload, {
    method: "POST",
    body: form,
  });
  return parseData(res);
}

export async function careRecordsDecision(
  pendingUploadId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<CareRecordUploadResult> {
  const res = await apiFetch(API_PATH_FNS.careRecordsDecision(pendingUploadId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}

/** SSE 구독 URL (EventSource는 credentials 포함 URL이 필요하므로 문자열로 반환) */
export function getCareRecordsSseUrl(uploadId: number): string {
  return `${API_BASE_URL}${API_PATH_FNS.careRecordsSse(uploadId)}`;
}

// ─── Resident base upload ────────────────────────────────────────────────────

export async function uploadResidents(file: File): Promise<ResidentBaseUploadResult> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch(API_PATHS.records.residentsUpload, {
    method: "POST",
    body: form,
  });
  return parseData(res);
}

export async function residentsUploadDecision(
  pendingUploadId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<ResidentBaseUploadResult> {
  const res = await apiFetch(API_PATH_FNS.residentsUploadDecision(pendingUploadId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}

// ─── Programs & Photos ───────────────────────────────────────────────────────

export type ProgramListItem = {
  programId: number;
  targetDate: string;
  programName: string;
  programGroup: string | null;
  participantCount: number;
  matchedParticipantCount: number;
  unmatchedParticipantCount: number;
  createdAt: string;
};

type ProgramPhotoItem = {
  photoId: number;
  photoUrl: string;
  thumbnailUrl?: string | null;
  uploadedAt: string;
};

export type ProgramPhotoUploadResult = {
  programId: number;
  uploadedCount: number;
  photos: ProgramPhotoItem[];
};

export type GuardianPortalPhotoItem = {
  photoId: number;
  programId: number;
  targetDate?: string | null;
  photoUrl?: string | null;
  thumbnailUrl?: string | null;
  uploadedAt: string;
};

export type GuardianPortalPhotoPage = {
  detailId: number | null;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  photos: GuardianPortalPhotoItem[];
};

export type PhotoAccessUrlResponse = {
  photoId: number;
  photoUrl: string;
};

type GuardianPortalProgramItem = {
  programId: number;
  targetDate: string;
  attended: boolean | null;
  programRawData: unknown;
  participantRawData: unknown;
};

export type GuardianPortalDetail = {
  detailId: number;
  residentId: number;
  residentName: string;
  recordDate: string;
  facilityName?: string | null;
  facilityContactPhone?: string | null;
  currentText: unknown;
  rawData: unknown;
  programs: GuardianPortalProgramItem[];
};

export async function listPrograms(params?: {
  from?: string;
  to?: string;
  keyword?: string;
}): Promise<{ programs: ProgramListItem[]; totalCount: number }> {
  const search = new URLSearchParams();
  if (params?.from) search.set("from", params.from);
  if (params?.to) search.set("to", params.to);
  if (params?.keyword) search.set("keyword", params.keyword);
  const qs = search.toString();
  const res = await apiFetch(`${API_PATHS.programs.list}${qs ? `?${qs}` : ""}`);
  return parseData(res);
}

type ProgramParticipantItem = {
  participantId: number;
  residentId: number | null;
  residentName: string | null;
  rawResidentName: string | null;
  attended: boolean;
  matchStatus: string;
};

export type ProgramDetail = {
  programId: number;
  targetDate: string;
  createdAt: string;
  participants: ProgramParticipantItem[];
};

export async function getProgramDetail(programId: number): Promise<ProgramDetail> {
  const res = await apiFetch(`${API_PATHS.programs.list}/${programId}`);
  return parseData(res);
}

export type ProgramUploadResult = {
  uploadId: number | null;
  pendingUploadId: number | null;
  targetPeriod: string;
  totalDates: number;
  targetDates: string[];
  overlappingDates: string[];
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  totalSheets: number;
  createdProgramCount: number;
  totalParticipantCount: number;
  matchedParticipantCount: number;
  unmatchedParticipantCount: number;
};

export async function uploadPrograms(file: File, targetDate: string): Promise<ProgramUploadResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("targetDate", targetDate);
  const res = await apiFetch(API_PATHS.programs.uploads, {
    method: "POST",
    body: form,
  });
  return parseData(res);
}

export async function programUploadDecision(
  pendingUploadId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<ProgramUploadResult> {
  const res = await apiFetch(API_PATH_FNS.programUploadDecision(pendingUploadId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}

export type MonthlyProgramRawProgram = {
  category: string | null;
  groupName: string | null;
  title: string | null;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  externalInstructor: boolean;
  volunteer: boolean;
  rawText: string | null;
};

export type MonthlyProgramRawDay = {
  date: string;
  dayOfWeek: string;
  rawCellText: string | null;
  programs: MonthlyProgramRawProgram[];
};

type MonthlyProgramRawData = {
  year: number;
  month: number;
  monthStartDate: string;
  facilityName: string | null;
  sourceType: string;
  days: MonthlyProgramRawDay[];
};

export type MonthlyProgramDetail = {
  monthlyProgramId: number;
  monthStartDate: string;
  rawData: MonthlyProgramRawData | null;
  updatedAt: string | null;
};

export type MonthlyProgramUploadResult = {
  uploadId: number | null;
  pendingUploadId: number | null;
  targetPeriod: string;
  monthStartDate: string;
  duplicateDetected: boolean;
  processed: boolean;
  requiresDecision: boolean;
  decisionStatus: string | null;
  pendingTtlSeconds: number | null;
  totalDays: number;
  parsedProgramCount: number;
  emptyDayCount: number;
  monthlyProgramId: number | null;
};

export async function getMonthlyProgram(month: string): Promise<MonthlyProgramDetail> {
  const search = new URLSearchParams({ month });
  const res = await apiFetch(`${API_PATHS.monthlyPrograms.base}?${search.toString()}`);
  return parseData(res);
}

export async function getGuardianMonthlyProgram(
  month: string,
  facilityId: number,
): Promise<MonthlyProgramDetail> {
  const search = new URLSearchParams({ month, facilityId: String(facilityId) });
  const res = await apiFetch(`${API_PATHS.guardianPortal.monthlyPrograms}?${search.toString()}`);
  return parseData(res);
}

export function isMonthlyProgramMissingError(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

export async function listGuardianPrograms(
  facilityId: number,
  params?: { from?: string; to?: string },
): Promise<{ programs: ProgramListItem[]; totalCount: number }> {
  const search = new URLSearchParams({ facilityId: String(facilityId) });
  if (params?.from) search.set("from", params.from);
  if (params?.to) search.set("to", params.to);
  const res = await apiFetch(`${API_PATHS.guardianPortal.programs}?${search.toString()}`);
  return parseData(res);
}

export async function uploadMonthlyPrograms(file: File): Promise<MonthlyProgramUploadResult> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch(API_PATHS.monthlyPrograms.uploads, {
    method: "POST",
    body: form,
  });
  return parseData(res);
}

export async function monthlyProgramDecision(
  pendingUploadId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<MonthlyProgramUploadResult> {
  const res = await apiFetch(API_PATH_FNS.monthlyProgramDecision(pendingUploadId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}

export async function deleteMonthlyProgram(monthlyProgramId: number): Promise<void> {
  await apiFetch(API_PATH_FNS.monthlyProgram(monthlyProgramId), {
    method: "DELETE",
  });
}

export async function uploadProgramPhotos(
  programId: number,
  files: File[],
  options?: { signal?: AbortSignal },
): Promise<ProgramPhotoUploadResult> {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  const res = await apiFetch(API_PATH_FNS.programPhotos(programId), {
    method: "POST",
    body: form,
    signal: options?.signal,
  });
  return parseData(res);
}

export async function deleteProgramPhoto(programId: number, photoId: number): Promise<void> {
  await apiFetch(`${API_PATH_FNS.programPhotos(programId)}/${photoId}`, {
    method: "DELETE",
  });
}

// ─── Guardian Portal API ─────────────────────────────────────────────────────

export type GuardianPortalResident = {
  residentId: number;
  facilityId: number;
  residentName: string;
  facilityName?: string | null;
  room: string | null;
};

export type GuardianPortalDetailSummary = {
  detailId: number;
  residentId: number;
  residentName: string;
  recordDate: string;
  updatedAt: string;
};

export async function listGuardianPortalResidents(): Promise<{
  residents: GuardianPortalResident[];
  totalCount: number;
}> {
  const res = await apiFetch(API_PATHS.guardianPortal.residents);
  return parseData(res);
}

export async function listGuardianPortalDetails(
  residentId: number,
  params?: { from?: string; to?: string },
): Promise<{ details: GuardianPortalDetailSummary[]; totalCount: number }> {
  const search = new URLSearchParams();
  if (params?.from) search.set("from", params.from);
  if (params?.to) search.set("to", params.to);
  const qs = search.toString();
  const res = await apiFetch(
    `${API_PATH_FNS.guardianPortalDetails(residentId)}${qs ? `?${qs}` : ""}`,
  );
  return parseData(res);
}


export async function getGuardianPortalDetail(
  residentId: number,
  detailId: number,
  facilityId: number,
): Promise<GuardianPortalDetail> {
  const search = new URLSearchParams({ facilityId: String(facilityId) });
  const res = await apiFetch(
    `${API_PATH_FNS.guardianPortalDetail(residentId, detailId)}?${search.toString()}`,
  );
  return parseData(res);
}

export async function listGuardianPortalDetailPhotos(
  residentId: number,
  detailId: number,
  facilityId: number,
  page = 0,
  size = 20,
  options: ApiRequestOptions = {},
): Promise<GuardianPortalPhotoPage> {
  const search = new URLSearchParams({
    facilityId: String(facilityId),
    page: String(page),
    size: String(size),
  });
  const res = await apiFetch(
    `${API_PATH_FNS.guardianPortalDetailPhotos(residentId, detailId)}?${search.toString()}`,
    { signal: options.signal },
  );
  return parseData(res);
}

export async function getGuardianPortalDetailPhotoUrl(
  residentId: number,
  detailId: number,
  photoId: number,
  facilityId: number,
  options: ApiRequestOptions = {},
): Promise<PhotoAccessUrlResponse> {
  const search = new URLSearchParams({ facilityId: String(facilityId) });
  const res = await apiFetch(
    `${API_PATH_FNS.guardianPortalDetailPhotoUrl(residentId, detailId, photoId)}?${search.toString()}`,
    { signal: options.signal },
  );
  return parseData(res);
}

export async function listGuardianPortalResidentPhotos(
  residentId: number,
  facilityId: number,
  page = 0,
  size = 20,
  options: ApiRequestOptions = {},
): Promise<GuardianPortalPhotoPage> {
  const search = new URLSearchParams({
    facilityId: String(facilityId),
    page: String(page),
    size: String(size),
  });
  const res = await apiFetch(`${API_PATH_FNS.guardianPortalResidentPhotos(residentId)}?${search.toString()}`, {
    signal: options.signal,
  });
  return parseData(res);
}

// ─── Guardian base upload ────────────────────────────────────────────────────

export async function uploadGuardians(file: File): Promise<GuardianBaseUploadResult> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch(API_PATHS.records.guardiansUpload, {
    method: "POST",
    body: form,
  });
  return parseData(res);
}

export async function guardiansUploadDecision(
  pendingUploadId: number,
  decision: "ACCEPT" | "REJECT",
): Promise<GuardianBaseUploadResult> {
  const res = await apiFetch(API_PATH_FNS.guardiansUploadDecision(pendingUploadId), {
    method: "POST",
    body: { decision },
  });
  return parseData(res);
}
