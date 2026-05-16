import type { Guardian, Resident } from "./types";
import type { ConsentStatus, GuardianSummary, ResidentSummary } from "../../lib/management-api";
// ─── 백엔드 ↔ UI 타입 매퍼 ──────────────────────────────────────────────────────

export function deriveFloor(room: string | null | undefined): string {
  if (!room) return "층 미정";
  const trimmed = room.trim();
  if (!trimmed) return "층 미정";
  // "301호" → "3층", "1502호" → "15층" (앞 1~2자리 숫자 + "층")
  const match = trimmed.match(/^(\d{1,2})\d{2}/);
  if (match) return `${match[1]}층`;
  // "A-12" 등 영문/특수기호로 시작 → 치매안심 동
  if (/^[A-Za-z]/.test(trimmed)) return "치매안심";
  return "기타";
}

export function dotDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.replaceAll("-", ".");
}

export function mapResident(r: ResidentSummary, guardianIds: string[]): Resident {
  return {
    id: String(r.residentId),
    name: r.name,
    floor: deriveFloor(r.room),
    room: r.room ?? "",
    birthDate: r.birthDate ? dotDate(r.birthDate) : "1900.01.01",
    admissionDate: dotDate(r.admittedAt),
    guardianIds,
  };
}

export function mapGuardian(
  g: GuardianSummary,
  residentId: string,
  relationship: string | null,
  consentStatus: ConsentStatus,
): Guardian {
  return {
    id: String(g.guardianId),
    name: g.name,
    relation: relationship ?? "가족",
    phone: g.phone,
    residentId,
    consentStatus,
  };
}

// 입력된 "YYYY.MM.DD" 형식을 백엔드가 기대하는 "YYYY-MM-DD"로 변환
export function toIsoDate(dot: string | null | undefined): string | null {
  if (!dot) return null;
  const trimmed = dot.trim();
  if (!trimmed) return null;
  return trimmed.replaceAll(".", "-");
}

export type InnerTab = "residents" | "guardians";
export type GuardianStatusFilter = "전체" | ConsentStatus;
export type GuardianCountFilter = "전체" | "0명" | "1명" | "2명 이상";
export type GuardianConsentToggleValue = "CONSENTED" | "REVOKED";
export type SortDirection = "asc" | "desc";
export type ResidentSortKey =
  | "name"
  | "age"
  | "admissionDate"
  | "floor"
  | "room"
  | "guardianCount";
export type GuardianSortKey = "name" | "relation" | "status";
export type ResidentModalMode = "resident" | "guardian" | null;
export type DeleteTarget = {
  kind: "resident" | "guardian";
  id: string;
  name: string;
};

export const pageSize = 10;
export const consentStatusOptions: ConsentStatus[] = ["CONSENTED", "REVOKED", "PENDING", "MATCHING_FAILED"];
export const consentStatusLabel: Record<ConsentStatus, string> = {
  CONSENTED: "수신 승인",
  REVOKED: "수신 거절",
  PENDING: "확인 대기",
  MATCHING_FAILED: "매칭 실패",
};
export const dateInputPattern = "\\d{4}\\.\\d{2}\\.\\d{2}";

export const emptyResidentDraft = (): Omit<Resident, "id" | "guardianIds"> => ({
  name: "",
  floor: "2층",
  room: "",
  birthDate: "1940.01.01",
  admissionDate: "2026.05.04",
});

export const emptyGuardianDraft = (residentId: string): Omit<Guardian, "id"> => ({
  name: "",
  relation: "가족",
  phone: "",
  residentId,
  consentStatus: "PENDING",
});

export const consentStatusClass: Record<ConsentStatus, string> = {
  CONSENTED: "bg-[#E9F1EC] text-[#3F7251]",
  REVOKED: "bg-[#FCEEEE] text-[#B23A3A]",
  PENDING: "bg-[#FFF2DA] text-[#9A661F]",
  MATCHING_FAILED: "bg-[#F4F6F9] text-[#4E5866]",
};

export const residentSortLabels: Record<ResidentSortKey, string> = {
  name: "이름",
  age: "나이",
  admissionDate: "입소일",
  floor: "층",
  room: "호실",
  guardianCount: "보호자",
};

export const guardianSortLabels: Record<GuardianSortKey, string> = {
  name: "보호자명",
  relation: "관계",
  status: "상태",
};

export function getAge(birthDate: string) {
  const [year, month, day] = birthDate.split(".").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const birthdayPassed =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);

  if (!birthdayPassed) {
    age -= 1;
  }

  return age;
}

export function dateValue(date: string) {
  return new Date(date.replaceAll(".", "-")).getTime();
}

export function compareText(a: string, b: string) {
  return a.localeCompare(b, "ko-KR", { numeric: true });
}

export function isValidDateText(value: string) {
  if (!/^\d{4}\.\d{2}\.\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split(".").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
