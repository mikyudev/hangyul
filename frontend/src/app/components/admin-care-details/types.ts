import type { ManagementCareDetail, ManagementCareDetailPhoto } from "../../lib/management-api";
import type { NotifItemDetail, NotifUploadItem } from "../../lib/notif-history-api";

export type DetailStatus = "ready";

export type DetailSendHistory = {
  notificationId: string;
  uploadId: string;
  date: string;
  sortAt: number;
  guardianName: string;
  status: NotifUploadItem["status"];
  templateCode: string;
  failReason: string | null;
};

export type SendDetailState = {
  isLoading: boolean;
  error: string | null;
  detail?: NotifItemDetail;
};

export type CareDetailRecord = {
  detailId: string;
  recordDate: string;
  updatedAt: string | null;
  status: DetailStatus;
  source?: "management" | "history";
};

export type ResidentCareDetail = {
  residentId: string;
  name: string;
  room: string;
  latestSent: string;
  details: CareDetailRecord[];
};

export type DetailLoadState = {
  isLoading: boolean;
  error: string | null;
  detail?: ManagementCareDetail;
  photos: ManagementCareDetailPhoto[];
  photoPage: number;
  photoTotalPages: number;
  photoHasNext: boolean;
  totalPhotos: number;
  isLoadingPhotos: boolean;
  photosError: string | null;
};
