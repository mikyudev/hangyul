import type { Dispatch, SetStateAction } from "react";
import type { Guardian } from "./types";
import { type GuardianConsentToggleValue } from "./resident-management-utils";
import { updateGuardianConsent } from "../../lib/management-api";

type UseGuardianConsentActionsArgs = {
  guardians: Guardian[];
  setGuardians: Dispatch<SetStateAction<Guardian[]>>;
  setLoadError: Dispatch<SetStateAction<string | null>>;
};

export function useGuardianConsentActions({
  guardians,
  setGuardians,
  setLoadError,
}: UseGuardianConsentActionsArgs) {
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
            guardian.id === guardianId
              ? { ...guardian, consentStatus: previous.consentStatus }
              : guardian,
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

  return {
    handleToggleGuardianConsent,
    handleBulkGuardianConsent,
  };
}
