import { Plus, RotateCcw } from "lucide-react";
import { SearchField, SelectField, ToolbarShell } from "./resident-management-ui";
import {
  consentStatusLabel,
  consentStatusOptions,
  guardianSortLabels,
  residentSortLabels,
  type GuardianCountFilter,
  type GuardianSortKey,
  type GuardianStatusFilter,
  type ResidentSortKey,
  type SortDirection,
} from "./resident-management-utils";
export function ResidentFilters({
  floors,
  floorFilter,
  guardianCountFilter,
  search,
  sortKey,
  sortDirection,
  visibleCount,
  totalCount,
  onFloorChange,
  onGuardianCountChange,
  onSearchChange,
  onSortKeyChange,
  onSortDirectionChange,
  onReset,
  onAddResident,
}: {
  floors: string[];
  floorFilter: string;
  guardianCountFilter: GuardianCountFilter;
  search: string;
  sortKey: ResidentSortKey;
  sortDirection: SortDirection;
  visibleCount: number;
  totalCount: number;
  onFloorChange: (floor: string) => void;
  onGuardianCountChange: (count: GuardianCountFilter) => void;
  onSearchChange: (value: string) => void;
  onSortKeyChange: (key: ResidentSortKey) => void;
  onSortDirectionChange: (direction: SortDirection) => void;
  onReset: () => void;
  onAddResident: () => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <SearchField
            value={search}
            onChange={onSearchChange}
            placeholder="이름, 호실, 입소일로 검색"
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:flex">
            <SelectField
              label="층"
              value={floorFilter}
              onChange={onFloorChange}
              options={floors}
            />
            <SelectField
              label="보호자 수"
              value={guardianCountFilter}
              onChange={(value) => onGuardianCountChange(value as GuardianCountFilter)}
              options={["전체", "0명", "1명", "2명 이상"]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E4E8EF] pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label="정렬 기준"
              value={sortKey}
              onChange={(value) => onSortKeyChange(value as ResidentSortKey)}
              options={Object.entries(residentSortLabels).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <SelectField
              label="정렬 방향"
              value={sortDirection}
              onChange={(value) => onSortDirectionChange(value as SortDirection)}
              options={[
                { value: "asc", label: "오름차순" },
                { value: "desc", label: "내림차순" },
              ]}
            />
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center justify-center gap-2 self-end border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            >
              <RotateCcw className="h-4 w-4" />
              필터 초기화
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="text-[13px] text-[#677180]">
              총 {totalCount}명 중 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{visibleCount}명</span> 표시
            </p>
            <button
              type="button"
              onClick={onAddResident}
              className="inline-flex h-10 items-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 740 }}
            >
              <Plus className="h-4 w-4" />
              입소자 추가
            </button>
          </div>
        </div>
      </div>
    </ToolbarShell>
  );
}

export function GuardianFilters({
  search,
  statusFilter,
  floorFilter,
  floors,
  sortKey,
  sortDirection,
  visibleCount,
  totalCount,
  onSearchChange,
  onStatusChange,
  onFloorChange,
  onSortKeyChange,
  onSortDirectionChange,
  onReset,
  onAddGuardian,
}: {
  search: string;
  statusFilter: GuardianStatusFilter;
  floorFilter: string;
  floors: string[];
  sortKey: GuardianSortKey;
  sortDirection: SortDirection;
  visibleCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: GuardianStatusFilter) => void;
  onFloorChange: (value: string) => void;
  onSortKeyChange: (value: GuardianSortKey) => void;
  onSortDirectionChange: (value: SortDirection) => void;
  onReset: () => void;
  onAddGuardian: () => void;
}) {
  return (
    <ToolbarShell>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <SearchField
            value={search}
            onChange={onSearchChange}
            placeholder="보호자명, 연락처, 입소자명 검색"
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:flex">
            <SelectField
              label="입소자 층"
              value={floorFilter}
              onChange={onFloorChange}
              options={floors}
            />
            <SelectField
              label="상태"
              value={statusFilter}
              onChange={(value) => onStatusChange(value as GuardianStatusFilter)}
              options={[
                { value: "전체", label: "전체" },
                ...consentStatusOptions.map((s) => ({ value: s, label: consentStatusLabel[s] })),
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E4E8EF] pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              label="정렬 기준"
              value={sortKey}
            onChange={(value) => onSortKeyChange(value as GuardianSortKey)}
            options={Object.entries(guardianSortLabels).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <SelectField
            label="정렬 방향"
            value={sortDirection}
            onChange={(value) => onSortDirectionChange(value as SortDirection)}
            options={[
              { value: "asc", label: "오름차순" },
              { value: "desc", label: "내림차순" },
            ]}
          />
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center justify-center gap-2 self-end border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            >
              <RotateCcw className="h-4 w-4" />
              필터 초기화
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="text-[13px] text-[#677180]">
              총 {totalCount}명 중 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{visibleCount}명</span> 표시
            </p>
            <button
              type="button"
              onClick={onAddGuardian}
              className="inline-flex h-10 items-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 740 }}
            >
              <Plus className="h-4 w-4" />
              보호자 추가
            </button>
          </div>
        </div>
      </div>
    </ToolbarShell>
  );
}
