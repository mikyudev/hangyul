import { useCallback, useEffect, useState } from "react";
import type { Guardian, Resident } from "./types";
import { mapGuardian, mapResident } from "./resident-management-utils";
import {
  getResidentDetail,
  listGuardians,
  listResidents,
  type ConsentStatus,
  type ResidentGuardianSummary,
} from "../../lib/management-api";

export function useResidentManagementData() {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void (async () => {
      setIsLoading(true);
      await loadAll();
      setIsLoading(false);
    })();
  }, [loadAll]);

  return {
    residents,
    setResidents,
    guardians,
    setGuardians,
    isLoading,
    loadError,
    setLoadError,
    loadAll,
  };
}
