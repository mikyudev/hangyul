import type { LucideIcon } from "lucide-react";

export type WorkflowStepState = "complete" | "active" | "pending";

export type UploadedFile = {
  id: string;
  name: string;
  type: string;
  size: string;
  status: "업로드 완료" | "AI 추출중" | "검토 필요";
};

export type ReviewGroupType = "common" | "special" | "individual";

export type ReviewGroup = {
  id: string;
  type: ReviewGroupType;
  title: string;
  residents: string[];
  summary: string;
  status: string;
  tone: "green" | "orange" | "blue" | "red";
};

export type QuickFilter = "all" | "common" | "special" | "individual";

export type PhotoItem = {
  id: string;
  name: string;
  label: string;
};

export type PreviewMetric = {
  label: string;
  value: string;
  icon: LucideIcon;
};
