import { apiFetch } from "./api-client";
import { API_PATH_FNS, API_PATHS } from "./api-paths";

type ApiRequestOptions = {
  signal?: AbortSignal;
};

// ─── Types ───────────────────────────────────────────────────────────────────

export type ConsentStatus = "CONSENTED" | "REVOKED" | "PENDING" | "MATCHING_FAILED";

// 시설(Facility) — 마이페이지 시설 정보 표시/편집용
export type FacilityDetail = {
  facilityId: number;
  name: string;
  contactPhone: string | null;
  contactEmail: string | null;
  contractStartedAt: string; // ISO OffsetDateTime
  contractEndedAt: string | null;
  sendTime: string | null; // HH:mm[:ss]
};

export type FacilityUpsertRequest = {
  name: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contractStartedAt: string; // ISO OffsetDateTime
  contractEndedAt?: string | null;
  sendTime?: string | null;
};

export type ResidentSummary = {
  residentId: number;
  name: string;
  birthDate: string | null; // ISO date (YYYY-MM-DD)
  room: string | null;
  admittedAt: string;
  dischargedAt: string | null;
  guardianCount: number;
};

export type ResidentGuardianSummary = {
  guardianId: number;
  name: string;
  phone: string;
  relationship: string | null;
  consentStatus?: ConsentStatus;
};

export type ResidentDetail = {
  residentId: number;
  name: string;
  birthDate: string | null;
  room: string | null;
  admittedAt: string;
  dischargedAt: string | null;
  guardians: ResidentGuardianSummary[];
  guardianCount: number;
};

export type GuardianSummary = {
  guardianId: number;
  name: string;
  birthDate: string | null;
  phone: string;
  residentCount: number;
};

export type ResidentGuardianLinkItem = {
  residentId: number;
  residentName: string;
  room: string | null;
  guardianId: number;
  guardianName: string;
  relationship: string | null;
  consentStatus: ConsentStatus | null;
};

type GuardianResidentSummary = {
  residentId: number;
  residentName: string;
  room: string | null;
  birthDate: string | null;
  admittedAt: string | null;
  relationship: string | null;
  consentStatus?: ConsentStatus | null;
};

export type GuardianDetail = {
  guardianId: number;
  name: string;
  birthDate: string | null;
  phone: string;
  residents: GuardianResidentSummary[];
  residentCount: number;
};

export type ResidentManagementSummaryResidentGuardian = {
  guardianId: number;
  name: string;
  birthDate: string | null;
  phone: string;
  relationship: string | null;
  consentStatus: ConsentStatus | null;
};

export type ResidentManagementSummaryResident = {
  residentId: number;
  name: string;
  birthDate: string | null;
  room: string | null;
  admittedAt: string;
  dischargedAt: string | null;
  guardianCount: number;
  guardians: ResidentManagementSummaryResidentGuardian[];
};

export type ResidentManagementSummaryGuardian = {
  guardianId: number;
  name: string;
  birthDate: string | null;
  phone: string;
  residentId: number | null;
  residentName: string | null;
  residentRoom: string | null;
  relationship: string | null;
  consentStatus: ConsentStatus | null;
};

export type ResidentManagementSummaryResponse = {
  residents: ResidentManagementSummaryResident[];
  guardians: ResidentManagementSummaryGuardian[];
  totalCount: number;
  totalElements: number;
  page: number;
  size: number;
  totalPages: number;
  hasNext: boolean;
};

export type CareDetailsSummaryResidentRecord = {
  detailId: number;
  recordDate: string;
  updatedAt: string | null;
  status: "ready";
};

export type CareDetailsSummaryResident = {
  residentId: number;
  name: string;
  room: string | null;
  details: CareDetailsSummaryResidentRecord[];
};

export type CareDetailsSummarySendHistory = {
  notificationId: number;
  uploadId: number | null;
  refinedRecordId: number;
  residentId: number;
  residentName: string;
  guardianName: string;
  templateCode: string;
  targetDate: string | null;
  status: "QUEUED" | "SCHEDULED" | "SENT" | "FAILED";
  sentAt: string | null;
  createdAt: string;
  failReason: string | null;
};

export type CareDetailsSummaryResponse = {
  residents: CareDetailsSummaryResident[];
  sendHistories: CareDetailsSummarySendHistory[];
  totalResidentCount: number;
};

export type ManagementCareDetailSummary = {
  detailId: number;
  residentId: number;
  residentName: string;
  recordDate: string;
  updatedAt: string | null;
};

type ManagementCareProgram = {
  programId: number;
  targetDate: string;
  attended: boolean | null;
  programRawData: unknown;
  participantRawData: unknown;
};

export type ManagementCareDetail = {
  detailId: number;
  residentId: number;
  residentName: string;
  recordDate: string;
  currentText: unknown;
  rawData: unknown;
  programs: ManagementCareProgram[];
};

export type ManagementCareDetailPhoto = {
  photoId: number;
  programId: number;
  photoUrl: string;
  uploadedAt: string | null;
};

export type ManagementCareDetailPhotoPage = {
  detailId: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  photos: ManagementCareDetailPhoto[];
};

// 요청 DTO
export type ResidentUpsertRequest = {
  name: string;
  birthDate?: string | null;
  room?: string | null;
  admittedAt: string; // YYYY-MM-DD
  dischargedAt?: string | null;
};

export type GuardianCreateRequest = {
  name: string;
  birthDate?: string | null;
  phone: string;
  residentId?: number | null;
  relationship?: string | null;
};

export type GuardianUpdateRequest = {
  name: string;
  birthDate?: string | null;
  phone: string;
};

// ─── Wrapper parser ──────────────────────────────────────────────────────────

async function parseData<T>(response: Response): Promise<T> {
  const json = await response.json();
  if (json && typeof json === "object" && "data" in json) {
    return json.data as T;
  }
  return json as T;
}

// ─── Residents ───────────────────────────────────────────────────────────────

export async function listResidents(
  keyword?: string,
  options: ApiRequestOptions = {},
  query: {
    page?: number;
    size?: number;
    sort?: string;
  } = {},
): Promise<{ residents: ResidentSummary[]; totalCount: number }> {
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.size !== undefined) params.set("size", String(query.size));
  if (query.sort) params.set("sort", query.sort);
  const suffix = params.toString();
  const url = suffix ? `${API_PATHS.management.residents}?${suffix}` : API_PATHS.management.residents;
  const res = await apiFetch(url, { signal: options.signal });
  return parseData(res);
}

export async function listResidentManagementSummary(
  params: {
    page?: number;
    size?: number;
    keyword?: string;
    sort?: string;
  } = {},
  options: ApiRequestOptions = {},
): Promise<ResidentManagementSummaryResponse> {
  const query = new URLSearchParams();
  query.set("page", String(params.page ?? 0));
  query.set("size", String(params.size ?? 20));
  if (params.keyword) query.set("keyword", params.keyword);
  query.set("sort", params.sort ?? "admittedAt,desc");
  const res = await apiFetch(`${API_PATHS.management.residentSummary}?${query.toString()}`, {
    signal: options.signal,
  });
  return parseData(res);
}

export async function getCareDetailsSummary(
  options: ApiRequestOptions = {},
): Promise<CareDetailsSummaryResponse> {
  const res = await apiFetch(API_PATHS.management.careDetailsSummary, {
    signal: options.signal,
  });
  return parseData(res);
}

export async function getResidentDetail(
  residentId: number,
  options: ApiRequestOptions = {},
): Promise<ResidentDetail> {
  const res = await apiFetch(API_PATH_FNS.resident(residentId), { signal: options.signal });
  return parseData(res);
}

export async function listResidentCareDetails(
  residentId: number,
  params: { from?: string; to?: string } = {},
  options: ApiRequestOptions = {},
): Promise<{ details: ManagementCareDetailSummary[]; totalCount: number }> {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);

  const suffix = query.toString();
  const url = suffix
    ? `${API_PATH_FNS.managementResidentDetails(residentId)}?${suffix}`
    : API_PATH_FNS.managementResidentDetails(residentId);
  const res = await apiFetch(url, { signal: options.signal });
  return parseData(res);
}

export async function getResidentCareDetail(
  residentId: number,
  detailId: number,
  options: ApiRequestOptions = {},
): Promise<ManagementCareDetail> {
  const res = await apiFetch(API_PATH_FNS.managementResidentDetail(residentId, detailId), {
    signal: options.signal,
  });
  return parseData(res);
}

export async function listResidentCareDetailPhotos(
  residentId: number,
  detailId: number,
  page = 0,
  size = 20,
  options: ApiRequestOptions = {},
): Promise<ManagementCareDetailPhotoPage> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  const res = await apiFetch(
    `${API_PATH_FNS.managementResidentDetailPhotos(residentId, detailId)}?${query.toString()}`,
    { signal: options.signal },
  );
  return parseData(res);
}

export async function createResident(body: ResidentUpsertRequest): Promise<ResidentDetail> {
  const res = await apiFetch(API_PATHS.management.residents, {
    method: "POST",
    body,
  });
  return parseData(res);
}

export async function updateResident(
  residentId: number,
  body: ResidentUpsertRequest,
): Promise<ResidentDetail> {
  const res = await apiFetch(API_PATH_FNS.resident(residentId), {
    method: "PATCH",
    body,
  });
  return parseData(res);
}

export async function deleteResident(residentId: number): Promise<void> {
  await apiFetch(API_PATH_FNS.resident(residentId), { method: "DELETE" });
}

// ─── Guardians ───────────────────────────────────────────────────────────────

export async function listGuardians(
  keyword?: string,
  query: {
    page?: number;
    size?: number;
    sort?: string;
  } = {},
): Promise<{ guardians: GuardianSummary[]; totalCount: number }> {
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.size !== undefined) params.set("size", String(query.size));
  if (query.sort) params.set("sort", query.sort);
  const suffix = params.toString();
  const url = suffix ? `${API_PATHS.management.guardians}?${suffix}` : API_PATHS.management.guardians;
  const res = await apiFetch(url);
  return parseData(res);
}

export async function listResidentGuardianLinks(
  options: ApiRequestOptions = {},
): Promise<{ links: ResidentGuardianLinkItem[]; totalCount: number }> {
  const res = await apiFetch(API_PATHS.management.residentGuardians, {
    signal: options.signal,
  });
  return parseData(res);
}

export async function getGuardianDetail(guardianId: number): Promise<GuardianDetail> {
  const res = await apiFetch(API_PATH_FNS.guardian(guardianId));
  return parseData(res);
}

export async function createGuardian(body: GuardianCreateRequest): Promise<GuardianDetail> {
  const res = await apiFetch(API_PATHS.management.guardians, {
    method: "POST",
    body,
  });
  return parseData(res);
}

export async function updateGuardian(
  guardianId: number,
  body: GuardianUpdateRequest,
): Promise<GuardianDetail> {
  const res = await apiFetch(API_PATH_FNS.guardian(guardianId), {
    method: "PATCH",
    body,
  });
  return parseData(res);
}

export async function deleteGuardian(guardianId: number): Promise<void> {
  await apiFetch(API_PATH_FNS.guardian(guardianId), { method: "DELETE" });
}

// ─── Guardian consent ────────────────────────────────────────────────────────

/** PATCH /api/management/residents/{rid}/guardians/{gid}/consent — 보호자별 수신 상태 수정 */
export async function updateGuardianConsent(
  residentId: number,
  guardianId: number,
  consentStatus: ConsentStatus,
): Promise<ResidentDetail> {
  const res = await apiFetch(API_PATH_FNS.guardianConsent(residentId, guardianId), {
    method: "PATCH",
    body: { consentStatus },
  });
  return parseData(res);
}

// ─── Facility (시설 정보) ──────────────────────────────────────────────────────

/** GET /api/management/facility — 시설 정보 조회 */
export async function getFacility(options: ApiRequestOptions = {}): Promise<FacilityDetail> {
  const res = await apiFetch(API_PATHS.management.facility, {
    signal: options.signal,
  });
  return parseData(res);
}

/** POST /api/management/facility — 시설 등록 */
export async function createFacility(body: FacilityUpsertRequest): Promise<FacilityDetail> {
  const res = await apiFetch(API_PATHS.management.facility, {
    method: "POST",
    body,
  });
  return parseData(res);
}

/** PATCH /api/management/facility — 시설 수정 */
export async function updateFacility(body: FacilityUpsertRequest): Promise<FacilityDetail> {
  const res = await apiFetch(API_PATHS.management.facility, {
    method: "PATCH",
    body,
  });
  return parseData(res);
}
