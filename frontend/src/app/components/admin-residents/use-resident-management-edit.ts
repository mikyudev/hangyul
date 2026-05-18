import { useState, type Dispatch, type SetStateAction } from "react";
import type { Guardian, Resident } from "./types";
import { isValidDateText, mapResident, toIsoDate } from "./resident-management-utils";
import { updateGuardian, updateResident } from "../../lib/management-api";

type UseResidentManagementEditArgs = {
  residents: Resident[];
  guardians: Guardian[];
  setResidents: Dispatch<SetStateAction<Resident[]>>;
  setGuardians: Dispatch<SetStateAction<Guardian[]>>;
  setLoadError: Dispatch<SetStateAction<string | null>>;
};

export function useResidentManagementEdit({
  residents,
  guardians,
  setResidents,
  setGuardians,
  setLoadError,
}: UseResidentManagementEditArgs) {
  const [editingResidentId, setEditingResidentId] = useState<string>();
  const [editingGuardianId, setEditingGuardianId] = useState<string>();
  const [editingResidentDraft, setEditingResidentDraft] = useState<Resident | null>(null);
  const [editingGuardianDraft, setEditingGuardianDraft] = useState<Guardian | null>(null);

  function handleEditResident(residentId?: string) {
    if (!residentId) {
      void handleSaveResidentEdit();
      return;
    }

    const target = residents.find((resident) => resident.id === residentId);
    if (!target) return;

    setLoadError(null);
    setEditingResidentId(residentId);
    setEditingResidentDraft({ ...target });
  }

  async function handleSaveResidentEdit() {
    if (!editingResidentId || !editingResidentDraft) return;

    const residentId = editingResidentId;
    const draft = editingResidentDraft;
    const name = draft.name.trim();
    const admittedAt = toIsoDate(draft.admissionDate);
    if (!name) {
      setLoadError("이름은 저장할 때 반드시 입력해 주세요.");
      return;
    }
    if (!admittedAt || !isValidDateText(draft.admissionDate)) {
      setLoadError("입소일을 YYYY.MM.DD 형식으로 입력해 주세요.");
      return;
    }
    if (draft.birthDate.trim() && !isValidDateText(draft.birthDate)) {
      setLoadError("생년월일은 YYYY.MM.DD 형식으로 입력해 주세요.");
      return;
    }

    const idNum = Number(residentId);
    if (!Number.isFinite(idNum)) return;

    try {
      const updated = await updateResident(idNum, {
        name,
        birthDate: toIsoDate(draft.birthDate),
        room: draft.room.trim() || null,
        admittedAt,
      });
      setResidents((current) =>
        current.map((resident) =>
          resident.id === residentId
            ? mapResident(updated, resident.guardianIds)
            : resident,
        ),
      );
      setEditingResidentId(undefined);
      setEditingResidentDraft(null);
      setLoadError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자 정보 수정 실패";
      setLoadError(msg);
    }
  }

  function handleResidentChange(residentId: string, patch: Partial<Resident>) {
    setLoadError(null);
    setEditingResidentDraft((current) =>
      current && current.id === residentId ? { ...current, ...patch } : current,
    );
  }

  function handleEditGuardian(guardianId?: string) {
    if (!guardianId) {
      void handleSaveGuardianEdit();
      return;
    }

    const target = guardians.find((guardian) => guardian.id === guardianId);
    if (!target) return;

    setLoadError(null);
    setEditingGuardianId(guardianId);
    setEditingGuardianDraft({ ...target });
  }

  async function handleSaveGuardianEdit() {
    if (!editingGuardianId || !editingGuardianDraft) return;

    const guardianId = editingGuardianId;
    const draft = editingGuardianDraft;
    const name = draft.name.trim();
    const phone = draft.phone.trim();
    if (!name) {
      setLoadError("이름은 저장할 때 반드시 입력해 주세요.");
      return;
    }
    if (!phone) {
      setLoadError("보호자 연락처를 입력해 주세요.");
      return;
    }

    const idNum = Number(guardianId);
    if (!Number.isFinite(idNum)) return;

    try {
      const updated = await updateGuardian(idNum, {
        name,
        phone,
      });
      setGuardians((current) =>
        current.map((guardian) =>
          guardian.id === guardianId
            ? { ...guardian, name: updated.name, phone: updated.phone }
            : guardian,
        ),
      );
      setEditingGuardianId(undefined);
      setEditingGuardianDraft(null);
      setLoadError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "보호자 정보 수정 실패";
      setLoadError(msg);
    }
  }

  function handleGuardianChange(guardianId: string, patch: Partial<Guardian>) {
    setLoadError(null);
    setEditingGuardianDraft((current) =>
      current && current.id === guardianId ? { ...current, ...patch } : current,
    );
  }

  return {
    editingResidentId,
    setEditingResidentId,
    editingGuardianId,
    setEditingGuardianId,
    editingResidentDraft,
    setEditingResidentDraft,
    editingGuardianDraft,
    setEditingGuardianDraft,
    handleEditResident,
    handleResidentChange,
    handleEditGuardian,
    handleGuardianChange,
  };
}
