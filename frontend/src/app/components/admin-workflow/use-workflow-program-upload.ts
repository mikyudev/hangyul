import { useCallback, useEffect, useRef, useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import {
  listPrograms,
  programUploadDecision,
  uploadPrograms,
  type ProgramListItem,
  type ProgramUploadResult,
} from "../../lib/records-api";
import type { ProgramUploadSnapshot, WorkflowStage } from "./workflow-cache";

type ProgramDuplicateWarning = {
  pendingFileName: string;
  targetPeriod: string;
  overlappingDates: string[];
  pendingUploadId: number | null;
};

type UseWorkflowProgramUploadArgs = {
  stage: WorkflowStage;
  selectedUploadDate: string;
  setActivityFilter: Dispatch<SetStateAction<string>>;
  setProgramParticipantIds: Dispatch<SetStateAction<Set<number> | null>>;
  setProgramParticipantsLoading: Dispatch<SetStateAction<boolean>>;
};

export function useWorkflowProgramUpload({
  stage,
  selectedUploadDate,
  setActivityFilter,
  setProgramParticipantIds,
  setProgramParticipantsLoading,
}: UseWorkflowProgramUploadArgs) {
  const programUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [programs, setPrograms] = useState<ProgramListItem[]>([]);
  const [uploadedProgramDates, setUploadedProgramDates] = useState<string[]>([]);
  const [programUploading, setProgramUploading] = useState(false);
  const [programUploadError, setProgramUploadError] = useState<string | null>(null);
  const [programFileName, setProgramFileName] = useState<string>();
  const [programUploadResult, setProgramUploadResult] = useState<ProgramUploadSnapshot | null>(null);
  const [programDuplicateWarning, setProgramDuplicateWarning] = useState<ProgramDuplicateWarning | null>(null);

  const resetProgramSelectionState = useCallback(() => {
    setActivityFilter("전체");
    setProgramParticipantIds(null);
    setProgramParticipantsLoading(false);
  }, [setActivityFilter, setProgramParticipantIds, setProgramParticipantsLoading]);

  const refreshPrograms = useCallback(async (targetDates = uploadedProgramDates) => {
    const dates = Array.from(new Set(targetDates)).sort();
    if (dates.length === 0) {
      setPrograms([]);
      return;
    }

    const targetDateSet = new Set(dates);
    try {
      const result = await listPrograms({ from: dates[0], to: dates[dates.length - 1] });
      setPrograms(result.programs.filter((program) => targetDateSet.has(program.targetDate)));
    } catch {
      setPrograms([]);
    }
  }, [uploadedProgramDates]);

  const completeProgramUpload = useCallback(
    async (result: ProgramUploadResult) => {
      const targetDates = result.targetDates ?? [];
      setProgramUploadResult({
        createdCount: result.createdProgramCount,
        matched: result.matchedParticipantCount,
        unmatched: result.unmatchedParticipantCount,
      });
      setUploadedProgramDates(targetDates);
      resetProgramSelectionState();
      setProgramUploadError(null);
      await refreshPrograms(targetDates);
    },
    [refreshPrograms, resetProgramSelectionState],
  );

  useEffect(() => {
    if (stage !== "results") return;
    void refreshPrograms(uploadedProgramDates);
  }, [stage, uploadedProgramDates, refreshPrograms]);

  const restoreProgramUpload = useCallback(
    (fileName: string | undefined, uploadResult: ProgramUploadSnapshot | null, dates: string[]) => {
      setProgramFileName(fileName);
      setProgramUploadResult(uploadResult);
      setUploadedProgramDates(dates);
      void refreshPrograms(dates);
    },
    [refreshPrograms],
  );

  const resetProgramUpload = useCallback(() => {
    setProgramFileName(undefined);
    setProgramUploadResult(null);
    setProgramUploadError(null);
    setProgramUploading(false);
    setProgramDuplicateWarning(null);
    setUploadedProgramDates([]);
    setPrograms([]);
    resetProgramSelectionState();
  }, [resetProgramSelectionState]);

  const uploadProgramFile = useCallback(
    async (file: File) => {
      if (!selectedUploadDate) {
        setProgramUploadError("날짜를 먼저 선택한 뒤 업로드해 주세요.");
        return;
      }

      if (!/\.(xlsx|xls)$/i.test(file.name)) {
        setProgramFileName(file.name);
        setProgramUploadResult(null);
        setUploadedProgramDates([]);
        setPrograms([]);
        resetProgramSelectionState();
        setProgramDuplicateWarning(null);
        setProgramUploadError("프로그램 등록 파일은 .xlsx 또는 .xls 파일만 업로드할 수 있습니다.");
        return;
      }

      setProgramFileName(file.name);
      setProgramUploading(true);
      setProgramUploadError(null);
      setProgramUploadResult(null);
      setUploadedProgramDates([]);
      setPrograms([]);
      resetProgramSelectionState();
      setProgramDuplicateWarning(null);
      try {
        const result = await uploadPrograms(file, selectedUploadDate);
        if (result.requiresDecision) {
          setProgramDuplicateWarning({
            pendingFileName: file.name,
            targetPeriod: result.targetPeriod,
            overlappingDates: result.overlappingDates,
            pendingUploadId: result.pendingUploadId,
          });
          return;
        }
        if (!result.processed) {
          setProgramUploadError("업로드 처리가 완료되지 않았습니다.");
        } else {
          await completeProgramUpload(result);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "프로그램 업로드에 실패했습니다.";
        setProgramUploadError(msg);
      } finally {
        setProgramUploading(false);
      }
    },
    [completeProgramUpload, resetProgramSelectionState, selectedUploadDate],
  );

  const handleProgramFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      await uploadProgramFile(file);
    },
    [uploadProgramFile],
  );

  const handleProgramDuplicateConfirm = useCallback(async () => {
    if (!programDuplicateWarning) return;
    const { pendingUploadId, pendingFileName } = programDuplicateWarning;
    setProgramDuplicateWarning(null);

    if (pendingUploadId === null) {
      setProgramUploadError("중복 처리 대기 정보를 찾을 수 없습니다. 파일을 다시 선택해 주세요.");
      return;
    }

    setProgramFileName(pendingFileName);
    setProgramUploading(true);
    setProgramUploadError(null);
    setProgramUploadResult(null);
    setUploadedProgramDates([]);
    setPrograms([]);
    resetProgramSelectionState();

    try {
      const result = await programUploadDecision(pendingUploadId, "ACCEPT");
      if (!result.processed) {
        setProgramUploadError("프로그램 중복 업로드 처리가 완료되지 않았습니다.");
        return;
      }
      await completeProgramUpload(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "프로그램 중복 처리에 실패했습니다.";
      setProgramUploadError(msg);
    } finally {
      setProgramUploading(false);
    }
  }, [completeProgramUpload, programDuplicateWarning, resetProgramSelectionState]);

  const cancelProgramDuplicateWarning = useCallback(() => {
    setProgramDuplicateWarning(null);
    setProgramFileName(undefined);
  }, []);

  return {
    programs,
    uploadedProgramDates,
    programUploading,
    programUploadError,
    setProgramUploadError,
    programFileName,
    programUploadResult,
    programUploadInputRef,
    programDuplicateWarning,
    refreshPrograms,
    restoreProgramUpload,
    resetProgramUpload,
    uploadProgramFile,
    handleProgramFileChange,
    handleProgramDuplicateConfirm,
    cancelProgramDuplicateWarning,
  };
}
