import { useMemo } from "react";
import type { Guardian, Resident } from "./types";
import {
  compareText,
  consentStatusLabel,
  dateValue,
  getAge,
  pageSize,
  type GuardianCountFilter,
  type GuardianSortKey,
  type GuardianStatusFilter,
  type ResidentSortKey,
  type SortDirection,
} from "./resident-management-utils";

type UseResidentManagementListsArgs = {
  residents: Resident[];
  guardians: Guardian[];
  selectedResidentIds: string[];
  floorFilter: string;
  guardianCountFilter: GuardianCountFilter;
  residentSearch: string;
  residentSortKey: ResidentSortKey;
  residentSortDirection: SortDirection;
  guardianSearch: string;
  guardianStatusFilter: GuardianStatusFilter;
  guardianFloorFilter: string;
  guardianSortKey: GuardianSortKey;
  guardianSortDirection: SortDirection;
  residentPage: number;
  guardianPage: number;
};

export function useResidentManagementLists({
  residents,
  guardians,
  selectedResidentIds,
  floorFilter,
  guardianCountFilter,
  residentSearch,
  residentSortKey,
  residentSortDirection,
  guardianSearch,
  guardianStatusFilter,
  guardianFloorFilter,
  guardianSortKey,
  guardianSortDirection,
  residentPage,
  guardianPage,
}: UseResidentManagementListsArgs) {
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

  return {
    floors,
    filteredResidents,
    selectedResident,
    filteredGuardians,
    residentPageCount,
    currentResidentPage,
    pagedResidents,
    guardianPageCount,
    currentGuardianPage,
    pagedGuardians,
  };
}
