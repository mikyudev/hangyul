import type { ConsentStatus } from "../../lib/management-api";

export type ResidentStatus = "일반" | "특이사항" | "검토 필요";
export type MessageChannel = "알림톡" | "문자";

export type Resident = {
  id: string;
  name: string;
  floor: string;
  room: string;
  birthDate: string;
  admissionDate: string;
  careLevel: string;
  status: ResidentStatus;
  guardianIds: string[];
};

export type Guardian = {
  id: string;
  name: string;
  relation: string;
  phone: string;
  residentId: string;
  channel: MessageChannel;
  consentStatus: ConsentStatus;
  lastSent: string;
};
