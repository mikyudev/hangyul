/**
 * 백엔드 API path 중앙 관리.
 * 정적 경로는 as const 트리, 동적 경로(ID 포함)는 함수로 노출한다.
 */
export const API_PATHS = {
  auth: {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    reissue: "/api/auth/reissue",
  },
  user: {
    me: "/api/user/me",
  },
  records: {
    // Drafts
    drafts: "/api/records/drafts",
    approveDrafts: "/api/records/drafts/approve",
    // Uploads
    careRecordsUpload: "/api/records/uploads/care-records",
    residentsUpload: "/api/records/uploads/residents",
    guardiansUpload: "/api/records/uploads/guardians",
  },
  programs: {
    list: "/api/programs",
    uploads: "/api/records/uploads/programs",
  },
  guardianPortal: {
    residents: "/api/guardian/portal/residents",
    monthlyPrograms: "/api/guardian/portal/monthly-programs",
    programs: "/api/guardian/portal/programs",
  },
  monthlyPrograms: {
    base: "/api/programs/monthly",
    uploads: "/api/records/uploads/monthly-programs",
  },
  management: {
    residents: "/api/management/residents",
    residentSummary: "/api/management/residents/summary",
    careDetailsSummary: "/api/management/care-details/summary",
    guardians: "/api/management/guardians",
    facility: "/api/management/facility",
    residentGuardians: "/api/management/resident-guardians",
  },
  notif: {
    send: "/api/notif/send",
    uploads: "/api/notif/uploads",
    residentSummary: "/api/notif/residents/summary",
  },
} as const;

// 동적 경로 (ID를 포함하므로 함수로 분리)
export const API_PATH_FNS = {
  draft: (draftId: number) => `/api/records/drafts/${draftId}`,
  draftPreview: (draftId: number) => `/api/records/drafts/${draftId}/preview`,
  draftText: (draftId: number) => `/api/records/drafts/${draftId}/text`,
  approveDecision: (pendingApprovalId: number) =>
    `/api/records/drafts/approve/${pendingApprovalId}/decision`,
  careRecordsDecision: (pendingUploadId: number) =>
    `/api/records/uploads/care-records/${pendingUploadId}/decision`,
  careRecordsSse: (uploadId: number) =>
    `/api/records/uploads/care-records/${uploadId}/events`,
  residentsUploadDecision: (pendingUploadId: number) =>
    `/api/records/uploads/residents/${pendingUploadId}/decision`,
  guardiansUploadDecision: (pendingUploadId: number) =>
    `/api/records/uploads/guardians/${pendingUploadId}/decision`,
  programUploadDecision: (pendingUploadId: number) =>
    `/api/records/uploads/programs/${pendingUploadId}/decision`,
  resident: (residentId: number) => `/api/management/residents/${residentId}`,
  guardian: (guardianId: number) => `/api/management/guardians/${guardianId}`,
  guardianConsent: (residentId: number, guardianId: number) =>
    `/api/management/residents/${residentId}/guardians/${guardianId}/consent`,
  managementResidentDetails: (residentId: number) =>
    `/api/management/residents/${residentId}/details`,
  managementResidentDetail: (residentId: number, detailId: number) =>
    `/api/management/residents/${residentId}/details/${detailId}`,
  managementResidentDetailPhotos: (residentId: number, detailId: number) =>
    `/api/management/residents/${residentId}/details/${detailId}/photos`,
  managementResidentDetailPhotoUrl: (residentId: number, detailId: number, photoId: number) =>
    `/api/management/residents/${residentId}/details/${detailId}/photos/${photoId}/url`,
  notifUploadItems: (uploadId: number) => `/api/notif/uploads/${uploadId}/items`,
  notifItemDetail: (notificationId: number) => `/api/notif/items/${notificationId}`,
  programPhotos: (programId: number) => `/api/programs/${programId}/photos`,
  guardianPortalDetails: (residentId: number) =>
    `/api/guardian/portal/residents/${residentId}/details`,
  guardianPortalDetail: (residentId: number, detailId: number) =>
    `/api/guardian/portal/residents/${residentId}/details/${detailId}`,
  guardianPortalDetailPhotos: (residentId: number, detailId: number) =>
    `/api/guardian/portal/residents/${residentId}/details/${detailId}/photos`,
  guardianPortalDetailPhotoUrl: (residentId: number, detailId: number, photoId: number) =>
    `/api/guardian/portal/residents/${residentId}/details/${detailId}/photos/${photoId}/url`,
  guardianPortalResidentPhotos: (residentId: number) =>
    `/api/guardian/portal/residents/${residentId}/photos`,
  monthlyProgramDecision: (pendingUploadId: number) =>
    `/api/records/uploads/monthly-programs/${pendingUploadId}/decision`,
  monthlyProgram: (monthlyProgramId: number) =>
    `/api/programs/monthly/${monthlyProgramId}`,
};
