export function formatGuardianPhoneNumber(phone: string | null | undefined) {
  const value = phone?.trim();
  return value || "전화번호 준비 중";
}

export function buildTelHref(phone: string | null | undefined) {
  const digits = phone?.replace(/[^+\d]/g, "") ?? "";
  return digits ? `tel:${digits}` : null;
}
