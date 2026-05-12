import type { ConsentStatus } from "../../lib/management-api";

export type Resident = {
  id: string;
  name: string;
  floor: string;
  room: string;
  birthDate: string;
  admissionDate: string;
  guardianIds: string[];
};

export type Guardian = {
  id: string;
  name: string;
  relation: string;
  phone: string;
  residentId: string;
  consentStatus: ConsentStatus;
};
