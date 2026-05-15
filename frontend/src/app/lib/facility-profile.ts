import type { FacilityDetail } from "./management-api";

const FACILITY_PROFILE_KEY = "hangyeol.facility.profile";

export const FACILITY_PROFILE_CHANGE_EVENT = "hangyeol:facility-profile-change";

export type SavedFacilityProfile = {
  facilityId: number | null;
  name: string;
  contactPhone: string | null;
  contactEmail: string | null;
  contractStartedAt: string;
  contractEndedAt: string | null;
  sendTime: string | null;
  savedAt: number;
};

type FacilityProfileReadinessTarget = Pick<
  FacilityDetail,
  "name" | "contactPhone" | "contactEmail" | "contractStartedAt"
>;

function normalizeText(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function emitFacilityProfileChange() {
  window.dispatchEvent(new Event(FACILITY_PROFILE_CHANGE_EVENT));
}

export function saveFacilityProfile(profile: FacilityDetail) {
  if (typeof window === "undefined") return;

  const payload: SavedFacilityProfile = {
    facilityId: typeof profile.facilityId === "number" ? profile.facilityId : null,
    name: profile.name.trim(),
    contactPhone: normalizeText(profile.contactPhone),
    contactEmail: normalizeText(profile.contactEmail),
    contractStartedAt: profile.contractStartedAt,
    contractEndedAt: normalizeText(profile.contractEndedAt),
    sendTime: normalizeText(profile.sendTime),
    savedAt: Date.now(),
  };

  window.localStorage.setItem(FACILITY_PROFILE_KEY, JSON.stringify(payload));
  emitFacilityProfileChange();
}

export function getSavedFacilityProfile(): SavedFacilityProfile | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(FACILITY_PROFILE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<SavedFacilityProfile>;
    const name = normalizeText(parsed.name);
    const contactPhone = normalizeText(parsed.contactPhone);
    const contractStartedAt = normalizeText(parsed.contractStartedAt);
    if (!name || !contactPhone || !contractStartedAt) return null;

    return {
      facilityId: typeof parsed.facilityId === "number" ? parsed.facilityId : null,
      name,
      contactPhone,
      contactEmail: normalizeText(parsed.contactEmail),
      contractStartedAt,
      contractEndedAt: normalizeText(parsed.contractEndedAt),
      sendTime: normalizeText(parsed.sendTime),
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function isFacilityDetailReady(profile: FacilityProfileReadinessTarget | null) {
  if (!profile) return false;
  return Boolean(
    normalizeText(profile.name) &&
      normalizeText(profile.contactPhone) &&
      normalizeText(profile.contractStartedAt),
  );
}

export function isFacilityProfileReady() {
  return getSavedFacilityProfile() !== null;
}
