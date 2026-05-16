import { useCallback, useEffect, useState } from "react";
import type { Guardian, Resident } from "./types";
import { mapGuardian, mapResident } from "./resident-management-utils";
import {
  listGuardians,
  listResidentGuardianLinks,
  listResidents,
  type ConsentStatus,
  type ResidentGuardianLinkItem,
} from "../../lib/management-api";

export function useResidentManagementData() {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoadError(null);
    try {
      const [residentsSettled, guardiansSettled, linksSettled] = await Promise.allSettled([
        listResidents(),
        listGuardians(),
        listResidentGuardianLinks(),
      ]);

      if (residentsSettled.status === "rejected") {
        throw residentsSettled.reason;
      }
      if (guardiansSettled.status === "rejected") {
        throw guardiansSettled.reason;
      }

      const residentsResult = residentsSettled.value;
      const guardiansResult = guardiansSettled.value;
      const residentGuardianLinks =
        linksSettled.status === "fulfilled" ? linksSettled.value.links : [];
      const linkLoadFailed = linksSettled.status === "rejected";

      const linksByResidentId = new Map<number, ResidentGuardianLinkItem[]>();
      for (const link of residentGuardianLinks) {
        const links = linksByResidentId.get(link.residentId) ?? [];
        links.push(link);
        linksByResidentId.set(link.residentId, links);
      }

      // 입소자 목록 정렬 순서를 기준으로 연결 맵을 구성해 기존 화면 동작 순서를 유지한다.
      const residentLinks = new Map<number, ResidentGuardianLinkItem[]>();
      for (const resident of residentsResult.residents) {
        residentLinks.set(resident.residentId, linksByResidentId.get(resident.residentId) ?? []);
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
      if (linkLoadFailed) {
        setLoadError("입소자-보호자 연결 정보를 불러오지 못했습니다. 목록은 최신 순으로 표시됩니다.");
      }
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
