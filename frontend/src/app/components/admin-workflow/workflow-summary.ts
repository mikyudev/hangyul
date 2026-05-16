import type { CareRecordUploadResult } from "../../lib/records-api";
import type { ProgramUploadSnapshot, WorkflowPhotoUploadSnapshot } from "./workflow-cache";
import { derivedStatus, type SendPhotoSummary, type UploadRow } from "./workflow-row-utils";

export function getWorkflowRowSummary({
  rows,
  selectedId,
  photoUploadHistory,
}: {
  rows: UploadRow[];
  selectedId?: string;
  photoUploadHistory: WorkflowPhotoUploadSnapshot[];
}) {
  const selectedRow = rows.find((row) => row.id === selectedId);
  const normalCount = rows.filter((row) => derivedStatus(row) === "정상").length;
  const notableCount = rows.filter((row) => derivedStatus(row) === "특이사항").length;
  const errorCount = rows.filter((row) => row.status === "오류").length;
  const selectedCount = rows.filter((row) => row.selected).length;
  const sendableCount = rows.filter((row) => row.status !== "오류").length;
  const selectedSendRows = rows.filter((row) => row.selected && row.status !== "오류");
  const selectedRecipientNames = selectedSendRows.map((row) => row.name);
  const sendPhotoSummaries: SendPhotoSummary[] = photoUploadHistory.map((upload) => ({
    id: upload.id,
    programName: upload.programName,
    targetCount: upload.targetCount,
    photoCount: (upload.files ?? []).length || upload.photoCount,
  }));

  return {
    selectedRow,
    normalCount,
    notableCount,
    errorCount,
    selectedCount,
    sendableCount,
    selectedSendRows,
    selectedRecipientNames,
    sendPhotoSummaries,
  };
}

export function getWorkflowUploadReadiness({
  careRecordFileName,
  careRecordPrecheckResult,
  careRecordPrechecking,
  careRecordDuplicateConfirmed,
  programUploadResult,
  programUploading,
}: {
  careRecordFileName?: string;
  careRecordPrecheckResult: CareRecordUploadResult | null;
  careRecordPrechecking: boolean;
  careRecordDuplicateConfirmed: boolean;
  programUploadResult: ProgramUploadSnapshot | null;
  programUploading: boolean;
}) {
  const careRecordUploadReady = Boolean(
    careRecordFileName &&
      careRecordPrecheckResult &&
      !careRecordPrechecking &&
      (!careRecordPrecheckResult.requiresDecision || careRecordDuplicateConfirmed),
  );
  const uploadReady = Boolean(careRecordUploadReady && programUploadResult && !programUploading);

  return { careRecordUploadReady, uploadReady };
}
