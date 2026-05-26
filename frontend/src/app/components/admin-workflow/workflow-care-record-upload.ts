import type { ChangeEvent, Dispatch, DragEvent, SetStateAction } from "react";
import { listGuardians, listResidents } from "../../lib/management-api";
import {
  careRecordsDecision,
  uploadCareRecords,
  type CareRecordUploadResult,
} from "../../lib/records-api";
import type { ProgramUploadSnapshot, WorkflowResultCache, WorkflowStage } from "./workflow-cache";
import type { UploadRow } from "./workflow-row-utils";

export type DuplicateWarningState = {
  pendingFileName: string;
  targetPeriod: string;
  pendingUploadId: number | null;
} | null;

type PersistWorkflowCache = (overrides?: Partial<Omit<WorkflowResultCache, "version" | "savedAt">>) => void;

type WorkflowCareRecordUploadHandlersArgs = {
  careRecordFileName?: string;
  fileName?: string;
  careRecordPrechecking: boolean;
  careRecordPrecheckResult: CareRecordUploadResult | null;
  careRecordDuplicateConfirmed: boolean;
  duplicateWarning: DuplicateWarningState;
  programUploadResult: ProgramUploadSnapshot | null;
  clearPhotoUploads: () => void;
  closeCareRecordSse: () => void;
  persistWorkflowCache: PersistWorkflowCache;
  subscribeToSse: (uploadId: number) => void;
  selectedUploadDate: string;
  setActiveCareRecordUploadId: Dispatch<SetStateAction<number | null>>;
  setActivityFilter: Dispatch<SetStateAction<string>>;
  setCareRecordDuplicateConfirmed: Dispatch<SetStateAction<boolean>>;
  setCareRecordFileName: Dispatch<SetStateAction<string | undefined>>;
  setCareRecordPrechecking: Dispatch<SetStateAction<boolean>>;
  setCareRecordPrecheckResult: Dispatch<SetStateAction<CareRecordUploadResult | null>>;
  setDuplicateWarning: Dispatch<SetStateAction<DuplicateWarningState>>;
  setFileName: Dispatch<SetStateAction<string | undefined>>;
  setPage: Dispatch<SetStateAction<number>>;
  setProgramParticipantIds: Dispatch<SetStateAction<Set<number> | null>>;
  setProgramParticipantsLoading: Dispatch<SetStateAction<boolean>>;
  setProgramUploadError: Dispatch<SetStateAction<string | null>>;
  setProgress: Dispatch<SetStateAction<number>>;
  setRows: Dispatch<SetStateAction<UploadRow[]>>;
  setSelectedId: Dispatch<SetStateAction<string | undefined>>;
  setSetupRequiredOpen: Dispatch<SetStateAction<boolean>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
  setUploadError: Dispatch<SetStateAction<string | null>>;
};

export function createWorkflowCareRecordUploadHandlers({
  careRecordFileName,
  fileName,
  careRecordPrechecking,
  careRecordPrecheckResult,
  careRecordDuplicateConfirmed,
  duplicateWarning,
  programUploadResult,
  clearPhotoUploads,
  closeCareRecordSse,
  persistWorkflowCache,
  subscribeToSse,
  selectedUploadDate,
  setActiveCareRecordUploadId,
  setActivityFilter,
  setCareRecordDuplicateConfirmed,
  setCareRecordFileName,
  setCareRecordPrechecking,
  setCareRecordPrecheckResult,
  setDuplicateWarning,
  setFileName,
  setPage,
  setProgramParticipantIds,
  setProgramParticipantsLoading,
  setProgramUploadError,
  setProgress,
  setRows,
  setSelectedId,
  setSetupRequiredOpen,
  setStage,
  setUploadError,
}: WorkflowCareRecordUploadHandlersArgs) {
  const prepareCareRecordFile = async (file: File) => {
    if (!selectedUploadDate) {
      setUploadError("날짜를 먼저 선택한 뒤 업로드해 주세요.");
      return;
    }

    if (!/\.(xlsx|xls|pdf)$/i.test(file.name)) {
      setCareRecordFileName(undefined);
      setCareRecordPrecheckResult(null);
      setCareRecordDuplicateConfirmed(false);
      setActiveCareRecordUploadId(null);
      setDuplicateWarning(null);
      setUploadError("장기요양급여 제공기록지는 .xlsx, .xls, .pdf 파일만 업로드할 수 있습니다.");
      return;
    }

    setCareRecordFileName(file.name);
    setCareRecordPrechecking(true);
    setCareRecordPrecheckResult(null);
    setCareRecordDuplicateConfirmed(false);
    setActiveCareRecordUploadId(null);
    setDuplicateWarning(null);
    setUploadError(null);
    clearPhotoUploads();
    try {
      const [resResult, guaResult] = await Promise.all([listResidents(), listGuardians()]);
      if (resResult.totalCount === 0 || guaResult.totalCount === 0) {
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setCareRecordDuplicateConfirmed(false);
        setActiveCareRecordUploadId(null);
        setSetupRequiredOpen(true);
        return;
      }

      const result = await uploadCareRecords(file, selectedUploadDate);
      setCareRecordPrecheckResult(result);
      setActiveCareRecordUploadId(result.uploadId ?? null);
      persistWorkflowCache({
        stage: "idle",
        careRecordFileName: file.name,
        careRecordPrecheckResult: result,
        careRecordDuplicateConfirmed: false,
        careRecordUploadId: result.uploadId ?? null,
        lastPhotoUpload: null,
        photoUploadHistory: [],
      });
      if (result.requiresDecision && result.pendingUploadId != null) {
        setCareRecordPrecheckResult(result);
        setCareRecordDuplicateConfirmed(false);
        setDuplicateWarning({
          pendingFileName: file.name,
          targetPeriod: result.targetPeriod ?? "",
          pendingUploadId: result.pendingUploadId,
        });
        return;
      }

      if (result.uploadId == null) {
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setActiveCareRecordUploadId(null);
        setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
        return;
      }

      if (result.processed && result.matchedResidentCount === 0) {
        setCareRecordFileName(undefined);
        setCareRecordPrecheckResult(null);
        setActiveCareRecordUploadId(null);
        setUploadError(
          "제공기록지의 어르신 이름이 입소자 명단과 매칭되지 않아 발송 대상을 만들지 못했습니다. 입소자 명단과 제공기록지 이름을 확인해 주세요.",
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "돌봄기록 확인에 실패했습니다.";
      setCareRecordFileName(undefined);
      setCareRecordPrecheckResult(null);
      setCareRecordDuplicateConfirmed(false);
      setActiveCareRecordUploadId(null);
      setUploadError(msg);
    } finally {
      setCareRecordPrechecking(false);
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    if (careRecordPrechecking) return;
    void prepareCareRecordFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (careRecordPrechecking) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void prepareCareRecordFile(file);
    }
  };

  const startDuplicateUpload = async (pendingUploadId: number, pendingFileName: string) => {
    try {
      const [resResult, guaResult] = await Promise.all([listResidents(), listGuardians()]);
      if (resResult.totalCount === 0 || guaResult.totalCount === 0) {
        setSetupRequiredOpen(true);
        return;
      }
    } catch {
      // API 호출 실패 시 기존 업로드 흐름처럼 업로드를 계속 진행한다.
    }

    closeCareRecordSse();

    setFileName(pendingFileName);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    clearPhotoUploads();
    setUploadError(null);

    try {
      const result = await careRecordsDecision(pendingUploadId, "ACCEPT");
      if (result.uploadId == null) {
        setUploadError("업로드 처리 응답이 올바르지 않습니다. 다시 시도해 주세요.");
        setStage("idle");
        return;
      }
      if (result.processed && result.matchedResidentCount === 0) {
        setUploadError(
          "제공기록지의 이름이 입소자 명단과 매칭되지 않아 발송 대상을 만들지 못했습니다. 입소자 명단과 제공기록지 이름을 확인해 주세요.",
        );
        setStage("idle");
        return;
      }
      setActiveCareRecordUploadId(result.uploadId);
      persistWorkflowCache({
        stage: "loading",
        careRecordFileName: pendingFileName,
        careRecordPrecheckResult: result,
        careRecordDuplicateConfirmed: true,
        careRecordUploadId: result.uploadId,
        fileName: pendingFileName,
        progress: 8,
        lastPhotoUpload: null,
        photoUploadHistory: [],
      });
      subscribeToSse(result.uploadId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "업로드 처리 중 오류가 발생했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  const handleStartPreparedUpload = () => {
    const preparedCareRecordFileName = careRecordFileName ?? fileName;
    if (!preparedCareRecordFileName) {
      setUploadError("장기요양급여 제공기록지를 먼저 선택해 주세요.");
      return;
    }
    if (careRecordPrechecking) {
      setUploadError("돌봄기록 중복 확인이 끝난 뒤 다시 시도해 주세요.");
      return;
    }
    if (!careRecordPrecheckResult) {
      setUploadError("장기요양급여 제공기록지를 다시 선택해 중복 확인을 완료해 주세요.");
      return;
    }
    if (!programUploadResult) {
      setProgramUploadError("프로그램 등록 파일을 먼저 업로드해 주세요.");
      return;
    }
    if (careRecordPrecheckResult.requiresDecision) {
      if (!careRecordDuplicateConfirmed) {
        setDuplicateWarning({
          pendingFileName: preparedCareRecordFileName,
          targetPeriod: careRecordPrecheckResult.targetPeriod ?? "",
          pendingUploadId: careRecordPrecheckResult.pendingUploadId,
        });
        return;
      }
      if (careRecordPrecheckResult.pendingUploadId == null) {
        setUploadError("중복 확인 대기 정보를 찾을 수 없습니다. 파일을 다시 선택해 주세요.");
        return;
      }
      void startDuplicateUpload(careRecordPrecheckResult.pendingUploadId, preparedCareRecordFileName);
      return;
    }
    if (careRecordPrecheckResult.uploadId == null) {
      setUploadError("업로드 처리 응답이 올바르지 않습니다. 파일을 다시 선택해 주세요.");
      return;
    }
    setFileName(preparedCareRecordFileName);
    setStage("loading");
    setProgress(8);
    setRows([]);
    setSelectedId(undefined);
    setPage(1);
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
    clearPhotoUploads();
    setUploadError(null);
    setActiveCareRecordUploadId(careRecordPrecheckResult.uploadId);
    persistWorkflowCache({
      stage: "loading",
      careRecordFileName: preparedCareRecordFileName,
      careRecordUploadId: careRecordPrecheckResult.uploadId,
      fileName: preparedCareRecordFileName,
      progress: 8,
      lastPhotoUpload: null,
      photoUploadHistory: [],
    });
    subscribeToSse(careRecordPrecheckResult.uploadId);
  };

  const handleDuplicateCancel = () => {
    const pendingUploadId = duplicateWarning?.pendingUploadId;
    setDuplicateWarning(null);
    setCareRecordDuplicateConfirmed(false);
    setCareRecordPrecheckResult(null);
    setCareRecordFileName(undefined);
    setActiveCareRecordUploadId(null);
    setUploadError(null);
    if (pendingUploadId != null) {
      void careRecordsDecision(pendingUploadId, "REJECT").catch(() => undefined);
    }
  };

  const handleDuplicateConfirm = () => {
    if (!duplicateWarning) return;
    const confirmedPendingUploadId = duplicateWarning.pendingUploadId;
    const confirmedTargetPeriod = duplicateWarning.targetPeriod;
    setDuplicateWarning(null);

    if (confirmedPendingUploadId == null) {
      return;
    }

    setCareRecordDuplicateConfirmed(true);
    setCareRecordPrecheckResult((current) =>
      current ?? {
        uploadId: null,
        pendingUploadId: confirmedPendingUploadId,
        targetPeriod: confirmedTargetPeriod,
        duplicateDetected: true,
        processed: false,
        requiresDecision: true,
        decisionStatus: "PENDING",
        pendingTtlSeconds: null,
        totalSheets: 0,
        matchedResidentCount: 0,
        unmatchedResidentCount: 0,
        createdRawRecordCount: 0,
        createdRefinedRecordCount: 0,
        publishedItemCount: 0,
      },
    );
    setUploadError(null);
    persistWorkflowCache({
      stage: "idle",
      careRecordDuplicateConfirmed: true,
      careRecordUploadId: confirmedPendingUploadId,
    });
  };

  return {
    handleDrop,
    handleDuplicateCancel,
    handleDuplicateConfirm,
    handleInputChange,
    handleStartPreparedUpload,
    prepareCareRecordFile,
  };
}
