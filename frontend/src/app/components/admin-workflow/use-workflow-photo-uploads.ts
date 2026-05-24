import { useCallback, useState, type ChangeEvent } from "react";
import { deleteProgramPhoto, uploadProgramPhotos, type ProgramListItem } from "../../lib/records-api";
import type { WorkflowPhotoUploadSnapshot } from "./workflow-cache";
import type { ProgramFilterOption } from "./workflow-row-utils";

type BulkPhotoUploadContext = {
  selectedProgramId: number | null;
  programParticipantsLoading: boolean;
  targetCount: number;
  programs: ProgramListItem[];
  activityOptions: ProgramFilterOption[];
};

export function useWorkflowPhotoUploads() {
  const [lastPhotoUpload, setLastPhotoUpload] = useState<WorkflowPhotoUploadSnapshot | null>(null);
  const [photoUploadHistory, setPhotoUploadHistory] = useState<WorkflowPhotoUploadSnapshot[]>([]);
  const [photoHistoryOpen, setPhotoHistoryOpen] = useState(false);
  const [expandedPhotoUploadIds, setExpandedPhotoUploadIds] = useState<Set<string>>(() => new Set());
  const [photoDeletingIds, setPhotoDeletingIds] = useState<Set<string>>(() => new Set());
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const restorePhotoUploads = useCallback(
    (lastUpload: WorkflowPhotoUploadSnapshot | null, history: WorkflowPhotoUploadSnapshot[]) => {
      setLastPhotoUpload(lastUpload);
      setPhotoUploadHistory(history);
      setPhotoHistoryOpen(history.length > 0);
      setExpandedPhotoUploadIds(new Set());
      setPhotoDeletingIds(new Set());
      setPhotoUploading(false);
      setPhotoError(null);
    },
    [],
  );

  const clearPhotoUploads = useCallback(() => {
    setLastPhotoUpload(null);
    setPhotoUploadHistory([]);
    setPhotoHistoryOpen(false);
    setExpandedPhotoUploadIds(new Set());
    setPhotoDeletingIds(new Set());
    setPhotoUploading(false);
    setPhotoError(null);
  }, []);

  const togglePhotoHistory = useCallback(() => {
    setPhotoHistoryOpen((current) => !current);
  }, []);

  const togglePhotoUpload = useCallback((uploadId: string) => {
    setExpandedPhotoUploadIds((current) => {
      const next = new Set(current);
      if (next.has(uploadId)) {
        next.delete(uploadId);
      } else {
        next.add(uploadId);
      }
      return next;
    });
  }, []);

  const deletePhotoFile = useCallback(
    async (uploadId: string, fileId: string) => {
      const upload = photoUploadHistory.find((item) => item.id === uploadId);
      const file = (upload?.files ?? []).find((item) => item.id === fileId);
      if (!upload || !file) return;

      const deletingKey = `${uploadId}:${fileId}`;
      setPhotoDeletingIds((current) => new Set(current).add(deletingKey));
      setPhotoError(null);

      try {
        if (typeof file.photoId === "number") {
          await deleteProgramPhoto(upload.programId, file.photoId);
        }

        setPhotoUploadHistory((current) => {
          const next = current
            .map((item) => {
              if (item.id !== uploadId) return item;
              const files = (item.files ?? []).filter((photoFile) => photoFile.id !== fileId);
              if (files.length === 0) return null;
              return {
                ...item,
                files,
                photoCount: files.length,
              } satisfies WorkflowPhotoUploadSnapshot;
            })
            .filter((item): item is WorkflowPhotoUploadSnapshot => Boolean(item));

          setLastPhotoUpload((lastUpload) => {
            if (!lastUpload) return null;
            return next.find((item) => item.id === lastUpload.id) ?? next.at(-1) ?? null;
          });
          setExpandedPhotoUploadIds((currentOpen) => {
            const nextOpen = new Set(currentOpen);
            if (!next.some((item) => item.id === uploadId)) {
              nextOpen.delete(uploadId);
            }
            return nextOpen;
          });
          if (next.length === 0) {
            setPhotoHistoryOpen(false);
          }
          return next;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "첨부 사진 삭제에 실패했습니다.";
        setPhotoError(msg);
      } finally {
        setPhotoDeletingIds((current) => {
          const next = new Set(current);
          next.delete(deletingKey);
          return next;
        });
      }
    },
    [photoUploadHistory],
  );

  const deletePhotoUpload = useCallback(
    async (uploadId: string) => {
      const upload = photoUploadHistory.find((item) => item.id === uploadId);
      const files = upload?.files ?? [];
      if (!upload || files.length === 0) return;

      const deletingKeys = files.map((file) => `${uploadId}:${file.id}`);
      setPhotoDeletingIds((current) => {
        const next = new Set(current);
        deletingKeys.forEach((key) => next.add(key));
        return next;
      });
      setPhotoError(null);

      try {
        await Promise.all(
          files.flatMap((file) =>
            typeof file.photoId === "number" ? [deleteProgramPhoto(upload.programId, file.photoId)] : [],
          ),
        );

        setPhotoUploadHistory((current) => {
          const next = current.filter((item) => item.id !== uploadId);
          setLastPhotoUpload((lastUpload) => {
            if (!lastUpload) return null;
            return next.find((item) => item.id === lastUpload.id) ?? next.at(-1) ?? null;
          });
          setExpandedPhotoUploadIds((currentOpen) => {
            const nextOpen = new Set(currentOpen);
            nextOpen.delete(uploadId);
            return nextOpen;
          });
          if (next.length === 0) {
            setPhotoHistoryOpen(false);
          }
          return next;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "첨부 사진 전체 삭제에 실패했습니다.";
        setPhotoError(msg);
      } finally {
        setPhotoDeletingIds((current) => {
          const next = new Set(current);
          deletingKeys.forEach((key) => next.delete(key));
          return next;
        });
      }
    },
    [photoUploadHistory],
  );

  const handleBulkPhotoChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>, context: BulkPhotoUploadContext) => {
      const { selectedProgramId, programParticipantsLoading, targetCount, programs, activityOptions } = context;
      const files = event.target.files;
      if (!files || files.length === 0) return;
      if (selectedProgramId === null) {
        setPhotoError("먼저 상단 필터에서 프로그램을 선택해 주세요.");
        event.target.value = "";
        return;
      }
      if (programParticipantsLoading) {
        setPhotoError("프로그램 참가자 정보를 확인하는 중입니다. 잠시 후 다시 시도해 주세요.");
        event.target.value = "";
        return;
      }
      if (targetCount === 0) {
        event.target.value = "";
        return;
      }

      const fileArray = Array.from(files);
      setPhotoUploading(true);
      setPhotoError(null);
      try {
        const selectedProgram = programs.find((program) => program.programId === selectedProgramId);
        const programLabel =
          activityOptions.find((option) => option.value === String(selectedProgramId))?.label ??
          selectedProgram?.programName?.trim() ??
          "선택한 프로그램";
        const uploadedAt = new Date().toISOString();
        const uploadId = `photo-upload-${selectedProgramId}-${Date.now()}`;
        const uploadedFiles: WorkflowPhotoUploadSnapshot["files"] = [];
        const failedFiles: string[] = [];

        for (const [index, file] of fileArray.entries()) {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 45000);
          try {
            const result = await uploadProgramPhotos(selectedProgramId, [file], { signal: controller.signal });
            const uploadedPhoto = result.photos[0];
            uploadedFiles.push({
              id:
                typeof uploadedPhoto?.photoId === "number"
                  ? `photo-${uploadedPhoto.photoId}`
                  : `photo-${selectedProgramId}-${Date.now()}-${index}`,
              fileName: file.name,
              photoId: uploadedPhoto?.photoId,
              photoUrl: uploadedPhoto?.photoUrl,
              uploadedAt: uploadedPhoto?.uploadedAt ?? uploadedAt,
            });
          } catch {
            failedFiles.push(file.name);
          } finally {
            window.clearTimeout(timeoutId);
          }
        }

        if (uploadedFiles.length > 0) {
          const uploadSnapshot: WorkflowPhotoUploadSnapshot = {
            id: uploadId,
            programId: selectedProgramId,
            programName: programLabel,
            photoCount: uploadedFiles.length,
            targetCount,
            uploadedAt,
            files: uploadedFiles,
          };
          setLastPhotoUpload(uploadSnapshot);
          setPhotoUploadHistory((current) => [...current, uploadSnapshot]);
          setPhotoHistoryOpen(true);
          setExpandedPhotoUploadIds((current) => new Set(current).add(uploadSnapshot.id));
        }

        if (failedFiles.length > 0) {
          const previewNames = failedFiles.slice(0, 2).join(", ");
          const suffix = failedFiles.length > 2 ? ` 외 ${failedFiles.length - 2}개` : "";
          setPhotoError(`사진 ${failedFiles.length}장을 첨부하지 못했습니다. ${previewNames}${suffix}`);
        }

        if (uploadedFiles.length === 0 && failedFiles.length > 0) {
          throw new Error("사진 업로드에 실패했습니다.");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "사진 업로드에 실패했습니다.";
        setPhotoError(msg);
      } finally {
        setPhotoUploading(false);
        event.target.value = "";
      }
    },
    [],
  );

  return {
    lastPhotoUpload,
    photoUploadHistory,
    photoHistoryOpen,
    expandedPhotoUploadIds,
    photoDeletingIds,
    photoUploading,
    photoError,
    setPhotoError,
    clearPhotoUploads,
    restorePhotoUploads,
    togglePhotoHistory,
    togglePhotoUpload,
    deletePhotoFile,
    deletePhotoUpload,
    handleBulkPhotoChange,
  };
}
