import { useCallback, useEffect, useState } from "react";
import type { Guardian, Resident } from "./types";
import { mapResident } from "./resident-management-utils";
import {
  listResidentManagementSummary,
  type ConsentStatus,
  type ResidentManagementSummaryGuardian,
} from "../../lib/management-api";

function toGuardianModel(item: ResidentManagementSummaryGuardian): Guardian {
  const normalizedStatus = item.consentStatus ?? "MATCHING_FAILED";
  const consentStatus: ConsentStatus =
    normalizedStatus === "CONSENTED" ||
    normalizedStatus === "REVOKED" ||
    normalizedStatus === "PENDING" ||
    normalizedStatus === "MATCHING_FAILED"
      ? normalizedStatus
      : "MATCHING_FAILED";

  return {
    id: String(item.guardianId),
    name: item.name,
    relation: item.relationship ?? "가족",
    phone: item.phone,
    residentId: item.residentId == null ? "" : String(item.residentId),
    consentStatus,
  };
}

export function useResidentManagementData() {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoadError(null);
    try {
      const summary = await listResidentManagementSummary({
        page: 0,
        size: 200,
        sort: "admittedAt,desc",
      });

      const mappedResidents: Resident[] = summary.residents.map((resident) =>
        mapResident(
          resident,
          resident.guardians.map((guardian) => String(guardian.guardianId)),
        ),
      );
      const mappedGuardians: Guardian[] = summary.guardians.map(toGuardianModel);

      setResidents(mappedResidents);
      setGuardians(mappedGuardians);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load resident management data.";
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
