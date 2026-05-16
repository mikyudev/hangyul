import { useState, type Dispatch, type SetStateAction } from "react";
import type { Guardian, Resident } from "./types";
import {
  emptyGuardianDraft,
  emptyResidentDraft,
  toIsoDate,
  type InnerTab,
  type ResidentModalMode,
} from "./resident-management-utils";
import { createGuardian, createResident } from "../../lib/management-api";

type UseResidentManagementCreateArgs = {
  residents: Resident[];
  selectedResident: Resident | undefined;
  setActiveTab: Dispatch<SetStateAction<InnerTab>>;
  setResidentPage: Dispatch<SetStateAction<number>>;
  setGuardianPage: Dispatch<SetStateAction<number>>;
  setSelectedResidentIds: Dispatch<SetStateAction<string[]>>;
  setLoadError: Dispatch<SetStateAction<string | null>>;
  loadAll: () => Promise<void>;
};

export function useResidentManagementCreate({
  residents,
  selectedResident,
  setActiveTab,
  setResidentPage,
  setGuardianPage,
  setSelectedResidentIds,
  setLoadError,
  loadAll,
}: UseResidentManagementCreateArgs) {
  const [modalMode, setModalMode] = useState<ResidentModalMode>(null);
  const [residentDraft, setResidentDraft] = useState(emptyResidentDraft);
  const [guardianDraft, setGuardianDraft] = useState(() => emptyGuardianDraft(""));

  function handleAddResident() {
    setResidentDraft(emptyResidentDraft());
    setModalMode("resident");
  }

  async function handleSubmitResident() {
    const admittedAt = toIsoDate(residentDraft.admissionDate);
    if (!admittedAt) {
      setLoadError("입소일을 YYYY.MM.DD 형식으로 입력해 주세요.");
      return;
    }

    try {
      const created = await createResident({
        name: residentDraft.name.trim(),
        birthDate: toIsoDate(residentDraft.birthDate),
        room: residentDraft.room.trim() || null,
        admittedAt,
      });
      setActiveTab("residents");
      setResidentPage(1);
      setModalMode(null);
      setSelectedResidentIds([String(created.residentId)]);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자 등록 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  function handleAddGuardian() {
    const linkedResident = selectedResident ?? residents[0];
    if (!linkedResident) return;

    setGuardianDraft(emptyGuardianDraft(linkedResident.id));
    setModalMode("guardian");
  }

  async function handleSubmitGuardian() {
    const linkedResident =
      residents.find((resident) => resident.id === guardianDraft.residentId) ??
      selectedResident ??
      residents[0];

    if (!linkedResident) {
      setLoadError("연결할 입소자를 먼저 등록해 주세요.");
      return;
    }

    const residentIdNum = Number(linkedResident.id);
    if (!Number.isFinite(residentIdNum)) return;

    try {
      await createGuardian({
        name: guardianDraft.name.trim(),
        phone: guardianDraft.phone.trim(),
        residentId: residentIdNum,
        relationship: guardianDraft.relation || null,
      });
      setActiveTab("guardians");
      setGuardianPage(1);
      setModalMode(null);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "보호자 등록 중 오류가 발생했습니다.";
      setLoadError(msg);
    }
  }

  function handleResidentDraftChange(patch: Partial<Omit<Resident, "id" | "guardianIds">>) {
    setResidentDraft((current) => ({ ...current, ...patch }));
  }

  function handleGuardianDraftChange(patch: Partial<Omit<Guardian, "id">>) {
    setGuardianDraft((current) => ({ ...current, ...patch }));
  }

  return {
    modalMode,
    setModalMode,
    residentDraft,
    guardianDraft,
    handleAddResident,
    handleSubmitResident,
    handleAddGuardian,
    handleSubmitGuardian,
    handleResidentDraftChange,
    handleGuardianDraftChange,
  };
}
