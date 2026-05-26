import { useEffect, useMemo, useRef, type Dispatch, type SetStateAction } from "react";
import { getDraftPreview, getDrafts, updateDraftText } from "../../lib/records-api";
import type { WorkflowStage } from "./workflow-cache";
import {
  buildNotablePatch,
  derivedStatus,
  mapDraftToRow,
  type SectionKey,
  type UploadRow,
} from "./workflow-row-utils";

type FetchDraftRestore = {
  activityFilter?: string;
  selectedId?: string;
  page?: number;
  uploadId?: number | null;
  targetDate?: string | null;
};

type UseWorkflowDraftReviewArgs = {
  careRecordUploadId: number | null;
  careRecordTargetDate: string | null;
  rows: UploadRow[];
  selectedId?: string;
  setActivityFilter: Dispatch<SetStateAction<string>>;
  setPage: Dispatch<SetStateAction<number>>;
  setProgramParticipantIds: Dispatch<SetStateAction<Set<number> | null>>;
  setProgramParticipantsLoading: Dispatch<SetStateAction<boolean>>;
  setRows: Dispatch<SetStateAction<UploadRow[]>>;
  setSelectedId: Dispatch<SetStateAction<string | undefined>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
  setUploadError: Dispatch<SetStateAction<string | null>>;
  onRestoreComplete: () => void;
};

function applyPreview(row: UploadRow, preview: Awaited<ReturnType<typeof getDraftPreview>>): UploadRow {
  return {
    ...row,
    sections: {
      health: {
        summary: preview.healthSummary ?? "",
        notable: preview.healthSpecial ?? "",
      },
      activity: {
        summary: preview.mealSummary ?? "",
        notable: preview.mealSpecial ?? "",
      },
    },
  };
}

export function useWorkflowDraftReview({
  careRecordUploadId,
  careRecordTargetDate,
  rows,
  selectedId,
  setActivityFilter,
  setPage,
  setProgramParticipantIds,
  setProgramParticipantsLoading,
  setRows,
  setSelectedId,
  setStage,
  setUploadError,
  onRestoreComplete,
}: UseWorkflowDraftReviewArgs) {
  const draftSaveTimers = useRef<Record<string, number>>({});
  const pendingDraftSaves = useRef<Record<string, { draftId: number; payload: string }>>({});
  const loadedDraftIds = useRef<Set<string>>(new Set());
  const previewBatchToken = useRef(0);

  useEffect(() => {
    return () => {
      previewBatchToken.current += 1;
      for (const [residentId, timer] of Object.entries(draftSaveTimers.current)) {
        window.clearTimeout(timer);
        const pending = pendingDraftSaves.current[residentId];
        if (pending) {
          void updateDraftText(pending.draftId, pending.payload);
          delete pendingDraftSaves.current[residentId];
        }
      }
      draftSaveTimers.current = {};
    };
  }, []);

  const loadPreviewForRow = (id: string, draftId: number) => {
    if (loadedDraftIds.current.has(id)) return;
    loadedDraftIds.current.add(id);
    void getDraftPreview(draftId)
      .then((preview) => {
        setRows((current) => current.map((row) => (row.id === id ? applyPreview(row, preview) : row)));
      })
      .catch(() => {
        loadedDraftIds.current.delete(id);
      });
  };

  const hydrateDraftPreviewsInBackground = (
    targets: Array<{ id: string; draftId: number }>,
    batchToken: number,
  ) => {
    if (targets.length === 0) return;

    const workerCount = Math.min(4, targets.length);
    let cursor = 0;

    const worker = async () => {
      while (cursor < targets.length) {
        if (previewBatchToken.current !== batchToken) return;
        const target = targets[cursor++];
        if (loadedDraftIds.current.has(target.id)) {
          continue;
        }
        loadedDraftIds.current.add(target.id);

        try {
          const preview = await getDraftPreview(target.draftId);
          if (previewBatchToken.current !== batchToken) return;
          setRows((current) => current.map((row) => (row.id === target.id ? applyPreview(row, preview) : row)));
        } catch {
          loadedDraftIds.current.delete(target.id);
        }
      }
    };

    void Promise.all(Array.from({ length: workerCount }, () => worker()));
  };

  const fetchDraftsAndSetRows = async (restore?: FetchDraftRestore) => {
    previewBatchToken.current += 1;
    const currentBatchToken = previewBatchToken.current;
    try {
      setActivityFilter(restore?.activityFilter ?? "전체");
      setProgramParticipantIds(null);
      setProgramParticipantsLoading(false);
      setPage(restore?.page ?? 1);
      const { drafts } = await getDrafts({
        uploadId: restore?.uploadId ?? careRecordUploadId,
        targetDate: restore?.targetDate ?? careRecordTargetDate,
      });
      loadedDraftIds.current.clear();

      const initialRows = drafts.map(mapDraftToRow);
      setRows(initialRows);

      const firstReal = initialRows.find((row) => derivedStatus(row) === "특이사항");
      const autoSelected = firstReal ?? initialRows[0];
      const restoredSelected = restore?.selectedId
        ? initialRows.find((row) => row.id === restore.selectedId)
        : null;
      const selectedRowId = restoredSelected?.id ?? autoSelected?.id;
      setSelectedId(selectedRowId);
      onRestoreComplete();
      setStage("results");

      const selectedRow = selectedRowId
        ? initialRows.find((row) => row.id === selectedRowId)
        : undefined;
      if (selectedRow?.draftId) {
        loadPreviewForRow(selectedRow.id, selectedRow.draftId);
      }

      const hydrationTargets = initialRows
        .filter((row) => row.id !== selectedRowId)
        .map((row) => ({ id: row.id, draftId: row.draftId }));
      hydrateDraftPreviewsInBackground(hydrationTargets, currentBatchToken);
    } catch (err) {
      onRestoreComplete();
      const msg = err instanceof Error ? err.message : "초안 목록을 불러오지 못했습니다.";
      setUploadError(msg);
      setStage("idle");
    }
  };

  const updateRowSection = (
    residentId: string,
    key: SectionKey,
    field: "summary" | "notable",
    value: string,
  ) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== residentId) return row;
        const section = row.sections[key];
        return {
          ...row,
          sections: {
            ...row.sections,
            [key]: { ...section, [field]: value },
          },
        };
      }),
    );

    if (field === "notable") {
      const row = rows.find((item) => item.id === residentId);
      if (row?.draftId) {
        const payload = buildNotablePatch(key, value);
        window.clearTimeout(draftSaveTimers.current[residentId]);
        pendingDraftSaves.current[residentId] = { draftId: row.draftId, payload };
        draftSaveTimers.current[residentId] = window.setTimeout(() => {
          const pending = pendingDraftSaves.current[residentId];
          if (!pending) return;
          delete pendingDraftSaves.current[residentId];
          delete draftSaveTimers.current[residentId];
          void updateDraftText(pending.draftId, pending.payload);
        }, 800);
      }
    }
  };

  const selectRow = (id: string) => {
    setSelectedId(id);
    const row = rows.find((item) => item.id === id);
    if (row?.draftId) {
      loadPreviewForRow(id, row.draftId);
    }
  };

  const notableIds = useMemo(
    () => rows.filter((row) => derivedStatus(row) === "특이사항").map((row) => row.id),
    [rows],
  );
  const totalNotable = notableIds.length;
  const currentNotableIdx = selectedId ? notableIds.indexOf(selectedId) : -1;
  const notablePosition = currentNotableIdx >= 0 ? currentNotableIdx + 1 : 0;

  const goToPrevNotable = () => {
    if (totalNotable === 0) return;
    const base = currentNotableIdx >= 0 ? currentNotableIdx : 0;
    const prev = base > 0 ? base - 1 : totalNotable - 1;
    setSelectedId(notableIds[prev]);
  };

  const goToNextNotable = () => {
    if (totalNotable === 0) return;
    const base = currentNotableIdx >= 0 ? currentNotableIdx : -1;
    const next = base < totalNotable - 1 ? base + 1 : 0;
    setSelectedId(notableIds[next]);
  };

  return {
    fetchDraftsAndSetRows,
    goToNextNotable,
    goToPrevNotable,
    notablePosition,
    selectRow,
    totalNotable,
    updateRowSection,
  };
}
