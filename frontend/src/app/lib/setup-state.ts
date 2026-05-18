const SETUP_COMPLETE_KEY = "hangyeol.initialSetupComplete";
const RESIDENTS_COMPLETE_KEY = "hangyeol.setup.residentsComplete";
const GUARDIANS_COMPLETE_KEY = "hangyeol.setup.guardiansComplete";

function writeFlag(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, String(value));
}

export function markResidentSetupComplete() {
  writeFlag(RESIDENTS_COMPLETE_KEY, true);
}

export function markGuardianSetupComplete() {
  writeFlag(GUARDIANS_COMPLETE_KEY, true);
  writeFlag(SETUP_COMPLETE_KEY, true);
}

export function getPostLoginDestination() {
  return "/admin/dashboard";
}
