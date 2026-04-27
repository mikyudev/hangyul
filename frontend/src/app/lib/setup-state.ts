export type SetupStep = "residents" | "guardians";

const SETUP_COMPLETE_KEY = "hangyeol.initialSetupComplete";
const RESIDENTS_COMPLETE_KEY = "hangyeol.setup.residentsComplete";
const GUARDIANS_COMPLETE_KEY = "hangyeol.setup.guardiansComplete";

function readFlag(key: string) {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(key) === "true";
}

function writeFlag(key: string, value: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, String(value));
}

export function isInitialSetupComplete() {
  return readFlag(SETUP_COMPLETE_KEY);
}

export function isResidentSetupComplete() {
  return readFlag(RESIDENTS_COMPLETE_KEY);
}

export function isGuardianSetupComplete() {
  return readFlag(GUARDIANS_COMPLETE_KEY);
}

export function markResidentSetupComplete() {
  writeFlag(RESIDENTS_COMPLETE_KEY, true);
}

export function markGuardianSetupComplete() {
  writeFlag(GUARDIANS_COMPLETE_KEY, true);
  writeFlag(SETUP_COMPLETE_KEY, true);
}

export function getRequiredSetupPath() {
  if (isInitialSetupComplete()) return "/admin/dashboard";
  if (!isResidentSetupComplete()) return "/admin/setup/residents";
  if (!isGuardianSetupComplete()) return "/admin/setup/guardians";
  return "/admin/dashboard";
}

export function getPostLoginDestination() {
  return isInitialSetupComplete() ? "/admin/dashboard" : getRequiredSetupPath();
}
