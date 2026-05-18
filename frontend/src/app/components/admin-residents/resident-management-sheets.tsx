import { Fragment, useMemo } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { Guardian, Resident } from "./types";
import {
  ConsentToggleButton,
  DataPager,
  GuardianStatusPill,
  IconAction,
  SortHeader,
  TableInput,
} from "./resident-management-ui";
import {
  dateInputPattern,
  getAge,
  isValidDateText,
  type GuardianConsentToggleValue,
  type ResidentSortKey,
  type SortDirection,
} from "./resident-management-utils";
export function ResidentSheet({
  residents,
  guardians,
  selectedResidentIds,
  sortKey,
  sortDirection,
  page,
  pageCount,
  deleteMode,
  editingResidentId,
  editingGuardianId,
  editingResidentDraft,
  editingGuardianDraft,
  onSort,
  onSelect,
  onPageChange,
  onToggleDeleteMode,
  onEditResident,
  onResidentChange,
  onEditGuardian,
  onGuardianChange,
  onDelete,
  onDeleteGuardian,
  onToggleGuardianConsent,
}: {
  residents: Resident[];
  guardians: Guardian[];
  selectedResidentIds: string[];
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  page: number;
  pageCount: number;
  deleteMode: boolean;
  editingResidentId?: string;
  editingGuardianId?: string;
  editingResidentDraft: Resident | null;
  editingGuardianDraft: Guardian | null;
  onSort: (key: ResidentSortKey) => void;
  onSelect: (residentId: string) => void;
  onPageChange: (page: number) => void;
  onToggleDeleteMode: () => void;
  onEditResident: (residentId?: string) => void;
  onResidentChange: (residentId: string, patch: Partial<Resident>) => void;
  onEditGuardian: (guardianId?: string) => void;
  onGuardianChange: (guardianId: string, patch: Partial<Guardian>) => void;
  onDelete: (residentId: string) => void;
  onDeleteGuardian: (guardianId: string) => void;
  onToggleGuardianConsent: (residentId: string, guardianId: string, next: "CONSENTED" | "REVOKED") => void;
}) {
  const guardianMap = useMemo(() => {
    const map = new Map<string, Guardian[]>();
    guardians.forEach((guardian) => {
      const list = map.get(guardian.residentId) ?? [];
      list.push(guardian);
      map.set(guardian.residentId, list);
    });
    return map;
  }, [guardians]);

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
            입소자 현황표
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
            표 보기
          </span>
          <button
            type="button"
            onClick={onToggleDeleteMode}
            className={`inline-flex h-8 items-center gap-1.5 border px-3 text-[12px] transition ${
              deleteMode
                ? "border-[#B44B4B] bg-[#FFF3F3] text-[#B44B4B]"
                : "border-[#D8DEE8] bg-white text-[#596371] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            삭제
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[1180px] w-full border-collapse text-left">
          <thead className="bg-[#EEF1F5]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="w-[54px] border-r border-[#D8DEE8] px-3 py-3 text-center text-[12px] text-[#4F5968]">
                선택
              </th>
              <th className="w-[96px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="이름" sortKey="name" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[84px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="나이" sortKey="age" activeKey={sortKey} direction={sortDirection} onSort={onSort} align="right" />
              </th>
              <th className="w-[126px] border-r border-[#D8DEE8] px-3 py-3 text-[12px] text-[#4F5968]">
                생년월일
              </th>
              <th className="w-[126px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="입소일" sortKey="admissionDate" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[92px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="층" sortKey="floor" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[100px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="호실" sortKey="room" activeKey={sortKey} direction={sortDirection} onSort={onSort} />
              </th>
              <th className="w-[102px] border-r border-[#D8DEE8] px-3 py-3">
                <SortHeader label="보호자" sortKey="guardianCount" activeKey={sortKey} direction={sortDirection} onSort={onSort} align="right" />
              </th>
              <th className="w-[92px] px-3 py-3 text-center text-[12px] text-[#4F5968]">
                수정
              </th>
            </tr>
          </thead>
          <tbody>
            {residents.map((resident) => {
              const selected = selectedResidentIds.includes(resident.id);
              const linkedGuardians = guardianMap.get(resident.id) ?? [];
              const editingResident = editingResidentId === resident.id;
              const residentValue =
                editingResident && editingResidentDraft?.id === resident.id
                  ? editingResidentDraft
                  : resident;

              return (
                <Fragment key={resident.id}>
                  <tr
                    role={editingResident ? undefined : "button"}
                    tabIndex={editingResident ? -1 : 0}
                    aria-pressed={editingResident ? undefined : selected}
                    onClick={editingResident ? undefined : () => onSelect(resident.id)}
                    onKeyDown={
                      editingResident
                        ? undefined
                        : (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onSelect(resident.id);
                            }
                          }
                    }
                    className={`border-b border-[#E3E7EE] text-[13px] transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3F5F8F] ${
                      editingResident ? "bg-white" : "cursor-pointer select-none"
                    } ${
                      selected
                        ? "bg-[#EEF3FB] shadow-[inset_3px_0_0_#3F5F8F]"
                        : "bg-white hover:bg-[#F6F9FC]"
                    }`}
                  >
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                      <span
                        aria-hidden
                        className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-all duration-150 ease-out ${
                          selected
                            ? "border-[#3F5F8F] bg-[#3F5F8F] text-white shadow-[0_2px_6px_-2px_rgba(63,95,143,0.55)]"
                            : "border-[#A8B1BF] bg-white"
                        }`}
                      >
                        {selected ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                      </span>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                      {editingResident ? (
                        <TableInput value={residentValue.name} onChange={(value) => onResidentChange(resident.id, { name: value })} />
                      ) : (
                        <span className="text-left">{resident.name}</span>
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                      <span className={editingResident ? "text-[#687383]" : ""}>{getAge(residentValue.birthDate)}세</span>
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                      {editingResident ? (
                        <TableInput
                          value={residentValue.birthDate}
                          onChange={(value) => onResidentChange(resident.id, { birthDate: value })}
                          pattern={dateInputPattern}
                          title="YYYY.MM.DD 형식으로 입력해 주세요"
                          className={isValidDateText(residentValue.birthDate) ? "" : "border-[#B44B4B] bg-[#FFF7F7]"}
                        />
                      ) : (
                        resident.birthDate
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 tabular-nums text-[#303A49]">
                      {editingResident ? (
                        <TableInput
                          value={residentValue.admissionDate}
                          onChange={(value) => onResidentChange(resident.id, { admissionDate: value })}
                          pattern={dateInputPattern}
                          title="YYYY.MM.DD 형식으로 입력해 주세요"
                          className={isValidDateText(residentValue.admissionDate) ? "" : "border-[#B44B4B] bg-[#FFF7F7]"}
                        />
                      ) : (
                        resident.admissionDate
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {editingResident ? (
                        <TableInput value={residentValue.floor} onChange={(value) => onResidentChange(resident.id, { floor: value })} />
                      ) : (
                        resident.floor
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                      {editingResident ? (
                        <TableInput value={residentValue.room} onChange={(value) => onResidentChange(resident.id, { room: value })} />
                      ) : (
                        resident.room
                      )}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-3 text-right tabular-nums text-[#303A49]">
                      {linkedGuardians.length}명
                    </td>
                    <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-center gap-1.5">
                        <IconAction
                          label={editingResident ? `${resident.name} 수정 완료` : `${resident.name} 수정`}
                          icon={editingResident ? Check : Pencil}
                          onClick={() => onEditResident(editingResident ? undefined : resident.id)}
                        />
                        {deleteMode ? (
                          <IconAction label={`${resident.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(resident.id)} />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                  {selected ? (
                    <tr key={`${resident.id}-guardians`} className="border-b border-[#D8DEE8] bg-[#F8FAFC]">
                      <td className="border-r border-[#E3E7EE]" />
                      <td colSpan={8} className="px-3 py-2">
                        <div className="max-w-[680px]">
                          {linkedGuardians.length ? (
                            <div className="grid gap-1">
                              {linkedGuardians.map((guardian) => {
                                const editingGuardian = editingGuardianId === guardian.id;
                                const guardianValue =
                                  editingGuardian && editingGuardianDraft?.id === guardian.id
                                    ? editingGuardianDraft
                                    : guardian;
                                return (
                                  <div
                                    key={guardian.id}
                                    className="grid min-h-10 grid-cols-[96px_62px_132px_180px_minmax(40px,auto)] items-center gap-x-3 bg-white px-3 py-1.5 text-[12.5px] shadow-[inset_0_0_0_1px_#D8DEE8]"
                                  >
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableInput value={guardianValue.name} onChange={(value) => onGuardianChange(guardian.id, { name: value })} />
                                      ) : (
                                        <span className="truncate font-semibold text-[#172033]">{guardian.name}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      <span className="truncate text-[#687383]">{guardian.relation}</span>
                                    </div>
                                    <div className="flex items-center">
                                      {editingGuardian ? (
                                        <TableInput
                                          type="tel"
                                          inputMode="tel"
                                          autoComplete="tel"
                                          value={guardianValue.phone}
                                          onChange={(value) => onGuardianChange(guardian.id, { phone: value })}
                                        />
                                      ) : (
                                        <span className="truncate tabular-nums text-[#303A49]">{guardian.phone}</span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-center">
                                      <ConsentToggleButton
                                        residentId={resident.id}
                                        guardianId={guardian.id}
                                        status={guardian.consentStatus}
                                        onToggle={onToggleGuardianConsent}
                                      />
                                    </div>
                                    <div className="flex items-center justify-end gap-1.5">
                                      <IconAction
                                        label={editingGuardian ? `${guardian.name} 수정 완료` : `${guardian.name} 수정`}
                                        icon={editingGuardian ? Check : Pencil}
                                        onClick={() => onEditGuardian(editingGuardian ? undefined : guardian.id)}
                                      />
                                      {deleteMode ? (
                                        <IconAction label={`${guardian.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDeleteGuardian(guardian.id)} />
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="bg-white px-3 py-2 text-[12.5px] text-[#687383] shadow-[inset_0_0_0_1px_#D8DEE8]">
                              연결된 보호자가 없습니다.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <DataPager page={page} pageCount={pageCount} onPageChange={onPageChange} />

      {residents.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 입소자가 없습니다. 필터를 조정해 주세요.
        </div>
      ) : null}
    </section>
  );
}

export function GuardianSheet({
  guardians,
  residents,
  page,
  pageCount,
  deleteMode,
  editingGuardianId,
  editingGuardianDraft,
  onPageChange,
  onToggleDeleteMode,
  onEditGuardian,
  onGuardianChange,
  onToggleGuardianConsent,
  onBulkGuardianConsent,
  onDelete,
}: {
  guardians: Guardian[];
  residents: Resident[];
  page: number;
  pageCount: number;
  deleteMode: boolean;
  editingGuardianId?: string;
  editingGuardianDraft: Guardian | null;
  onPageChange: (page: number) => void;
  onToggleDeleteMode: () => void;
  onEditGuardian: (guardianId?: string) => void;
  onGuardianChange: (guardianId: string, patch: Partial<Guardian>) => void;
  onToggleGuardianConsent: (residentId: string, guardianId: string, next: GuardianConsentToggleValue) => void;
  onBulkGuardianConsent: (guardians: Guardian[], next: GuardianConsentToggleValue) => void;
  onDelete: (guardianId: string) => void;
}) {
  const residentMap = useMemo(
    () => new Map(residents.map((resident) => [resident.id, resident])),
    [residents],
  );
  const unmatchedCount = guardians.filter((guardian) => !residentMap.has(guardian.residentId)).length;

  return (
    <section className="overflow-hidden border border-[#D8DEE8] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-3">
        <div>
          <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
            보호자 현황표
          </h2>
          {unmatchedCount > 0 ? (
            <p className="mt-1 text-[12px] leading-relaxed text-[#8A5A1F]">
              현재 페이지 연결 필요 {unmatchedCount}명: 보호자 파일의 입소자명과 생년월일이 입소자 명단과 정확히 맞아야 자동 연결됩니다.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onBulkGuardianConsent(guardians, "CONSENTED")}
            disabled={guardians.length === 0}
            className="inline-flex h-8 items-center gap-1.5 border border-[#CFE3D5] bg-[#F3FAF5] px-3 text-[12px] text-[#2F6B48] transition hover:bg-[#E9F1EC] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ fontWeight: 720 }}
          >
            <Check className="h-3.5 w-3.5" />
            현재 페이지 모두 승인
          </button>
          <button
            type="button"
            onClick={() => onBulkGuardianConsent(guardians, "REVOKED")}
            disabled={guardians.length === 0}
            className="inline-flex h-8 items-center gap-1.5 border border-[#E7BE85] bg-[#FFF8EC] px-3 text-[12px] text-[#9A661F] transition hover:bg-[#FFF2DA] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ fontWeight: 720 }}
          >
            <X className="h-3.5 w-3.5" />
            현재 페이지 모두 미승인
          </button>
          <span className="border border-[#D8DEE8] bg-white px-3 py-1 text-[12px] text-[#596371]">
            표 보기
          </span>
          <button
            type="button"
            onClick={onToggleDeleteMode}
            className={`inline-flex h-8 items-center gap-1.5 border px-3 text-[12px] transition ${
              deleteMode
                ? "border-[#B44B4B] bg-[#FFF3F3] text-[#B44B4B]"
                : "border-[#D8DEE8] bg-white text-[#596371] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            삭제
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[1120px] w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#EEF1F5] text-[12px] text-[#4F5968]">
            <tr className="border-b border-[#C9D1DC]">
              <th className="border-r border-[#D8DEE8] px-3 py-3">보호자명</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">관계</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">연결 입소자</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3">연락처</th>
              <th className="border-r border-[#D8DEE8] px-3 py-3 text-center">알림톡 수신</th>
              <th className="px-3 py-3 text-center">수정</th>
            </tr>
          </thead>
          <tbody>
            {guardians.map((guardian) => {
              const linkedResident = residentMap.get(guardian.residentId);
              const editingGuardian = editingGuardianId === guardian.id;
              const guardianValue =
                editingGuardian && editingGuardianDraft?.id === guardian.id
                  ? editingGuardianDraft
                  : guardian;

              return (
                <tr key={guardian.id} className="border-b border-[#E3E7EE] last:border-b-0 hover:bg-[#F8FAFC]">
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#172033]" style={{ fontWeight: 760 }}>
                    {editingGuardian ? (
                      <TableInput value={guardianValue.name} onChange={(value) => onGuardianChange(guardian.id, { name: value })} />
                    ) : (
                      guardian.name
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {guardian.relation}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {linkedResident ? (
                      `${linkedResident.name} · ${linkedResident.floor} ${linkedResident.room}`
                    ) : (
                      "연결 필요"
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-[#303A49]">
                    {editingGuardian ? (
                      <TableInput
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={guardianValue.phone}
                        onChange={(value) => onGuardianChange(guardian.id, { phone: value })}
                      />
                    ) : (
                      guardian.phone
                    )}
                  </td>
                  <td className="border-r border-[#E3E7EE] px-3 py-3 text-center">
                    {linkedResident ? (
                      <ConsentToggleButton
                        residentId={guardian.residentId}
                        guardianId={guardian.id}
                        status={guardian.consentStatus}
                        onToggle={onToggleGuardianConsent}
                      />
                    ) : (
                      <GuardianStatusPill status={guardian.consentStatus} />
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-center gap-1.5">
                      <IconAction
                        label={editingGuardian ? `${guardian.name} 수정 완료` : `${guardian.name} 수정`}
                        icon={editingGuardian ? Check : Pencil}
                        onClick={() => onEditGuardian(editingGuardian ? undefined : guardian.id)}
                      />
                      {deleteMode ? (
                        <IconAction label={`${guardian.name} 삭제`} icon={Trash2} tone="danger" onClick={() => onDelete(guardian.id)} />
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {guardians.length === 0 ? (
        <div className="px-5 py-10 text-center text-[14px] text-[#687383]">
          조건에 맞는 보호자가 없습니다.
        </div>
      ) : null}

      <DataPager page={page} pageCount={pageCount} onPageChange={onPageChange} />
    </section>
  );
}
