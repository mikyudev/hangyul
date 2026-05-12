import {
  Activity,
  ArrowLeft,
  Brain,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  HeartPulse,
  Home,
  Phone,
  ShieldCheck,
  Thermometer,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import {
  getGuardianPortalDetail,
  listGuardianPortalDetailPhotos,
  type GuardianPortalDetail as GuardianPortalDetailResponse,
  type GuardianPortalPhotoItem,
} from "../lib/records-api";
import { ApiError } from "../lib/api-client";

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

type GuardianCareDetail = {
  detailId: string;
  residentId: string;
  residentName: string;
  guardianName: string;
  recordDate: string;
  facilityName: string;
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

type DetailSectionKey =
  | "basic"
  | "activity"
  | "health"
  | "cognition"
  | "training";

const defaultDetailData: GuardianCareDetail = {
  detailId: "report3",
  residentId: "3",
  residentName: "고아라",
  guardianName: "보호자",
  recordDate: "2026년 04월 30일 목요일",
  facilityName: "체험시설요양원",
  resident: {
    birthDate: "1945.08.15",
    careGrade: "등급외",
    careNumber: "L3636••••837",
    conditionTags: [
      "준와상",
      "치매",
      "고혈압",
      "당뇨",
      "수면장애",
      "골절 후유증",
    ],
    assistiveDeviceTags: ["틀니"],
  },
  sections: {
    physicalSupport: {
      hygieneSupport: true,
      bathingSupport: false,
      repositioning: true,
      mobilitySupport: true,
      walkOuting: "산책·외출 동행 없음",
      toilet: "기록 없음",
      note: "실내 보행 보조를 1회 진행했습니다. 이동 시에도 큰 무리는 없었습니다.",
      writer: "요양보호사 신○○",
      meals: [
        { label: "아침", amount: "밥 1공기 섭취" },
        { label: "점심", amount: "밥 1공기 섭취" },
        { label: "저녁", amount: "기록 없음" },
      ],
    },
    cognition: {
      cognitionSupport: true,
      communication: false,
      note: "대화 중 핵심 내용은 이해했지만 세부 안내가 필요했습니다. 응답 속도는 평소보다 다소 느렸습니다.",
      writer: "요양보호사 안○○",
    },
    healthNursing: {
      vital: "기록 없음",
      healthCare: false,
      nursingCare: true,
      emergency: false,
      note: "금일 상태는 전반적으로 안정적이었습니다. 특이 불편 호소는 없었습니다.",
      writer: "간호사 임○○",
    },
    recoveryTraining: {
      program: "근력 유지 운동 10분 참여",
      dailyTraining: true,
      cognitiveTraining: false,
      physicalTherapy: false,
      note: "기본동작과 일상생활 동작 훈련을 중심으로 무리 없이 진행했습니다.",
      writer: "담당자 확인 중",
    },
  },
  inOuting: "외출 1시간",
};

const detailOverrides: Record<string, GuardianCareDetail> = {
  "1": {
    ...defaultDetailData,
    detailId: "report1",
    residentId: "1",
    residentName: "김0술",
    resident: {
      birthDate: "1922.01.24",
      careGrade: "2등급",
      careNumber: "L1012••••521",
      conditionTags: ["와상", "산책", "외출 없음", "보행 부축"],
      assistiveDeviceTags: [],
    },
    sections: {
      physicalSupport: {
        hygieneSupport: true,
        bathingSupport: true,
        repositioning: true,
        mobilitySupport: true,
        walkOuting: "산책 및 외출 동행",
        toilet: "대변 1회, 소변 5회",
        note: "식사 보조를 진행했고 보행 시에는 부축이 필요했습니다. 오후에는 안정적으로 휴식했습니다.",
        writer: "요양보호사 김○○",
        meals: [
          { label: "아침", amount: "죽 2/3공기 섭취" },
          { label: "점심", amount: "밥 1/2공기 섭취" },
          { label: "저녁", amount: "밥 2/3공기 섭취" },
        ],
      },
      cognition: {
        cognitionSupport: true,
        communication: true,
        note: "대화는 가능했지만 반복 안내가 필요했습니다. 급격한 기분 변화는 없었습니다.",
        writer: "요양보호사 박○○",
      },
      healthNursing: {
        vital: "132/89 · 36.5℃",
        healthCare: true,
        nursingCare: true,
        emergency: true,
        note: "식후 컨디션은 안정적이었고 어지럼 호소는 없었습니다. 수분 섭취를 권유했습니다.",
        writer: "간호사 최○○",
      },
      recoveryTraining: {
        program: "관절운동 및 근력운동 20분 참여",
        dailyTraining: true,
        cognitiveTraining: true,
        physicalTherapy: true,
        note: "상지 관절운동을 15분 진행했습니다. 운동 후에는 피로감이 완화되었습니다.",
        writer: "물리치료사 이○○",
      },
    },
    inOuting: "외출 없음",
  },
  "2": {
    ...defaultDetailData,
    detailId: "report2",
    residentId: "2",
    residentName: "고길동",
    resident: {
      birthDate: "1930.01.01",
      careGrade: "1등급",
      careNumber: "L1111••••111",
      conditionTags: ["기저귀", "체위변경", "혈압 관찰"],
      assistiveDeviceTags: ["기저귀"],
    },
    sections: {
      physicalSupport: {
        hygieneSupport: true,
        bathingSupport: false,
        repositioning: true,
        mobilitySupport: false,
        walkOuting: "산책·외출 동행 없음",
        toilet: "대변 0회, 소변 6회",
        note: "체위변경을 2시간 간격으로 시행했습니다. 식사 후에는 큰 불편 호소가 없었습니다.",
        writer: "요양보호사 정○○",
        meals: [
          { label: "아침", amount: "미음 1공기 섭취" },
          { label: "점심", amount: "기록 없음" },
          { label: "저녁", amount: "저녁식 1/2공기 섭취" },
        ],
      },
      cognition: {
        cognitionSupport: true,
        communication: false,
        note: "인지관리 지원을 진행했습니다.",
        writer: "담당자 확인 중",
      },
      healthNursing: {
        vital: "146/92 · 36.7℃",
        healthCare: true,
        nursingCare: false,
        emergency: false,
        note: "오후에는 혈압이 다소 높게 확인되어 간호 관찰을 지속했습니다. 안정을 위해 휴식을 권했습니다.",
        writer: "간호사 윤○○",
      },
      recoveryTraining: {
        program: "인지기능향상훈련 진행",
        dailyTraining: false,
        cognitiveTraining: true,
        physicalTherapy: false,
        note: "인지 활동 중심으로 짧게 진행했습니다.",
        writer: "담당자 확인 중",
      },
    },
    inOuting: "외출 없음",
  },
  "3": defaultDetailData,
  "4": {
    ...defaultDetailData,
    detailId: "report4",
    residentId: "4",
    residentName: "김O철",
    resident: {
      birthDate: "1940.01.11",
      careGrade: "3등급",
      careNumber: "L2125••••033",
      conditionTags: ["기록 대기"],
      assistiveDeviceTags: [],
    },
    sections: {
      physicalSupport: {
        hygieneSupport: false,
        bathingSupport: false,
        repositioning: false,
        mobilitySupport: false,
        walkOuting: "산책·외출 동행 없음",
        toilet: "기록 없음",
        note: "금일 상세 케어 기록이 아직 작성되지 않았습니다.",
        writer: "담당자 확인 중",
        meals: [
          { label: "아침", amount: "기록 없음" },
          { label: "점심", amount: "기록 없음" },
          { label: "저녁", amount: "기록 없음" },
        ],
      },
      cognition: {
        cognitionSupport: false,
        communication: false,
        note: "인지·의사소통 기록이 아직 없습니다.",
        writer: "담당자 확인 중",
      },
      healthNursing: {
        vital: "기록 없음",
        healthCare: false,
        nursingCare: false,
        emergency: false,
        note: "건강·간호 기록이 아직 없습니다.",
        writer: "담당자 확인 중",
      },
      recoveryTraining: {
        program: "기록 없음",
        dailyTraining: false,
        cognitiveTraining: false,
        physicalTherapy: false,
        note: "기능회복훈련 기록이 아직 없습니다.",
        writer: "담당자 확인 중",
      },
    },
    inOuting: "기록 없음",
  },
};

const detailRecordDates: Record<string, string> = {
  "report1-0429": "2026년 04월 29일 수요일",
  "report1-0428": "2026년 04월 28일 화요일",
  "report2-0429": "2026년 04월 29일 수요일",
  "report3-0429": "2026년 04월 29일 수요일",
};

function getSelectedDetailData() {
  const search = new URLSearchParams(window.location.search);
  const queryResidentId = search.get("residentId") ?? "";
  const queryDetailId = search.get("detailId") ?? "";
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const pathResidentId =
    pathParts[0] === "guardian" &&
    pathParts[1] === "portal" &&
    pathParts[2] === "residents"
      ? pathParts[3]
      : "";
  const pathDetailId =
    pathParts[0] === "guardian" &&
    pathParts[1] === "portal" &&
    pathParts[2] === "residents" &&
    pathParts[4] === "details"
      ? pathParts[5]
      : "";
  const selectedDetailId = queryDetailId || pathDetailId;
  const selectedData =
    detailOverrides[queryResidentId || pathResidentId] ?? defaultDetailData;

  if (!selectedDetailId) return selectedData;

  return {
    ...selectedData,
    detailId: selectedDetailId,
    recordDate: detailRecordDates[selectedDetailId] ?? selectedData.recordDate,
  };
}

function TinyIconButton({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] shadow-[0_10px_26px_-22px_rgba(17,24,39,0.45)]"
    >
      {children}
    </button>
  );
}

function InfoChip({
  children,
  largeText = false,
}: {
  children: string;
  largeText?: boolean;
}) {
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-full border border-[#E5E7EB] bg-white px-3 leading-none text-[#4B5563] ${
        largeText ? "text-[15px]" : "text-[14px]"
      }`}
    >
      {children}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  largeText = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  largeText?: boolean;
}) {
  return (
    <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center gap-2 text-[#6B7280]">
        <Icon className="h-4 w-4" />
        <span className={largeText ? "text-[14px]" : "text-[13px]"}>
          {label}
        </span>
      </div>
      <p
        className={`mt-2 break-keep leading-snug text-[#111827] ${
          largeText ? "text-[17px]" : "text-[16px]"
        }`}
        style={{ fontWeight: 760 }}
      >
        {value}
      </p>
    </div>
  );
}

function SectionCard({
  eyebrow,
  title,
  icon: Icon,
  children,
  largeText = false,
}: {
  eyebrow: string;
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  largeText?: boolean;
}) {
  return (
    <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-5 shadow-[0_18px_44px_-36px_rgba(17,24,39,0.24)]">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#F3F4F6] text-[#374151]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p
            className={`text-[#6B7280] ${largeText ? "text-[14px]" : "text-[13px]"}`}
          >
            {eyebrow}
          </p>
          <h2
            className={`mt-0.5 break-keep leading-snug text-[#111827] ${
              largeText ? "text-[22px]" : "text-[20px]"
            }`}
            style={{ fontWeight: 800 }}
          >
            {title}
          </h2>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NoteList({
  notes,
  largeText = false,
}: {
  notes: string[];
  largeText?: boolean;
}) {
  return (
    <ul className="space-y-2.5">
      {notes.filter(Boolean).map((note) => (
        <li
          key={note}
          className={`flex gap-2 break-keep leading-relaxed text-[#374151] ${
            largeText ? "text-[17px]" : "text-[15px]"
          }`}
        >
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#4B5563]" />
          <span>{note}</span>
        </li>
      ))}
    </ul>
  );
}

function CheckRow({
  label,
  checked,
  largeText = false,
}: {
  label: string;
  checked: boolean;
  largeText?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[8px] bg-[#F4F4F5] px-3 py-2.5">
      <span
        className={`break-keep text-[#4B5563] ${largeText ? "text-[16px]" : "text-[14px]"}`}
      >
        {label}
      </span>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 ${largeText ? "text-[14px]" : "text-[12px]"} ${
          checked ? "bg-[#111827] text-white" : "bg-[#E5E7EB] text-[#6B7280]"
        }`}
        style={{ fontWeight: 760 }}
      >
        {checked ? "진행" : "미진행"}
      </span>
    </div>
  );
}

function StaffRow({
  label,
  value,
  largeText = false,
}: {
  label: string;
  value: string;
  largeText?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p
          className={`text-[#6B7280] ${largeText ? "text-[14px]" : "text-[13px]"}`}
        >
          {label}
        </p>
        <p
          className={`mt-0.5 truncate text-[#111827] ${largeText ? "text-[17px]" : "text-[16px]"}`}
          style={{ fontWeight: 760 }}
        >
          {value || "담당자 확인 중"}
        </p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
    </div>
  );
}

function parseNumericIdsFromUrl(): {
  residentId: number | null;
  detailId: number | null;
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
  const residentRaw = queryResidentRaw || pathResidentRaw;
  const detailRaw = queryDetailRaw || pathDetailRaw;
  const residentNum = Number(residentRaw);
  const detailNum = Number(detailRaw);
  return {
    residentId:
      Number.isFinite(residentNum) && residentNum > 0 ? residentNum : null,
    detailId: Number.isFinite(detailNum) && detailNum > 0 ? detailNum : null,
  };
}

type AuthzStatus = "loading" | "authorized" | "forbidden" | "error" | "invalid";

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

function mapGuardianPortalDetail(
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

  return {
    detailId: String(response.detailId),
    residentId: String(response.residentId),
    residentName: response.residentName,
    guardianName: "보호자",
    recordDate: formatRecordDate(response.recordDate),
    facilityName: textValue(child(resident, "facilityName"), "시설"),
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

export function GuardianCareDetailPage() {
  const [activeSection, setActiveSection] = useState<DetailSectionKey | null>(
    "activity",
  );
  const [showAllSections, setShowAllSections] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const isReviewSample = window.location.pathname === "/care-report";
  const [authzStatus, setAuthzStatus] = useState<AuthzStatus>(
    isReviewSample ? "authorized" : "loading",
  );
  const [detailData, setDetailData] = useState<GuardianCareDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState(false);
  const [photos, setPhotos] = useState<GuardianPortalPhotoItem[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosError, setPhotosError] = useState(false);

  useEffect(() => {
    if (isReviewSample) return;
    const { residentId, detailId } = parseNumericIdsFromUrl();
    if (residentId === null || detailId === null) {
      setAuthzStatus("invalid");
      return;
    }
    let cancelled = false;
    getGuardianPortalDetail(residentId, detailId)
      .then(() => {
        if (!cancelled) setAuthzStatus("authorized");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setAuthzStatus("forbidden");
        } else if (err instanceof ApiError && err.status === 401) {
          // api-client가 카카오 로그인으로 리다이렉트하므로 별도 처리 없음.
        } else {
          setAuthzStatus("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isReviewSample]);

  useEffect(() => {
    if (authzStatus !== "authorized") return;
    const { residentId, detailId } = parseNumericIdsFromUrl();
    if (residentId === null || detailId === null) {
      setDetailLoading(false);
      setDetailError(true);
      return;
    }

    let cancelled = false;
    setDetailLoading(true);
    setDetailError(false);
    setPhotosLoading(true);
    setPhotosError(false);

    getGuardianPortalDetail(residentId, detailId)
      .then((detail) => {
        if (!cancelled) {
          setDetailData(mapGuardianPortalDetail(detail));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailError(true);
          setDetailData(null);
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    listGuardianPortalDetailPhotos(residentId, detailId)
      .then((page) => {
        if (!cancelled) setPhotos(page.photos);
      })
      .catch(() => {
        if (!cancelled) setPhotosError(true);
      })
      .finally(() => {
        if (!cancelled) setPhotosLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authzStatus]);

  if (authzStatus === "loading") {
    return (
      <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
        불러오는 중입니다.
      </div>
    );
  }

  if (authzStatus === "forbidden") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          열람 권한이 없습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          해당 어르신의 보호자만 이 페이지를 확인할 수 있습니다.
        </p>
      </div>
    );
  }

  if (authzStatus === "invalid") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          잘못된 링크입니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          링크 주소를 다시 확인해 주세요.
        </p>
      </div>
    );
  }

  if (authzStatus === "error") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          상세 정보를 불러오지 못했습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
    );
  }

  if (detailLoading || detailError || detailData === null) {
    return (
      <div className="min-h-[var(--app-vh)] bg-[#F7F7F8] text-[#111827]">
        <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-[#F7F7F8]/95 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-[520px] items-center justify-between px-4">
            <TinyIconButton label="뒤로가기">
              <ArrowLeft className="h-5 w-5" />
            </TinyIconButton>
            <div className="min-w-0 flex-1 px-2 text-center">
              <p className="truncate text-[12px] text-[#6B7280]">
                한결 알림톡 상세 정보
              </p>
              <p
                className="truncate text-[16px] text-[#111827]"
                style={{ fontWeight: 800 }}
              >
                오늘 어르신 소식
              </p>
            </div>
            <span className="h-11 w-11" />
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(var(--app-vh)-64px)] w-full max-w-[520px] items-center px-4 py-10">
          <section className="w-full rounded-[8px] border border-[#E5E7EB] bg-white p-8 text-center shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
            {detailLoading ? (
              <>
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#E5E7EB] border-t-[#111827]" />
                <h1
                  className="mt-5 text-[22px] text-[#111827]"
                  style={{ fontWeight: 820 }}
                >
                  상세 기록을 불러오는 중입니다
                </h1>
              </>
            ) : (
              <>
                <ShieldCheck className="mx-auto h-10 w-10 text-[#9CA3AF]" />
                <h1
                  className="mt-5 text-[22px] text-[#111827]"
                  style={{ fontWeight: 820 }}
                >
                  확인할 상세 기록이 없습니다
                </h1>
                <p className="mt-3 break-keep text-[15px] leading-relaxed text-[#6B7280]">
                  알림톡 발송 후 생성된 상세 링크에서만 보호자용 기록을 확인할
                  수 있습니다.
                </p>
              </>
            )}
          </section>
        </main>
      </div>
    );
  }

  const physical = detailData.sections.physicalSupport;
  const cognition = detailData.sections.cognition;
  const health = detailData.sections.healthNursing;
  const recovery = detailData.sections.recoveryTraining;
  const mealRecordCount = physical.meals.filter(
    (meal) => meal.amount !== "기록 없음",
  ).length;
  const statusItems = [
    {
      label: "식사",
      value: mealRecordCount > 0 ? "식사 기록 있음" : "기록 없음",
      icon: Utensils,
    },
    { label: "활동", value: detailData.inOuting, icon: Activity },
    {
      label: "건강",
      value: health.note.includes("안정") ? "안정적" : "확인 필요",
      icon: HeartPulse,
    },
    {
      label: "간호",
      value: health.nursingCare ? "간호관리 진행" : "기록 없음",
      icon: ShieldCheck,
    },
  ];
  const detailSections: Array<{
    key: DetailSectionKey;
    label: string;
    summary: string;
    icon: LucideIcon;
  }> = [
    {
      key: "basic",
      label: "기본",
      summary: `${detailData.resident.careGrade} · ${detailData.inOuting}`,
      icon: Camera,
    },
    {
      key: "activity",
      label: "식사활동",
      summary: `${mealRecordCount}끼 식사 · ${physical.walkOuting}`,
      icon: Utensils,
    },
    {
      key: "health",
      label: "건강간호",
      summary: health.vital,
      icon: HeartPulse,
    },
    {
      key: "cognition",
      label: "인지정서",
      summary: cognition.cognitionSupport ? "인지 지원 진행" : "기록 없음",
      icon: Brain,
    },
    {
      key: "training",
      label: "훈련",
      summary: recovery.program,
      icon: Dumbbell,
    },
  ];
  const selectedSection = detailSections.find(
    (section) => section.key === activeSection,
  );
  const shouldShowSection = (key: DetailSectionKey) =>
    showAllSections || activeSection === key;

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F7F7F8] text-[#111827]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-[#F7F7F8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[520px] items-center justify-between px-4">
          <TinyIconButton label="뒤로가기">
            <ArrowLeft className="h-5 w-5" />
          </TinyIconButton>
          <div className="min-w-0 flex-1 px-2 text-center">
            <p
              className={`truncate text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
            >
              한결 알림톡 상세 정보
            </p>
            <p
              className={`truncate text-[#111827] ${largeText ? "text-[17px]" : "text-[16px]"}`}
              style={{ fontWeight: 800 }}
            >
              오늘 어르신 소식
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLargeText((current) => !current)}
              aria-label={largeText ? "기본 글자 크기" : "큰 글자 크기"}
              aria-pressed={largeText}
              className={`flex h-10 w-10 items-center justify-center rounded-full border text-[14px] transition ${
                largeText
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E7EB] bg-white text-[#374151]"
              }`}
              style={{ fontWeight: 840 }}
            >
              {largeText ? "가-" : "가+"}
            </button>
            <button
              type="button"
              onClick={() => setShowAllSections((current) => !current)}
              className={`flex h-10 items-center justify-center rounded-full border px-3 text-[12px] transition ${
                showAllSections
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E7EB] bg-white text-[#374151]"
              }`}
              style={{ fontWeight: 780 }}
            >
              {showAllSections ? "접기" : "전체"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[520px] px-4 pb-10 pt-4">
        <section className="overflow-hidden rounded-[8px] bg-[#1F2937] text-white shadow-[0_24px_60px_-40px_rgba(17,24,39,0.72)]">
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[13px] text-[#E5E7EB]">
                <CalendarDays className="h-3.5 w-3.5" />
                {detailData.recordDate}
              </span>
            </div>

            <h1
              className={`mt-4 break-keep leading-tight text-white ${largeText ? "text-[31px]" : "text-[28px]"}`}
              style={{ fontWeight: 860 }}
            >
              {detailData.guardianName}님,
              <br />
              {detailData.residentName} 어르신의 오늘 케어 기록입니다.
            </h1>

            <p
              className={`mt-4 break-keep leading-relaxed text-[#D1D5DB] ${largeText ? "text-[16px]" : "text-[15px]"}`}
            >
              아침과 점심 식사는 각각 1공기씩 드셨고, 실내 보행 보조와 근력 유지
              운동을 무리 없이 진행했습니다.
            </p>
          </div>

          <div className="grid grid-cols-2 border-t border-white/10">
            {statusItems.map((item) => (
              <div
                key={item.label}
                className="border-r border-t border-white/10 p-4 first:border-t-0 even:border-r-0"
              >
                <div
                  className={`flex items-center gap-2 text-[#D1D5DB] ${largeText ? "text-[13px]" : "text-[12px]"}`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </div>
                <p
                  className={`mt-1 break-keep text-white ${largeText ? "text-[15px]" : "text-[14px]"}`}
                  style={{ fontWeight: 760 }}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p
                className={`text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
              >
                오늘 기록 요약
              </p>
              <h2
                className={`mt-1 text-[#111827] ${largeText ? "text-[21px]" : "text-[20px]"}`}
                style={{ fontWeight: 820 }}
              >
                확인가능 항목
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-full bg-[#F3F4F6] px-3 py-1.5 text-[#4B5563] ${largeText ? "text-[13px]" : "text-[12px]"}`}
              style={{ fontWeight: 760 }}
            >
              {showAllSections ? "전체" : (selectedSection?.label ?? "선택 전")}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {detailSections.map((section) => {
              const Icon = section.icon;
              const selected =
                !showAllSections && activeSection === section.key;

              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => {
                    setActiveSection((current) =>
                      current === section.key ? null : section.key,
                    );
                    setShowAllSections(false);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[84px] rounded-[8px] border p-3 text-left transition ${
                    selected
                      ? "border-[#111827] bg-[#F3F4F6] text-[#111827] shadow-[0_12px_30px_-26px_rgba(17,24,39,0.5)]"
                      : "border-[#E5E7EB] bg-white text-[#4B5563]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                        selected
                          ? "bg-[#111827] text-white"
                          : "bg-[#F3F4F6] text-[#6B7280]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`break-keep ${largeText ? "text-[16px]" : "text-[14px]"}`}
                      style={{ fontWeight: 800 }}
                    >
                      {section.label}
                    </span>
                  </div>
                  <p
                    className={`mt-2 line-clamp-2 break-keep leading-snug text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
                  >
                    {section.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-4 space-y-4">
          {shouldShowSection("basic") ? (
            <>
              <section className="overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-white">
                {photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1 p-1">
                    {photos.map((photo) => (
                      <a
                        key={photo.photoId}
                        href={photo.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block aspect-square overflow-hidden bg-[#F3F4F6]"
                      >
                        <img
                          src={photo.photoUrl}
                          alt="활동 사진"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-[linear-gradient(135deg,#FAFAFA,#F3F4F6)] text-center">
                    <div className="px-5">
                      <Camera className="mx-auto h-8 w-8 text-[#9CA3AF]" />
                      <p
                        className={`mt-3 text-[#374151] ${largeText ? "text-[20px]" : "text-[18px]"}`}
                        style={{ fontWeight: 800 }}
                      >
                        {photosLoading
                          ? "사진을 불러오는 중입니다"
                          : photosError
                            ? "사진을 불러오지 못했습니다"
                            : "오늘은 등록된 사진이 없습니다"}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p
                      className={`text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
                    >
                      어르신 기본 정보
                    </p>
                    <h2
                      className={`mt-1 break-keep text-[#111827] ${largeText ? "text-[24px]" : "text-[22px]"}`}
                      style={{ fontWeight: 840 }}
                    >
                      {detailData.residentName} 어르신
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full bg-[#F3F4F6] px-3 py-1.5 text-[#374151] ${largeText ? "text-[14px]" : "text-[13px]"}`}
                    style={{ fontWeight: 800 }}
                  >
                    {detailData.resident.careGrade}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 min-[430px]:grid-cols-3">
                  <SummaryCard
                    label="생년월일"
                    value={detailData.resident.birthDate}
                    icon={CalendarDays}
                    largeText={largeText}
                  />
                  <SummaryCard
                    label="인정번호"
                    value={detailData.resident.careNumber}
                    icon={ShieldCheck}
                    largeText={largeText}
                  />
                  <SummaryCard
                    label="외출"
                    value={detailData.inOuting}
                    icon={Home}
                    largeText={largeText}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    ...detailData.resident.conditionTags,
                    ...detailData.resident.assistiveDeviceTags,
                  ].map((tag) => (
                    <InfoChip key={tag} largeText={largeText}>
                      {tag}
                    </InfoChip>
                  ))}
                </div>
              </section>
            </>
          ) : null}

          {shouldShowSection("activity") ? (
            <>
              <section className="grid gap-2 min-[430px]:grid-cols-3">
                {physical.meals.map((meal) => (
                  <div
                    key={meal.label}
                    className={`flex min-h-[74px] items-center gap-3 rounded-[8px] border p-4 min-[430px]:block ${
                      meal.amount === "기록 없음"
                        ? "border-[#E5E7EB] bg-[#F4F4F5] text-[#71717A]"
                        : "border-[#D1D5DB] bg-white text-[#111827]"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-white/70 min-[430px]:h-auto min-[430px]:w-auto min-[430px]:justify-start min-[430px]:bg-transparent">
                      <Utensils className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`opacity-75 ${largeText ? "text-[14px]" : "text-[13px]"}`}
                      >
                        {meal.label}
                      </p>
                      <p
                        className={`mt-0.5 break-keep leading-tight min-[430px]:mt-1 ${largeText ? "text-[17px]" : "text-[15px]"}`}
                        style={{ fontWeight: 800 }}
                      >
                        {meal.amount}
                      </p>
                    </div>
                  </div>
                ))}
              </section>

              <SectionCard
                eyebrow="식사 · 신체활동"
                title="일상 케어 기록"
                icon={Activity}
                largeText={largeText}
              >
                <NoteList
                  notes={[
                    physical.note,
                    `배변 기록: ${physical.toilet}`,
                    `산책·외출: ${physical.walkOuting}`,
                  ]}
                  largeText={largeText}
                />
                <div className="mt-4 grid gap-2">
                  <CheckRow
                    label="개인위생 지원"
                    checked={physical.hygieneSupport}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="목욕 지원"
                    checked={physical.bathingSupport}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="체위변경"
                    checked={physical.repositioning}
                    largeText={largeText}
                  />
                  <CheckRow
                    label="이동도움 및 기능 유지"
                    checked={physical.mobilitySupport}
                    largeText={largeText}
                  />
                </div>
              </SectionCard>
            </>
          ) : null}

          {shouldShowSection("health") ? (
            <SectionCard
              eyebrow="건강 · 간호"
              title="오늘의 건강 상태"
              icon={HeartPulse}
              largeText={largeText}
            >
              <div className="mb-4 rounded-[8px] bg-[#F4F4F5] p-4">
                <div className="flex items-center gap-2 text-[#4B5563]">
                  <Thermometer className="h-4 w-4" />
                  <span className={largeText ? "text-[14px]" : "text-[13px]"}>
                    혈압 / 체온
                  </span>
                </div>
                <p
                  className={`mt-2 text-[#111827] ${largeText ? "text-[20px]" : "text-[18px]"}`}
                  style={{ fontWeight: 820 }}
                >
                  {health.vital}
                </p>
              </div>
              <NoteList notes={[health.note]} largeText={largeText} />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="건강관리"
                  checked={health.healthCare}
                  largeText={largeText}
                />
                <CheckRow
                  label="간호관리"
                  checked={health.nursingCare}
                  largeText={largeText}
                />
                <CheckRow
                  label="응급서비스"
                  checked={health.emergency}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}

          {shouldShowSection("cognition") ? (
            <SectionCard
              eyebrow="인지 · 의사소통"
              title="대화와 정서 지원"
              icon={Brain}
              largeText={largeText}
            >
              <NoteList notes={[cognition.note]} largeText={largeText} />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="인지관리 지원"
                  checked={cognition.cognitionSupport}
                  largeText={largeText}
                />
                <CheckRow
                  label="말벗 및 격려"
                  checked={cognition.communication}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}

          {shouldShowSection("training") ? (
            <SectionCard
              eyebrow="기능회복훈련"
              title="운동 및 프로그램"
              icon={Dumbbell}
              largeText={largeText}
            >
              <NoteList
                notes={[recovery.program, recovery.note]}
                largeText={largeText}
              />
              <div className="mt-4 grid gap-2">
                <CheckRow
                  label="신체·일상생활 동작훈련"
                  checked={recovery.dailyTraining}
                  largeText={largeText}
                />
                <CheckRow
                  label="인지기능 향상훈련"
                  checked={recovery.cognitiveTraining}
                  largeText={largeText}
                />
                <CheckRow
                  label="물리·작업치료"
                  checked={recovery.physicalTherapy}
                  largeText={largeText}
                />
              </div>
            </SectionCard>
          ) : null}
        </div>

        <section className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <h2
            className={`text-[#111827] ${largeText ? "text-[21px]" : "text-[19px]"}`}
            style={{ fontWeight: 820 }}
          >
            담당 기록자
          </h2>
          <div className="mt-4 space-y-3">
            <StaffRow
              label="생활 케어"
              value={physical.writer}
              largeText={largeText}
            />
            <StaffRow
              label="건강 간호"
              value={health.writer}
              largeText={largeText}
            />
            <StaffRow
              label="인지 지원"
              value={cognition.writer}
              largeText={largeText}
            />
            <StaffRow
              label="기능회복훈련"
              value={recovery.writer}
              largeText={largeText}
            />
          </div>
        </section>

        <section className="mt-4 rounded-[8px] bg-[#111827] p-5 text-white">
          <div className="flex gap-3">
            <Home className="mt-1 h-5 w-5 shrink-0 text-[#D1D5DB]" />
            <div>
              <h2
                className={`break-keep text-white ${largeText ? "text-[21px]" : "text-[19px]"}`}
                style={{ fontWeight: 820 }}
              >
                {detailData.facilityName} 드림
              </h2>
              <p
                className={`mt-2 break-keep leading-relaxed text-[#D1D5DB] ${largeText ? "text-[16px]" : "text-[14px]"}`}
              >
                본 내용은 보호자님께서 수신 동의하신 어르신 일일 케어
                알림입니다. 응급 상황이나 즉시 확인이 필요한 내용은 별도로
                연락드리겠습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            className={`mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-white text-[#111827] ${
              largeText ? "text-[16px]" : "text-[15px]"
            }`}
            style={{ fontWeight: 800 }}
          >
            <Phone className="h-4 w-4" />
            시설에 문의하기
          </button>
        </section>

        <p
          className={`px-2 py-5 text-center leading-relaxed text-[#6B7280] ${largeText ? "text-[13px]" : "text-[12px]"}`}
        >
          상세 기록 ID {detailData.detailId} · 어르신 ID {detailData.residentId}
        </p>
      </main>
    </div>
  );
}
