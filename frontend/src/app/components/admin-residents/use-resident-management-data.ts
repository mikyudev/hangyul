import { useCallback, useEffect, useState } from "react";
import type { Guardian, Resident } from "./types";
import { mapResident } from "./resident-management-utils";
import {
  listResidentManagementSummary,
  type ConsentStatus,
  type ResidentManagementSummaryGuardian,
  type ResidentSummary,
} from "../../lib/management-api";

function ensureString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function ensureNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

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
    name: ensureString(item.name),
    relation: ensureString(item.relationship) || "가족",
    phone: ensureString(item.phone),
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

      const residentRows = Array.isArray(summary.residents) ? summary.residents : [];
      const guardianRows = Array.isArray(summary.guardians) ? summary.guardians : [];

      const mappedResidents: Resident[] = residentRows.map((resident) => {
        const residentGuardians = Array.isArray(resident.guardians) ? resident.guardians : [];
        const residentSummary: ResidentSummary = {
          residentId: resident.residentId,
          name: ensureString(resident.name),
          birthDate: ensureNullableString(resident.birthDate),
          room: ensureNullableString(resident.room),
          admittedAt: ensureString(resident.admittedAt),
          dischargedAt: ensureNullableString(resident.dischargedAt),
          guardianCount: residentGuardians.length,
        };
        return mapResident(
          residentSummary,
          residentGuardians.map((guardian) => String(guardian.guardianId)),
        );
      });

      const mappedGuardians: Guardian[] = guardianRows.map(toGuardianModel);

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
