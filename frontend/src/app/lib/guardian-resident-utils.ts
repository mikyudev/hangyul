import type { GuardianPortalDetailSummary, GuardianPortalResident } from "./records-api";

export function getResidentFacilityLabel(resident: GuardianPortalResident | null | undefined) {
  return resident?.facilityName?.trim() || "";
}

export function buildGuardianDetailHref(
  resident: GuardianPortalResident,
  detail: GuardianPortalDetailSummary,
) {
  const search = new URLSearchParams({ facilityId: String(resident.facilityId) });
  return `/guardian/portal/residents/${detail.residentId}/details/${detail.detailId}?${search.toString()}`;
}
