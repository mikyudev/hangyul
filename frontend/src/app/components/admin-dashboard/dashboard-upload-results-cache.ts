import type {
  GuardianBaseUploadResult,
  ResidentBaseUploadResult,
} from "../../lib/records-api";

type DashboardUploadResults = {
  residents: ResidentBaseUploadResult | null;
  guardians: GuardianBaseUploadResult | null;
};

type DashboardUploadResultsCache = DashboardUploadResults & {
  savedAt: number;
  version: 1;
};

const dashboardUploadResultsKey = "hangyeol:dashboard-upload-results";
const dashboardUploadResultsMaxAgeMs = 30 * 60 * 1000;

export function readDashboardUploadResults(): DashboardUploadResults {
  if (typeof window === "undefined") {
    return { residents: null, guardians: null };
  }
  try {
    const raw = window.sessionStorage.getItem(dashboardUploadResultsKey);
    if (!raw) return { residents: null, guardians: null };
    const parsed = JSON.parse(raw) as Partial<DashboardUploadResultsCache>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== "number" ||
      Date.now() - parsed.savedAt > dashboardUploadResultsMaxAgeMs
    ) {
      window.sessionStorage.removeItem(dashboardUploadResultsKey);
      return { residents: null, guardians: null };
    }
    return {
      residents: parsed.residents ?? null,
      guardians: parsed.guardians ?? null,
    };
  } catch {
    return { residents: null, guardians: null };
  }
}

export function writeDashboardUploadResults(results: DashboardUploadResults) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      dashboardUploadResultsKey,
      JSON.stringify({ ...results, savedAt: Date.now(), version: 1 }),
    );
  } catch {
    // Upload summaries are a UI convenience; failing to cache them should not block uploads.
  }
}
