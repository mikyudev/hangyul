import { useEffect, useMemo, useState } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import type { Guardian, Resident } from "./types";
import { GuardianFilters, ResidentFilters } from "./resident-management-filters";
import { GuardianSheet, ResidentSheet } from "./resident-management-sheets";
import { PageToolbar, SearchField, SelectField } from "./resident-management-ui";
import {
  compareText,
  dateInputPattern,
  dateValue,
  emptyGuardianDraft,
  emptyResidentDraft,
  getAge,
  isValidDateText,
  mapGuardian,
  mapResident,
  pageSize,
  toIsoDate,
  type DeleteTarget,
  type GuardianConsentToggleValue,
  type GuardianCountFilter,
  type GuardianSortKey,
  type GuardianStatusFilter,
  type InnerTab,
  type ResidentModalMode,
  type ResidentSortKey,
  type SortDirection,
} from "./resident-management-utils";
import {
  createGuardian,
  createResident,
  deleteGuardian as apiDeleteGuardian,
  deleteResident as apiDeleteResident,
  getResidentDetail,
  listGuardians,
  listResidents,
  updateGuardian,
  updateGuardianConsent,
  updateResident,
  type ConsentStatus,
  type ResidentGuardianSummary,
} from "../../lib/management-api";
function ResidentModal({
  draft,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Resident, "id" | "guardianIds">;
  onChange: (patch: Partial<Omit<Resident, "id" | "guardianIds">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit =
    draft.name.trim().length > 0 &&
    draft.room.trim().length > 0 &&
    isValidDateText(draft.birthDate) &&
    isValidDateText(draft.admissionDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>입소자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            이름
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            층
            <input value={draft.floor} onChange={(event) => onChange({ floor: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            호실
            <input value={draft.room} onChange={(event) => onChange({ room: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            생년월일
            <input value={draft.birthDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ birthDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.birthDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            입소일
            <input value={draft.admissionDate} pattern={dateInputPattern} title="YYYY.MM.DD 형식" onChange={(event) => onChange({ admissionDate: event.target.value })} className={`h-10 border px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91] ${isValidDateText(draft.admissionDate) ? "border-[#CAD3DF]" : "border-[#B44B4B] bg-[#FFF7F7]"}`} />
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

function GuardianModal({
  draft,
  residents,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: Omit<Guardian, "id">;
  residents: Resident[];
  onChange: (patch: Partial<Omit<Guardian, "id">>) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const canSubmit = draft.name.trim().length > 0 && draft.phone.trim().length > 0 && draft.residentId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="w-full max-w-[520px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <h2 className="text-[18px] text-[#172033]" style={{ fontWeight: 780 }}>보호자 추가</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5]" aria-label="닫기">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <label className="grid gap-1 text-[12px] text-[#596371]">
            보호자명
            <input value={draft.name} onChange={(event) => onChange({ name: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            관계
            <input value={draft.relation} onChange={(event) => onChange({ relation: event.target.value })} className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]" />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연락처
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(event) => onChange({ phone: event.target.value })}
              className="h-10 border border-[#CAD3DF] px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]"
            />
          </label>
          <label className="grid gap-1 text-[12px] text-[#596371]">
            연결 입소자
            <select value={draft.residentId} onChange={(event) => onChange({ residentId: event.target.value })} className="h-10 border border-[#CAD3DF] bg-white px-3 text-[14px] text-[#172033] outline-none focus:border-[#586A91]">
              {residents.map((resident) => (
                <option key={resident.id} value={resident.id}>{resident.name} · {resident.floor} {resident.room}</option>
              ))}
            </select>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button type="button" onClick={onClose} className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866]">취소</button>
          <button type="submit" disabled={!canSubmit} className="h-10 bg-[#263247] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:bg-[#A8B1BF]" style={{ fontWeight: 760 }}>추가</button>
        </footer>
      </form>
    </div>
  );
}

function DeleteConfirmModal({
  target,
  busy,
  onClose,
  onConfirm,
}: {
  target: DeleteTarget;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const subjectLabel = target.kind === "resident" ? "입소자" : "보호자";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <section
        className="w-full max-w-[480px] border border-[#D8DEE8] bg-white shadow-[0_32px_80px_-36px_rgba(20,35,58,0.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <div className="flex items-center gap-2 text-[#9F3A3A]">
            <Trash2 className="h-5 w-5" />
            <h2 id="delete-confirm-title" className="text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
              정말 삭제하시겠습니까?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex h-8 w-8 items-center justify-center text-[#596371] hover:bg-[#EEF1F5] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="space-y-3 px-5 py-5 text-[14px] leading-relaxed text-[#4B5563]">
          <p>
            <span className="text-[#172033]" style={{ fontWeight: 760 }}>{target.name}</span>
            {` ${subjectLabel} 정보를 삭제합니다.`}
          </p>
          <div className="border border-[#F0D1D1] bg-[#FFF8F8] px-3.5 py-3 text-[13px] text-[#5C3131]">
            삭제 후에는 목록에서 바로 사라지며, 필요한 경우 다시 등록해야 합니다.
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] disabled:cursor-not-allowed disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 border border-[#B44B4B] bg-[#B44B4B] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-70"
            style={{ fontWeight: 760 }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            삭제
          </button>
        </footer>
      </section>
    </div>
  );
}

export function ResidentManagementView() {
  const [activeTab, setActiveTab] = useState<InnerTab>("residents");
  const [residents, setResidents] = useState<Resident[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedResidentIds, setSelectedResidentIds] = useState<string[]>([]);
  const [floorFilter, setFloorFilter] = useState("전체");
  const [guardianCountFilter, setGuardianCountFilter] =
    useState<GuardianCountFilter>("전체");
  const [residentSearch, setResidentSearch] = useState("");
  const [residentSortKey, setResidentSortKey] =
    useState<ResidentSortKey>("admissionDate");
  const [residentSortDirection, setResidentSortDirection] =
    useState<SortDirection>("desc");
  const [guardianSearch, setGuardianSearch] = useState("");
  const [guardianStatusFilter, setGuardianStatusFilter] =
    useState<GuardianStatusFilter>("전체");
  const [guardianFloorFilter, setGuardianFloorFilter] = useState("전체");
  const [guardianSortKey, setGuardianSortKey] =
    useState<GuardianSortKey>("name");
  const [guardianSortDirection, setGuardianSortDirection] =
    useState<SortDirection>("asc");
  const [residentPage, setResidentPage] = useState(1);
  const [guardianPage, setGuardianPage] = useState(1);
  const [residentDeleteMode, setResidentDeleteMode] = useState(false);
  const [guardianDeleteMode, setGuardianDeleteMode] = useState(false);
  const [editingResidentId, setEditingResidentId] = useState<string>();
  const [editingGuardianId, setEditingGuardianId] = useState<string>();
  const [editingResidentDraft, setEditingResidentDraft] = useState<Resident | null>(null);
  const [editingGuardianDraft, setEditingGuardianDraft] = useState<Guardian | null>(null);
  const [modalMode, setModalMode] = useState<ResidentModalMode>(null);
  const [residentDraft, setResidentDraft] = useState(emptyResidentDraft);
  const [guardianDraft, setGuardianDraft] = useState(() => emptyGuardianDraft(""));
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // ─── 백엔드 데이터 로드 ───────────────────────────────────────────────────
  const loadAll = async () => {
    setLoadError(null);
    try {
      const [residentsResult, guardiansResult] = await Promise.all([
        listResidents(),
        listGuardians(),
      ]);

      // 각 입소자의 detail을 병렬로 가져와 보호자-입소자 연결 정보 확보
      const residentDetails = await Promise.all(
        residentsResult.residents.map((r) =>
          getResidentDetail(r.residentId).catch(() => null),
        ),
      );

      // 입소자별 보호자 링크 맵
      const residentLinks = new Map<number, ResidentGuardianSummary[]>();
      for (const detail of residentDetails) {
        if (detail) residentLinks.set(detail.residentId, detail.guardians);
      }
      // 보호자 → (첫 번째로 발견된) 입소자/관계/동의상태 맵
      const guardianResidentMap = new Map<
        number,
        { residentId: number; relationship: string | null; consentStatus: ConsentStatus }
      >();
      for (const [residentId, links] of residentLinks) {
        for (const link of links) {
          if (!guardianResidentMap.has(link.guardianId)) {
            guardianResidentMap.set(link.guardianId, {
              residentId,
              relationship: link.relationship,
              consentStatus: link.consentStatus ?? "PENDING",
            });
          }
        }
      }

      const mappedResidents: Resident[] = residentsResult.residents.map((r) => {
        const links = residentLinks.get(r.residentId) ?? [];
        const guardianIds = links.map((g) => String(g.guardianId));
        return mapResident(r, guardianIds);
      });

      const mappedGuardians: Guardian[] = guardiansResult.guardians.map((g) => {
        const link = guardianResidentMap.get(g.guardianId);
        return mapGuardian(
          g,
          link ? String(link.residentId) : "",
          link?.relationship ?? null,
          link?.consentStatus ?? "MATCHING_FAILED",
        );
      });

      setResidents(mappedResidents);
      setGuardians(mappedGuardians);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "입소자/보호자 정보를 불러오지 못했습니다.";
      setLoadError(msg);
    }
  };

  useEffect(() => {
    void (async () => {
      setIsLoading(true);
      await loadAll();
      setIsLoading(false);
    })();
  }, []);

  const floors = useMemo(
    () => ["전체", ...Array.from(new Set(residents.map((resident) => resident.floor)))],
    [residents],
  );

  const guardianMap = useMemo(() => {
    const map = new Map<string, Guardian[]>();
    guardians.forEach((guardian) => {
      const list = map.get(guardian.residentId) ?? [];
      list.push(guardian);
      map.set(guardian.residentId, list);
    });
    return map;
  }, [guardians]);

  const filteredResidents = useMemo(() => {
    const keyword = residentSearch.trim();

    const nextResidents = residents.filter((resident) => {
      const linkedGuardians = guardianMap.get(resident.id) ?? [];
      const floorMatches = floorFilter === "전체" || resident.floor === floorFilter;
      const guardianCountMatches =
        guardianCountFilter === "전체" ||
        (guardianCountFilter === "0명" && linkedGuardians.length === 0) ||
        (guardianCountFilter === "1명" && linkedGuardians.length === 1) ||
        (guardianCountFilter === "2명 이상" && linkedGuardians.length >= 2);
      const keywordMatches =
        !keyword ||
        [
          resident.name,
          resident.room,
          resident.floor,
          resident.birthDate,
          resident.admissionDate,
        ].some((field) => field.includes(keyword));

      return floorMatches && guardianCountMatches && keywordMatches;
    });

    const direction = residentSortDirection === "asc" ? 1 : -1;
    return [...nextResidents].sort((a, b) => {
      let result = 0;

      if (residentSortKey === "name") result = compareText(a.name, b.name);
      if (residentSortKey === "age") result = getAge(a.birthDate) - getAge(b.birthDate);
      if (residentSortKey === "admissionDate") result = dateValue(a.admissionDate) - dateValue(b.admissionDate);
      if (residentSortKey === "floor") result = compareText(a.floor, b.floor);
      if (residentSortKey === "room") result = compareText(a.room, b.room);
      if (residentSortKey === "guardianCount") {
        result =
          (guardianMap.get(a.id)?.length ?? 0) -
          (guardianMap.get(b.id)?.length ?? 0);
      }

      return result * direction;
    });
  }, [
    floorFilter,
    guardianCountFilter,
    guardianMap,
    residentSearch,
    residentSortDirection,
    residentSortKey,
    residents,
  ]);

  const primarySelectedId = selectedResidentIds[selectedResidentIds.length - 1];
  const selectedResident =
    residents.find((resident) => resident.id === primarySelectedId) ??
    filteredResidents[0];

  const residentMap = useMemo(
    () => new Map(residents.map((resident) => [resident.id, resident])),
    [residents],
  );

  const filteredGuardians = useMemo(() => {
    const keyword = guardianSearch.trim();
    const nextGuardians = guardians.filter((guardian) => {
      const linkedResident = residentMap.get(guardian.residentId);
      const statusMatches =
        guardianStatusFilter === "전체" || guardian.consentStatus === guardianStatusFilter;
      const floorMatches =
        guardianFloorFilter === "전체" || linkedResident?.floor === guardianFloorFilter;
      const keywordMatches =
        !keyword ||
        [
          guardian.name,
          guardian.phone,
          guardian.relation,
          consentStatusLabel[guardian.consentStatus],
          linkedResident?.name ?? "",
          linkedResident?.floor ?? "",
          linkedResident?.room ?? "",
        ].some((field) => field.includes(keyword));

      return statusMatches && floorMatches && keywordMatches;
    });

    const direction = guardianSortDirection === "asc" ? 1 : -1;

    return [...nextGuardians].sort((a, b) => {
      let result = 0;

      if (guardianSortKey === "name") result = compareText(a.name, b.name);
      if (guardianSortKey === "relation") result = compareText(a.relation, b.relation);
      if (guardianSortKey === "status") result = compareText(a.consentStatus, b.consentStatus);

      return result * direction;
    });
  }, [
    guardianFloorFilter,
    guardianSearch,
    guardianSortDirection,
    guardianSortKey,
    guardianStatusFilter,
    guardians,
    residentMap,
  ]);

  const residentPageCount = Math.max(1, Math.ceil(filteredResidents.length / pageSize));
  const currentResidentPage = Math.min(residentPage, residentPageCount);
  const pagedResidents = filteredResidents.slice(
    (currentResidentPage - 1) * pageSize,
    currentResidentPage * pageSize,
  );
  const guardianPageCount = Math.max(1, Math.ceil(filteredGuardians.length / pageSize));
  const currentGuardianPage = Math.min(guardianPage, guardianPageCount);
  const pagedGuardians = filteredGuardians.slice(
    (currentGuardianPage - 1) * pageSize,
    currentGuardianPage * pageSize,
  );

  function handleResidentSort(key: ResidentSortKey) {
    if (residentSortKey === key) {
      setResidentSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      setResidentPage(1);
      return;
    }

    setResidentSortKey(key);
    setResidentSortDirection(key === "admissionDate" ? "desc" : "asc");
    setResidentPage(1);
  }

  function resetResidentFilters() {
    setFloorFilter("전체");
    setGuardianCountFilter("전체");
    setResidentSearch("");
    setResidentSortKey("admissionDate");
    setResidentSortDirection("desc");
    setResidentPage(1);
  }

  function resetGuardianFilters() {
    setGuardianSearch("");
    setGuardianStatusFilter("전체");
    setGuardianFloorFilter("전체");
    setGuardianSortKey("name");
    setGuardianSortDirection("asc");
    setGuardianPage(1);
  }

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

  function handleDeleteResident(residentId: string) {
    const target = residents.find((resident) => resident.id === residentId);
    setDeleteTarget({
      kind: "resident",
      id: residentId,
      name: target?.name ?? "선택한 입소자",
    });
  }

  function handleAddGuardian() {
    const linkedResident = selectedResident ?? residents[0];
    if (!linkedResident) {
      return;
    }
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

  function handleDeleteGuardian(guardianId: string) {
    const target = guardians.find((guardian) => guardian.id === guardianId);
    setDeleteTarget({
      kind: "guardian",
      id: guardianId,
      name: target?.name ?? "선택한 보호자",
    });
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
      setLoadError("이름은 저장할 때만 확인할게요. 한 글자 이상 입력한 뒤 완료해 주세요.");
      return;
    }
    if (!admittedAt || !isValidDateText(draft.admissionDate)) {
      setLoadError("입소일을 YYYY.MM.DD 형식으로 입력해 주세요.");
      return;
    }
    if (
      draft.birthDate.trim() &&
      !isValidDateText(draft.birthDate)
    ) {
      setLoadError("생년월일을 YYYY.MM.DD 형식으로 입력해 주세요.");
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

  function handleToggleGuardianConsent(
    residentId: string,
    guardianId: string,
    next: GuardianConsentToggleValue,
  ) {
    const previous = guardians.find((guardian) => guardian.id === guardianId);
    setGuardians((current) =>
      current.map((guardian) =>
        guardian.id === guardianId ? { ...guardian, consentStatus: next } : guardian,
      ),
    );

    const residentIdNum = Number(residentId);
    const guardianIdNum = Number(guardianId);
    if (!Number.isFinite(residentIdNum) || !Number.isFinite(guardianIdNum)) return;

    void updateGuardianConsent(residentIdNum, guardianIdNum, next).catch((err) => {
      if (previous) {
        setGuardians((current) =>
          current.map((guardian) =>
            guardian.id === guardianId ? { ...guardian, consentStatus: previous.consentStatus } : guardian,
          ),
        );
      }
      const msg = err instanceof Error ? err.message : "보호자 수신 상태 변경 실패";
      setLoadError(msg);
    });
  }

  function handleBulkGuardianConsent(
    targetGuardians: Guardian[],
    next: GuardianConsentToggleValue,
  ) {
    const targets = targetGuardians.filter((guardian) => guardian.consentStatus !== next);
    if (targets.length === 0) return;

    const previousById = new Map(targets.map((guardian) => [guardian.id, guardian.consentStatus]));
    const targetIds = new Set(targets.map((guardian) => guardian.id));
    setGuardians((current) =>
      current.map((guardian) =>
        targetIds.has(guardian.id) ? { ...guardian, consentStatus: next } : guardian,
      ),
    );

    void Promise.allSettled(
      targets.map((guardian) => {
        const residentIdNum = Number(guardian.residentId);
        const guardianIdNum = Number(guardian.id);
        if (!Number.isFinite(residentIdNum) || !Number.isFinite(guardianIdNum)) {
          return Promise.reject(new Error("보호자 연결 정보가 올바르지 않습니다."));
        }
        return updateGuardianConsent(residentIdNum, guardianIdNum, next).then(() => guardian.id);
      }),
    ).then((results) => {
      const failedIds = new Set<string>();
      results.forEach((result, index) => {
        if (result.status === "rejected") failedIds.add(targets[index].id);
      });
      if (failedIds.size === 0) return;

      setGuardians((current) =>
        current.map((guardian) => {
          const previous = previousById.get(guardian.id);
          return previous && failedIds.has(guardian.id)
            ? { ...guardian, consentStatus: previous }
            : guardian;
        }),
      );
      setLoadError("일부 보호자 수신 상태 변경에 실패했습니다.");
    });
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
      setLoadError("이름은 저장할 때만 확인할게요. 한 글자 이상 입력한 뒤 완료해 주세요.");
      return;
    }
    if (!phone) {
      setLoadError("보호자 연락처를 입력한 뒤 완료해 주세요.");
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

  return (
    <div className="space-y-0">
      <PageToolbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {loadError ? (
        <div className="flex items-start gap-2 border border-[#F5C6CB] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B91C1C]">
          <span className="flex-1 leading-relaxed">{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="text-[#B91C1C] hover:opacity-70"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 border border-[#D8DEE8] bg-white px-4 py-10 text-[13px] text-[#687383]">
          <Loader2 className="h-4 w-4 animate-spin" />
          입소자/보호자 정보를 불러오는 중입니다.
        </div>
      ) : null}

      {activeTab === "residents" ? (
        <div className="space-y-0">
          <ResidentFilters
            floors={floors}
            floorFilter={floorFilter}
            guardianCountFilter={guardianCountFilter}
            search={residentSearch}
            sortKey={residentSortKey}
            sortDirection={residentSortDirection}
            visibleCount={filteredResidents.length}
            totalCount={residents.length}
            onFloorChange={(value) => {
              setFloorFilter(value);
              setResidentPage(1);
            }}
            onGuardianCountChange={(value) => {
              setGuardianCountFilter(value);
              setResidentPage(1);
            }}
            onSearchChange={(value) => {
              setResidentSearch(value);
              setResidentPage(1);
            }}
            onSortKeyChange={(value) => {
              setResidentSortKey(value);
              setResidentPage(1);
            }}
            onSortDirectionChange={(value) => {
              setResidentSortDirection(value);
              setResidentPage(1);
            }}
            onReset={resetResidentFilters}
            onAddResident={handleAddResident}
          />
          <ResidentSheet
            residents={pagedResidents}
            guardians={guardians}
            selectedResidentIds={selectedResidentIds}
            sortKey={residentSortKey}
            sortDirection={residentSortDirection}
            page={currentResidentPage}
            pageCount={residentPageCount}
            deleteMode={residentDeleteMode}
            editingResidentId={editingResidentId}
            editingGuardianId={editingGuardianId}
            editingResidentDraft={editingResidentDraft}
            editingGuardianDraft={editingGuardianDraft}
            onSort={handleResidentSort}
            onSelect={(residentId) =>
              setSelectedResidentIds((current) =>
                current.includes(residentId)
                  ? current.filter((id) => id !== residentId)
                  : [...current, residentId],
              )
            }
            onPageChange={setResidentPage}
            onToggleDeleteMode={() => setResidentDeleteMode((current) => !current)}
            onEditResident={handleEditResident}
            onResidentChange={handleResidentChange}
            onEditGuardian={handleEditGuardian}
            onGuardianChange={handleGuardianChange}
            onDelete={handleDeleteResident}
            onDeleteGuardian={handleDeleteGuardian}
            onToggleGuardianConsent={handleToggleGuardianConsent}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <GuardianFilters
            search={guardianSearch}
            statusFilter={guardianStatusFilter}
            floorFilter={guardianFloorFilter}
            floors={floors}
            sortKey={guardianSortKey}
            sortDirection={guardianSortDirection}
            visibleCount={filteredGuardians.length}
            totalCount={guardians.length}
            onSearchChange={(value) => {
              setGuardianSearch(value);
              setGuardianPage(1);
            }}
            onStatusChange={(value) => {
              setGuardianStatusFilter(value);
              setGuardianPage(1);
            }}
            onFloorChange={(value) => {
              setGuardianFloorFilter(value);
              setGuardianPage(1);
            }}
            onSortKeyChange={(value) => {
              setGuardianSortKey(value);
              setGuardianPage(1);
            }}
            onSortDirectionChange={(value) => {
              setGuardianSortDirection(value);
              setGuardianPage(1);
            }}
            onReset={resetGuardianFilters}
            onAddGuardian={handleAddGuardian}
          />
          <GuardianSheet
            guardians={pagedGuardians}
            residents={residents}
            page={currentGuardianPage}
            pageCount={guardianPageCount}
            deleteMode={guardianDeleteMode}
            editingGuardianId={editingGuardianId}
            editingGuardianDraft={editingGuardianDraft}
            onPageChange={setGuardianPage}
            onToggleDeleteMode={() => setGuardianDeleteMode((current) => !current)}
            onEditGuardian={handleEditGuardian}
            onGuardianChange={handleGuardianChange}
            onToggleGuardianConsent={handleToggleGuardianConsent}
            onBulkGuardianConsent={handleBulkGuardianConsent}
            onDelete={handleDeleteGuardian}
          />
        </div>
      )}

      <section className="border border-[#D8DEE8] bg-white px-5 py-3">
        <div className="flex justify-end">
          <a
            href="/admin/workflow"
            className="inline-flex items-center gap-1 text-[14px] text-[#263247] transition hover:text-[#0F1A2C]"
            style={{ fontWeight: 760 }}
          >
            알림톡 발송으로 이동
            <ChevronRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {modalMode === "resident" ? (
        <ResidentModal
          draft={residentDraft}
          onChange={(patch) => setResidentDraft((current) => ({ ...current, ...patch }))}
          onClose={() => setModalMode(null)}
          onSubmit={handleSubmitResident}
        />
      ) : null}
      {modalMode === "guardian" ? (
        <GuardianModal
          draft={guardianDraft}
          residents={residents}
          onChange={(patch) => setGuardianDraft((current) => ({ ...current, ...patch }))}
          onClose={() => setModalMode(null)}
          onSubmit={handleSubmitGuardian}
        />
      ) : null}
      {deleteTarget ? (
        <DeleteConfirmModal
          target={deleteTarget}
          busy={deleteBusy}
          onClose={() => {
            if (!deleteBusy) setDeleteTarget(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}
