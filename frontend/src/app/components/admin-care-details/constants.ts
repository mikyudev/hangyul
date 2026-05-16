import type { NotifUploadItem } from "../../lib/notif-history-api";
import type { DetailStatus } from "./types";

export const statusMeta: Record<DetailStatus, { label: string; className: string }> = {
  ready: {
    label: "상세 보기 가능",
    className: "bg-[#E9F1EC] text-[#3F7251]",
  },
};

export const sendStatusMeta: Record<NotifUploadItem["status"], { label: string; className: string }> = {
  SENT: {
    label: "발송 완료",
    className: "border-[#B7D7C2] bg-[#EFF7F1] text-[#3F7251]",
  },
  FAILED: {
    label: "실패",
    className: "border-[#E8C1C1] bg-[#FFF5F5] text-[#B94242]",
  },
  SCHEDULED: {
    label: "예약",
    className: "border-[#D8DEE8] bg-white text-[#6B7785]",
  },
  QUEUED: {
    label: "대기",
    className: "border-[#D8DEE8] bg-white text-[#6B7785]",
  },
};

export const statusFilterOptions = [
  { label: "전체", value: "all" },
  { label: "보기 가능", value: "ready" },
] as const;

export type StatusFilterValue = (typeof statusFilterOptions)[number]["value"];

export const RESIDENTS_PER_PAGE = 10;
export const PHOTOS_PER_PAGE = 20;
