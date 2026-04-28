export type SetupKind = "residents" | "guardians";

export type ValidationStatus =
  | "정상 등록 가능"
  | "중복 의심"
  | "필수값 누락"
  | "형식 오류"
  | "입소자 연결 필요"
  | "중복 연결 의심"
  | "수동 확인 필요";

export type ResidentPreviewRow = {
  id: number;
  name: string;
  birthDate: string;
  gender: string;
  room: string;
  admissionDate: string;
  status: string;
  validation: ValidationStatus;
};

export type GuardianPreviewRow = {
  id: number;
  name: string;
  phone: string;
  relation: string;
  residentName: string;
  channel: string;
  status: string;
  validation: ValidationStatus;
};

export type PreviewFilter = "all" | "valid" | "needsReview" | "duplicate";
