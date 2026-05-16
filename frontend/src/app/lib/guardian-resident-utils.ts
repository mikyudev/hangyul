import type { GuardianPortalResident } from "./records-api";

export function getResidentFacilityLabel(resident: GuardianPortalResident | null | undefined) {
  return resident?.facilityName?.trim() || "시설명 확인 중";
}
