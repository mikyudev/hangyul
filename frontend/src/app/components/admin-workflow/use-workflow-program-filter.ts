import { useEffect, useMemo, type Dispatch, type SetStateAction } from "react";
import { getProgramDetail, type ProgramListItem } from "../../lib/records-api";
import type { SortDirection, SortField, WorkflowStage } from "./workflow-cache";
import { derivedStatus, type ProgramFilterOption, type ReviewStatus, type UploadRow } from "./workflow-row-utils";

type UseWorkflowProgramFilterArgs = {
  programs: ProgramListItem[];
  rows: UploadRow[];
  stage: WorkflowStage;
  activityFilter: string;
  programParticipantIds: Set<number> | null;
  sortField: SortField;
  sortDirection: SortDirection;
  setPhotoError: Dispatch<SetStateAction<string | null>>;
  setProgramParticipantIds: Dispatch<SetStateAction<Set<number> | null>>;
  setProgramParticipantsLoading: Dispatch<SetStateAction<boolean>>;
};

export function useWorkflowProgramFilter({
  programs,
  rows,
  stage,
  activityFilter,
  programParticipantIds,
  sortField,
  sortDirection,
  setPhotoError,
  setProgramParticipantIds,
  setProgramParticipantsLoading,
}: UseWorkflowProgramFilterArgs) {
  const activityOptions = useMemo<ProgramFilterOption[]>(() => {
    const nameCounts = programs.reduce((counts, program) => {
      const name = program.programName?.trim() || "이름 없는 프로그램";
      counts.set(name, (counts.get(name) ?? 0) + 1);
      return counts;
    }, new Map<string, number>());

    return [
      { value: "전체", label: "전체" },
      ...programs.map((program) => {
        const name = program.programName?.trim() || "이름 없는 프로그램";
        const hasDuplicateName = (nameCounts.get(name) ?? 0) > 1;
        const details = hasDuplicateName ? [program.targetDate, program.programGroup].filter(Boolean) : [];
        return {
          value: String(program.programId),
          label: details.length > 0 ? `${name} · ${details.join(" · ")}` : name,
        };
      }),
    ];
  }, [programs]);

  const selectedProgramId = useMemo(() => {
    if (activityFilter === "전체") return null;
    const programId = Number(activityFilter);
    if (!Number.isFinite(programId)) return null;
    return programs.some((program) => program.programId === programId) ? programId : null;
  }, [activityFilter, programs]);

  useEffect(() => {
    if (selectedProgramId === null) {
      setProgramParticipantIds(null);
      setProgramParticipantsLoading(false);
      return;
    }

    let cancelled = false;
    setProgramParticipantsLoading(true);
    setProgramParticipantIds(new Set());
    getProgramDetail(selectedProgramId)
      .then((detail) => {
        if (cancelled) return;
        const ids = new Set<number>();
        detail.participants.forEach((participant) => {
          if (participant.attended && participant.residentId != null) {
            ids.add(participant.residentId);
          }
        });
        setProgramParticipantIds(ids);
      })
      .catch(() => {
        if (cancelled) return;
        setProgramParticipantIds(new Set());
        setPhotoError("프로그램 참가자 정보를 불러오지 못했습니다. 다시 선택해 주세요.");
      })
      .finally(() => {
        if (!cancelled) setProgramParticipantsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProgramId, setPhotoError, setProgramParticipantIds, setProgramParticipantsLoading]);

  const filteredRows = useMemo(() => {
    if (stage !== "results") return [];

    const matched = rows.filter((row) => {
      if (programParticipantIds === null) return true;
      return programParticipantIds.has(row.residentId);
    });

    const statusOrder: Record<ReviewStatus, number> = { 특이사항: 0, 정상: 1, 오류: 2 };
    const getSortValue = (row: UploadRow) => {
      if (sortField === "name") return `${row.name} ${row.room}`;
      if (sortField === "status") return statusOrder[derivedStatus(row)];
      return row.updatedAt;
    };

    return matched.sort((a, b) => {
      const aValue = getSortValue(a);
      const bValue = getSortValue(b);
      const compared =
        typeof aValue === "number" && typeof bValue === "number"
          ? aValue - bValue
          : String(aValue).localeCompare(String(bValue), "ko");
      return sortDirection === "asc" ? compared : compared * -1;
    });
  }, [programParticipantIds, rows, sortDirection, sortField, stage]);

  return {
    activityOptions,
    selectedProgramId,
    filteredRows,
  };
}
