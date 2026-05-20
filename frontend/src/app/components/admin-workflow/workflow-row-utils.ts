import type { DraftSummary } from "../../lib/records-api";

export type ReviewStatus = "정상" | "특이사항" | "오류";
export type SendMode = "immediate" | "scheduled";

export type SendPhotoSummary = {
  id: string;
  programName: string;
  targetCount: number;
  photoCount: number;
};

export const SECTION_KEYS = ["health", "activity"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export type SectionState = {
  summary: string;
  notable: string;
};

export type UploadRow = {
  draftId: number;
  residentId: number;
  id: string;
  name: string;
  room: string;
  floor: string;
  activityName: string;
  sections: Record<SectionKey, SectionState>;
  approvalStatus: string;
  status: ReviewStatus;
  updatedAt: string;
  selected: boolean;
};

export type ProgramFilterOption = {
  value: string;
  label: string;
};

export const pageSize = 8;

export const sectionLabels: Record<SectionKey, string> = {
  health: "건강·간호",
  activity: "식사·신체활동",
};

export const statusDotColor: Record<ReviewStatus, string> = {
  정상: "bg-[#16A34A]",
  특이사항: "bg-[#F59E0B]",
  오류: "bg-[#DC2626]",
};

// 백엔드(CareRecordPreviewTemplateService)는 특이사항이 비어 있을 때 아래 fallback 문장을 반환한다.
// 보호자 알림톡 본문에 빈 칸이 가지 않도록 백엔드가 채워 보내지만, 시설 직원 화면에서는
// 이 fallback을 "실제 특이사항 없음"으로 인식해 정상/주황 색상과 편집 UI를 결정해야 한다.
const NO_SPECIAL_NOTE_FALLBACK = "오늘 특이하게 전달드릴 내용은 없었습니다.";

function isFallbackNoNotable(text: string): boolean {
  return text.trim() === NO_SPECIAL_NOTE_FALLBACK;
}

export function hasRealNotable(section: SectionState): boolean {
  const trimmed = section.notable.trim();
  if (trimmed.length === 0) return false;
  if (isFallbackNoNotable(trimmed)) return false;
  return true;
}

function rowHasRealNotable(row: UploadRow): boolean {
  return SECTION_KEYS.some((key) => hasRealNotable(row.sections[key]));
}

export function derivedStatus(row: UploadRow): ReviewStatus {
  if (row.status === "오류") return "오류";
  return rowHasRealNotable(row) ? "특이사항" : "정상";
}

function mapApprovalStatus(approvalStatus: string): ReviewStatus {
  // 백엔드 enum: DRAFT | APPROVED | PUBLISHED. REJECTED는 안전망(미래 확장 대비).
  if (approvalStatus === "APPROVED" || approvalStatus === "PUBLISHED") return "정상";
  if (approvalStatus === "REJECTED") return "오류";
  return "특이사항";
}

export function mapDraftToRow(draft: DraftSummary): UploadRow {
  // draft.previewText는 백엔드에서 RefinedRecord.currentText(JSON 문자열)을 그대로 보내주고 있어
  // 사용자에게 노출하면 raw JSON이 보인다. 섹션별 요약/특이사항은 row 선택 시
  // getDraftPreview(draftId) 응답으로 채워지므로 초기값은 모두 빈 문자열로 둔다.
  return {
    draftId: draft.draftId,
    residentId: draft.residentId,
    id: String(draft.draftId),
    name: draft.residentName,
    room: "",
    floor: "",
    activityName: "",
    sections: {
      health: { summary: "", notable: "" },
      activity: { summary: "", notable: "" },
    },
    approvalStatus: draft.approvalStatus,
    status: mapApprovalStatus(draft.approvalStatus),
    updatedAt: draft.updatedAt,
    selected: false,
  };
}

export function buildNotablePatch(key: SectionKey, value: string): string {
  const patch =
    key === "health"
      ? {
          sections: {
            healthNursing: { specialNote: value },
            cognitiveCommunication: { specialNote: value },
          },
        }
      : {
          sections: {
            physicalSupport: { specialNote: value },
            functionalRecovery: { specialNote: value },
          },
        };
  return JSON.stringify(patch);
}
