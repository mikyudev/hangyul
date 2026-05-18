import type {
  ConsentStatus,
  GuardianDetail as ApiGuardianDetail,
  ResidentDetail as ApiResidentDetail,
} from "../../lib/management-api";
import type { GuardianProfile, MessageChannel, ResidentProfile, ResidentStatus } from "./types";

export const residentStatusOptions: ResidentStatus[] = ["일반", "특이사항", "검토 필요"];
export const consentStatusOptions: ConsentStatus[] = ["CONSENTED", "REVOKED", "PENDING", "MATCHING_FAILED"];
export const channelOptions: MessageChannel[] = ["알림톡", "문자"];
export const careLevelOptions = [
  "장기요양 1등급",
  "장기요양 2등급",
  "장기요양 3등급",
  "장기요양 4등급",
  "장기요양 5등급",
  "인지지원",
];

export function deriveFloor(room: string | null | undefined): string {
  if (!room) return "층 미정";
  const trimmed = room.trim();
  if (!trimmed) return "층 미정";
  const match = trimmed.match(/^(\d{1,2})\d{2}/);
  if (match) return `${match[1]}층`;
  if (/^[A-Za-z]/.test(trimmed)) return "치매안심";
  return "기타";
}

export function dotDate(iso: string | null | undefined): string {
  return iso ? iso.replaceAll("-", ".") : "";
}

export function backendToResident(detail: ApiResidentDetail): ResidentProfile {
  return {
    id: String(detail.residentId),
    name: detail.name,
    floor: deriveFloor(detail.room),
    room: detail.room ?? "",
    birthDate: detail.birthDate ? dotDate(detail.birthDate) : "1900.01.01",
    admissionDate: dotDate(detail.admittedAt),
    careLevel: "장기요양 등급 미정",
    status: "일반",
    guardianIds: detail.guardians.map((g) => String(g.guardianId)),
  };
}

export function backendToGuardian(
  detail: ApiGuardianDetail,
  linkedResidentId: string,
  relationship: string | null,
  consentStatus: ConsentStatus | null = null,
): GuardianProfile {
  return {
    id: String(detail.guardianId),
    name: detail.name,
    relation: relationship ?? "가족",
    phone: detail.phone,
    residentId: linkedResidentId,
    channel: "알림톡",
    consentStatus: consentStatus ?? "PENDING",
    lastSent: "미발송",
  };
}

export function getEntityId() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return decodeURIComponent(parts[parts.length - 1] ?? "");
}
