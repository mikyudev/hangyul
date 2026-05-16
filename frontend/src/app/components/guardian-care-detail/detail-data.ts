import type {
  GuardianPortalDetail as GuardianPortalDetailResponse,
  GuardianPortalPhotoPage,
} from "../../lib/records-api";
import type { ManagementCareDetailPhoto } from "../../lib/management-api";
import { getSavedFacilityProfile } from "../../lib/facility-profile";

type MealRecord = {
  label: string;
  amount: string;
};

type PhysicalSupportSection = {
  hygieneSupport: boolean;
  bathingSupport: boolean;
  repositioning: boolean;
  mobilitySupport: boolean;
  walkOuting: string;
  toilet: string;
  note: string;
  writer: string;
  meals: MealRecord[];
};

type CognitionSection = {
  cognitionSupport: boolean;
  communication: boolean;
  note: string;
  writer: string;
};

type HealthNursingSection = {
  vital: string;
  healthCare: boolean;
  nursingCare: boolean;
  emergency: boolean;
  note: string;
  writer: string;
};

type RecoveryTrainingSection = {
  program: string;
  dailyTraining: boolean;
  cognitiveTraining: boolean;
  physicalTherapy: boolean;
  note: string;
  writer: string;
};

export type GuardianCareDetail = {
  detailId: string;
  residentId: string;
  residentName: string;
  guardianName: string;
  recordDate: string;
  facilityName: string;
  facilityContactPhone: string | null;
  resident: {
    birthDate: string;
    careGrade: string;
    careNumber: string;
    conditionTags: string[];
    assistiveDeviceTags: string[];
  };
  sections: {
    physicalSupport: PhysicalSupportSection;
    cognition: CognitionSection;
    healthNursing: HealthNursingSection;
    recoveryTraining: RecoveryTrainingSection;
  };
  inOuting: string;
};

export type DetailSectionKey =
  | "basic"
  | "activity"
  | "health"
  | "cognition"
  | "training";

function parsePositiveIntegerParam(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseNumericIdsFromUrl(): {
  residentId: number | null;
  detailId: number | null;
  facilityId: number | null;
} {
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const pathResidentRaw =
    pathParts[0] === "guardian" &&
    pathParts[1] === "portal" &&
    pathParts[2] === "residents"
      ? pathParts[3]
      : "";
  const pathDetailRaw =
    pathParts[0] === "guardian" &&
    pathParts[1] === "portal" &&
    pathParts[2] === "residents" &&
    pathParts[4] === "details"
      ? pathParts[5]
      : "";
  const search = new URLSearchParams(window.location.search);
  const queryResidentRaw = search.get("residentId") ?? "";
  const queryDetailRaw = search.get("detailId") ?? "";
  const queryFacilityRaw = search.get("facilityId") ?? "";
  const residentRaw = queryResidentRaw || pathResidentRaw;
  const detailRaw = queryDetailRaw || pathDetailRaw;

  return {
    residentId: parsePositiveIntegerParam(residentRaw),
    detailId: parsePositiveIntegerParam(detailRaw),
    facilityId: parsePositiveIntegerParam(queryFacilityRaw),
  };
}

export type DetailLoadStatus =
  | "loading"
  | "ready"
  | "forbidden"
  | "notFound"
  | "invalid"
  | "authFailed"
  | "error";
export const DETAIL_PHOTO_PAGE_SIZE = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function child(record: unknown, key: string): unknown {
  return isRecord(record) ? record[key] : undefined;
}

function textValue(value: unknown, fallback = "기록 없음"): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return fallback;
}

function boolValue(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return ["true", "y", "yes", "1", "진행", "있음", "완료"].includes(
      normalized,
    );
  }
  return false;
}

function tagsFrom(...values: unknown[]): string[] {
  const tags = values.flatMap((value) => {
    if (Array.isArray(value))
      return value.map((item) => textValue(item, "")).filter(Boolean);
    return textValue(value, "")
      .split(/[,\s/·]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  });
  return Array.from(new Set(tags));
}

function formatRecordDate(dateText: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
  if (!match) return dateText || "기록일 확인 중";
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "long" }).format(
    date,
  );
  return `${year}년 ${month}월 ${day}일 ${weekday}`;
}

function resolveWalkOuting(physicalSupport: unknown, inOuting: string): string {
  const direct = textValue(child(physicalSupport, "walkOuting"), "");
  if (direct) return direct;

  const walk = boolValue(child(physicalSupport, "walkCompanion"));
  const outing = boolValue(child(physicalSupport, "outingCompanion"));
  if (walk && outing) return "산책 및 외출 동행";
  if (walk) return "산책 동행";
  if (outing) return "외출 동행";
  return inOuting || "외출 없음";
}

function programSummary(
  programs: GuardianPortalDetailResponse["programs"],
  fallback: string,
): string {
  const names = programs
    .filter((program) => program.attended !== false)
    .map((program) =>
      textValue(child(program.programRawData, "programName"), ""),
    )
    .filter(Boolean);
  return names.length > 0 ? names.join(", ") : fallback;
}

export function mapGuardianPortalDetail(
  response: GuardianPortalDetailResponse,
): GuardianCareDetail {
  const current = isRecord(response.currentText) ? response.currentText : {};
  const raw = isRecord(response.rawData) ? response.rawData : {};
  const source = Object.keys(current).length > 0 ? current : raw;
  const resident = child(source, "resident");
  const sections = child(source, "sections");
  const physicalSupport = child(sections, "physicalSupport");
  const cognition = child(sections, "cognitiveCommunication");
  const healthNursing = child(sections, "healthNursing");
  const recoveryTraining = child(sections, "functionalRecovery");
  const inOuting = textValue(child(source, "inOuting"), "외출 없음");
  const walkOuting = resolveWalkOuting(physicalSupport, inOuting);
  const savedFacility = getSavedFacilityProfile();

  return {
    detailId: String(response.detailId),
    residentId: String(response.residentId),
    residentName: response.residentName,
    guardianName: "보호자",
    recordDate: formatRecordDate(response.recordDate),
    facilityName:
      savedFacility?.name ??
      textValue(
        response.facilityName ??
          child(source, "facilityName") ??
          child(raw, "facilityName") ??
          child(resident, "facilityName"),
        "시설",
      ),
    facilityContactPhone:
      savedFacility?.contactPhone ??
      (textValue(
        response.facilityContactPhone ??
          child(source, "facilityContactPhone") ??
          child(source, "contactPhone") ??
          child(raw, "facilityContactPhone") ??
          child(raw, "contactPhone"),
        "",
      ) || null),
    resident: {
      birthDate: textValue(child(resident, "birthDate")),
      careGrade: textValue(child(resident, "careGrade")),
      careNumber: textValue(child(resident, "careNumber")),
      conditionTags: tagsFrom(
        child(resident, "status"),
        child(resident, "condition"),
      ),
      assistiveDeviceTags: tagsFrom(child(resident, "assistiveDevices")),
    },
    sections: {
      physicalSupport: {
        hygieneSupport: boolValue(child(physicalSupport, "hygieneSupport")),
        bathingSupport: boolValue(child(physicalSupport, "bathingSupport")),
        repositioning: boolValue(child(physicalSupport, "repositioning")),
        mobilitySupport: boolValue(child(physicalSupport, "mobilitySupport")),
        walkOuting,
        toilet: textValue(child(physicalSupport, "toiletSupport")),
        note: textValue(
          child(physicalSupport, "specialNote"),
          "식사와 신체활동 기록을 확인했습니다.",
        ),
        writer: textValue(child(physicalSupport, "writer"), "담당자 확인 중"),
        meals: [
          {
            label: "아침",
            amount: textValue(child(physicalSupport, "breakfastMealAmount")),
          },
          {
            label: "점심",
            amount: textValue(child(physicalSupport, "lunchMealAmount")),
          },
          {
            label: "저녁",
            amount: textValue(child(physicalSupport, "dinnerMealAmount")),
          },
        ],
      },
      cognition: {
        cognitionSupport: boolValue(child(cognition, "cognitiveSupport")),
        communication: boolValue(child(cognition, "communicationSupport")),
        note: textValue(
          child(cognition, "specialNote"),
          "인지·정서 지원 특이사항은 없습니다.",
        ),
        writer: textValue(child(cognition, "writer"), "담당자 확인 중"),
      },
      healthNursing: {
        vital: textValue(child(healthNursing, "bloodPressureTemperature")),
        healthCare: boolValue(child(healthNursing, "healthManagement")),
        nursingCare: boolValue(child(healthNursing, "nursingManagement")),
        emergency: boolValue(child(healthNursing, "emergencyService")),
        note: textValue(
          child(healthNursing, "specialNote"),
          "건강 상태 특이사항은 없습니다.",
        ),
        writer: textValue(child(healthNursing, "writer"), "담당자 확인 중"),
      },
      recoveryTraining: {
        program: programSummary(
          response.programs,
          textValue(
            child(recoveryTraining, "programParticipation"),
            "프로그램 기록 없음",
          ),
        ),
        dailyTraining: boolValue(child(recoveryTraining, "adlTraining")),
        cognitiveTraining: boolValue(
          child(recoveryTraining, "cognitiveTraining"),
        ),
        physicalTherapy: boolValue(child(recoveryTraining, "physicalTherapy")),
        note: textValue(
          child(recoveryTraining, "specialNote"),
          "기능회복훈련 특이사항은 없습니다.",
        ),
        writer: textValue(child(recoveryTraining, "writer"), "담당자 확인 중"),
      },
    },
    inOuting,
  };
}

export function normalizeManagementPhotoPage(page: {
  detailId: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  photos: ManagementCareDetailPhoto[];
}): GuardianPortalPhotoPage {
  return {
    ...page,
    photos: page.photos.map((photo) => ({
      ...photo,
      uploadedAt: photo.uploadedAt ?? "",
    })),
  };
}
