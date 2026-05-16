import { useState, type Dispatch, type SetStateAction } from "react";
import type { Guardian, Resident } from "./types";
import { type DeleteTarget } from "./resident-management-utils";
import {
  deleteGuardian as apiDeleteGuardian,
  deleteResident as apiDeleteResident,
} from "../../lib/management-api";

type UseResidentManagementDeleteArgs = {
  residents: Resident[];
  guardians: Guardian[];
  setSelectedResidentIds: Dispatch<SetStateAction<string[]>>;
  editingResidentId: string | undefined;
  setEditingResidentId: Dispatch<SetStateAction<string | undefined>>;
  setEditingResidentDraft: Dispatch<SetStateAction<Resident | null>>;
  editingGuardianId: string | undefined;
  setEditingGuardianId: Dispatch<SetStateAction<string | undefined>>;
  setEditingGuardianDraft: Dispatch<SetStateAction<Guardian | null>>;
  loadAll: () => Promise<void>;
  setLoadError: Dispatch<SetStateAction<string | null>>;
};

export function useResidentManagementDelete({
  residents,
  guardians,
  setSelectedResidentIds,
  editingResidentId,
  setEditingResidentId,
  setEditingResidentDraft,
  editingGuardianId,
  setEditingGuardianId,
  setEditingGuardianDraft,
  loadAll,
  setLoadError,
}: UseResidentManagementDeleteArgs) {
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function handleDeleteResident(residentId: string) {
    const target = residents.find((resident) => resident.id === residentId);
    setDeleteTarget({
      kind: "resident",
      id: residentId,
      name: target?.name ?? "선택한 입소자",
    });
  }

  function handleDeleteGuardian(guardianId: string) {
    const target = guardians.find((guardian) => guardian.id === guardianId);
    setDeleteTarget({
      kind: "guardian",
      id: guardianId,
      name: target?.name ?? "선택한 보호자",
    });
  }

  function closeDeleteConfirm() {
    if (!deleteBusy) setDeleteTarget(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleteBusy) return;

    const idNum = Number(deleteTarget.id);
    if (!Number.isFinite(idNum)) {
      setDeleteTarget(null);
      return;
    }

    setDeleteBusy(true);
    try {
      if (deleteTarget.kind === "resident") {
        await apiDeleteResident(idNum);
        setSelectedResidentIds((current) => current.filter((id) => id !== deleteTarget.id));
        if (editingResidentId === deleteTarget.id) {
          setEditingResidentId(undefined);
          setEditingResidentDraft(null);
        }
      } else {
        await apiDeleteGuardian(idNum);
        if (editingGuardianId === deleteTarget.id) {
          setEditingGuardianId(undefined);
          setEditingGuardianDraft(null);
        }
      }

      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      const fallback =
        deleteTarget.kind === "resident"
          ? "입소자 삭제 중 오류가 발생했습니다."
          : "보호자 삭제 중 오류가 발생했습니다.";
      const msg = err instanceof Error ? err.message : fallback;
      setLoadError(msg);
    } finally {
      setDeleteBusy(false);
    }
  }

  return {
    deleteTarget,
    deleteBusy,
    handleDeleteResident,
    handleDeleteGuardian,
    handleConfirmDelete,
    closeDeleteConfirm,
  };
}
