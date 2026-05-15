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
  MessageCircle,
  Phone,
  ShieldCheck,
  Thermometer,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  getGuardianPortalDetail,
  listGuardianPortalDetailPhotos,
  type GuardianPortalDetail as GuardianPortalDetailResponse,
  type GuardianPortalPhotoItem,
  type GuardianPortalPhotoPage,
} from "../lib/records-api";
import {
  getResidentCareDetail,
  listResidentCareDetailPhotos,
  type ManagementCareDetailPhoto,
} from "../lib/management-api";
import { ApiError } from "../lib/api-client";
import { getSavedFacilityProfile } from "../lib/facility-profile";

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

type DetailSectionKey =
  | "basic"
  | "activity"
  | "health"
  | "cognition"
  | "training";

function TinyIconButton({
  label,
  children,
  onClick,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-[#D8DEE8] bg-white text-[#263247] shadow-[0_10px_26px_-22px_rgba(17,24,39,0.45)] transition hover:border-[#263247]"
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
    <div className="min-h-[112px] rounded-[8px] border border-[#D8DEE8] bg-white p-4 shadow-[0_14px_32px_-30px_rgba(17,24,39,0.35)]">
      <div className="flex items-center gap-2 text-[#687386]">
        <Icon className="h-5 w-5" />
        <span className={largeText ? "text-[14px]" : "text-[13px]"}>
          {label}
        </span>
      </div>
      <p
        className={`mt-3 break-keep leading-snug text-[#172033] ${
          largeText ? "text-[17px]" : "text-[16px]"
        }`}
        style={{ fontWeight: 820 }}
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
    <section className="rounded-[8px] border border-[#D8DEE8] bg-white p-5 shadow-[0_18px_44px_-36px_rgba(17,24,39,0.24)]">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF6F1] text-[#3F7251]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className={`text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}>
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
          className={`flex gap-2 break-keep leading-relaxed text-[#303A49] ${
            largeText ? "text-[17px]" : "text-[15px]"
          }`}
        >
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#3F7251]" />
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
    <div className="flex min-h-12 items-center justify-between gap-3 rounded-[8px] border border-[#E1E6ED] bg-[#F8FAFC] px-3 py-2.5">
      <span
        className={`break-keep text-[#303A49] ${largeText ? "text-[16px]" : "text-[14px]"}`}
      >
        {label}
      </span>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 ${largeText ? "text-[14px]" : "text-[12px]"} ${
          checked ? "bg-[#3F7251] text-white" : "bg-[#E5E9F0] text-[#687386]"
        }`}
        style={{ fontWeight: 760 }}
      >
        {checked ? "진행" : "해당 없음"}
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

function parsePositiveIntegerParam(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseNumericIdsFromUrl(): {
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

type DetailLoadStatus =
  | "loading"
  | "ready"
  | "forbidden"
  | "notFound"
  | "invalid"
  | "authFailed"
  | "error";
const DETAIL_PHOTO_PAGE_SIZE = 20;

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

function toTelHref(phone: string): string | null {
  const digits = phone.replace(/[^+\d]/g, "");
  return digits ? `tel:${digits}` : null;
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

function normalizeManagementPhotoPage(page: {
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

type GuardianCareDetailPageProps = {
  routeKey: string;
  mode?: "guardian" | "admin-preview";
};

export function GuardianCareDetailPage({
  routeKey,
  mode = "guardian",
}: GuardianCareDetailPageProps) {
  const isAdminPreview = mode === "admin-preview";
  const [activeSection, setActiveSection] = useState<DetailSectionKey | null>(
    "activity",
  );
  const [showAllSections, setShowAllSections] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [detailStatus, setDetailStatus] = useState<DetailLoadStatus>("loading");
  const [detailData, setDetailData] = useState<GuardianCareDetail | null>(null);
  const [photos, setPhotos] = useState<GuardianPortalPhotoItem[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosLoadingMore, setPhotosLoadingMore] = useState(false);
  const [photosError, setPhotosError] = useState(false);
  const [photoPage, setPhotoPage] = useState(0);
  const [photoTotalPages, setPhotoTotalPages] = useState(0);
  const [photoHasNext, setPhotoHasNext] = useState(false);
  const activeRouteKeyRef = useRef(routeKey);

  useEffect(() => {
    activeRouteKeyRef.current = routeKey;
    const { residentId, detailId, facilityId } = parseNumericIdsFromUrl();
    if (
      residentId === null ||
      detailId === null ||
      (!isAdminPreview && facilityId === null)
    ) {
      setDetailStatus("invalid");
      setDetailData(null);
      setPhotos([]);
      setPhotosLoading(false);
      setPhotosLoadingMore(false);
      setPhotosError(false);
      setPhotoPage(0);
      setPhotoTotalPages(0);
      setPhotoHasNext(false);
      return;
    }

    let cancelled = false;
    setActiveSection("activity");
    setShowAllSections(false);
    setDetailStatus("loading");
    setDetailData(null);
    setPhotos([]);
    setPhotosLoading(true);
    setPhotosLoadingMore(false);
    setPhotosError(false);
    setPhotoPage(0);
    setPhotoTotalPages(0);
    setPhotoHasNext(false);

    const detailRequest = isAdminPreview
      ? getResidentCareDetail(residentId, detailId)
      : getGuardianPortalDetail(residentId, detailId, facilityId);

    detailRequest
      .then((detail) => {
        if (!cancelled) {
          setDetailData(mapGuardianPortalDetail(detail));
          setDetailStatus("ready");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDetailData(null);
        if (err instanceof ApiError && err.status === 403) {
          setDetailStatus("forbidden");
        } else if (err instanceof ApiError && err.status === 404) {
          setDetailStatus("notFound");
        } else if (err instanceof ApiError && err.status === 400) {
          setDetailStatus("invalid");
        } else if (err instanceof ApiError && err.status === 401) {
          setDetailStatus("authFailed");
        } else {
          setDetailStatus("error");
        }
      });

    const photosRequest = isAdminPreview
      ? listResidentCareDetailPhotos(
          residentId,
          detailId,
          0,
          DETAIL_PHOTO_PAGE_SIZE,
        ).then(normalizeManagementPhotoPage)
      : listGuardianPortalDetailPhotos(
          residentId,
          detailId,
          facilityId,
          0,
          DETAIL_PHOTO_PAGE_SIZE,
        );

    photosRequest
      .then((page) => {
        if (!cancelled) {
          setPhotos(page.photos);
          setPhotoPage(page.page);
          setPhotoTotalPages(page.totalPages);
          setPhotoHasNext(page.hasNext && page.page + 1 < page.totalPages);
        }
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
  }, [isAdminPreview, routeKey]);

  const loadMorePhotos = () => {
    if (photosLoading || photosLoadingMore || !photoHasNext) return;

    const { residentId, detailId, facilityId } = parseNumericIdsFromUrl();
    if (
      residentId === null ||
      detailId === null ||
      (!isAdminPreview && facilityId === null)
    ) return;

    const nextPage = photoPage + 1;
    if (photoTotalPages > 0 && nextPage >= photoTotalPages) {
      setPhotoHasNext(false);
      return;
    }

    const requestRouteKey = routeKey;
    setPhotosLoadingMore(true);
    setPhotosError(false);

    const photosRequest = isAdminPreview
      ? listResidentCareDetailPhotos(
          residentId,
          detailId,
          nextPage,
          DETAIL_PHOTO_PAGE_SIZE,
        ).then(normalizeManagementPhotoPage)
      : listGuardianPortalDetailPhotos(
          residentId,
          detailId,
          facilityId,
          nextPage,
          DETAIL_PHOTO_PAGE_SIZE,
        );

    photosRequest
      .then((page) => {
        if (activeRouteKeyRef.current !== requestRouteKey) return;

        setPhotos((current) => {
          const existingPhotoIds = new Set(current.map((photo) => photo.photoId));
          const nextPhotos = page.photos.filter((photo) => !existingPhotoIds.has(photo.photoId));
          return [...current, ...nextPhotos];
        });
        setPhotoPage(page.page);
        setPhotoTotalPages(page.totalPages);
        setPhotoHasNext(page.hasNext && page.page + 1 < page.totalPages);
      })
      .catch(() => {
        if (activeRouteKeyRef.current === requestRouteKey) {
          setPhotosError(true);
        }
      })
      .finally(() => {
        if (activeRouteKeyRef.current === requestRouteKey) {
          setPhotosLoadingMore(false);
        }
      });
  };

  if (detailStatus === "loading") {
    return (
      <div className="flex min-h-[var(--app-vh)] items-center justify-center bg-white text-[#5D6B7B]">
        불러오는 중입니다.
      </div>
    );
  }

  if (detailStatus === "forbidden") {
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

  if (detailStatus === "notFound") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          상세 기록을 찾을 수 없습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          알림톡으로 받은 최신 링크를 다시 열어 주세요.
        </p>
      </div>
    );
  }

  if (detailStatus === "invalid") {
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

  if (detailStatus === "authFailed") {
    return (
      <div className="flex min-h-[var(--app-vh)] flex-col items-center justify-center gap-2 bg-white px-6 text-center">
        <p className="text-[18px] text-[#111827]" style={{ fontWeight: 760 }}>
          보호자 인증을 완료하지 못했습니다.
        </p>
        <p className="text-[14px] text-[#6B7280]">
          알림톡으로 받은 상세 링크를 다시 열어 주세요.
        </p>
      </div>
    );
  }

  if (detailStatus === "error" || detailData === null) {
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
  const inquiryTelHref = toTelHref(detailData.facilityContactPhone);
  const inquiryDisabled = isAdminPreview || !inquiryTelHref;
  const handleBack = () => {
    window.location.href = isAdminPreview ? "/admin/care-details" : "/guardian/portal";
  };
  const primaryNote =
    physical.note && physical.note !== "기록 없음"
      ? physical.note
      : "오늘 어르신의 케어 기록을 확인했습니다.";

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F3F6F8] text-[#172033]">
      <header className="sticky top-0 z-20 border-b border-[#D8DEE8] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] w-full max-w-[640px] items-center justify-between px-4">
          <TinyIconButton label="뒤로가기" onClick={handleBack}>
            <ArrowLeft className="h-5 w-5" />
          </TinyIconButton>
          <div className="min-w-0 flex-1 px-3 text-center">
            <p
              className={`truncate text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
            >
              한결 어르신 안부톡
            </p>
            <p
              className={`truncate text-[#172033] ${largeText ? "text-[18px]" : "text-[17px]"}`}
              style={{ fontWeight: 840 }}
            >
              {detailData.residentName} 어르신 소식
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLargeText((current) => !current)}
              aria-label={largeText ? "기본 글자 크기" : "큰 글자 크기"}
              aria-pressed={largeText}
              className={`flex h-11 w-11 items-center justify-center rounded-[8px] border text-[14px] transition ${
                largeText
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D8DEE8] bg-white text-[#263247]"
              }`}
              style={{ fontWeight: 840 }}
            >
              {largeText ? "가-" : "가+"}
            </button>
            <button
              type="button"
              onClick={() => setShowAllSections((current) => !current)}
              className={`flex h-11 items-center justify-center rounded-[8px] border px-3 text-[13px] transition ${
                showAllSections
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D8DEE8] bg-white text-[#263247]"
              }`}
              style={{ fontWeight: 780 }}
            >
              {showAllSections ? "접기" : "전체"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[640px] px-4 pb-24 pt-4">
        <section className="overflow-hidden rounded-[8px] border border-[#D8DEE8] bg-white shadow-[0_24px_58px_-44px_rgba(17,24,39,0.42)]">
          <div className="border-b border-[#E1E6ED] bg-[#263247] p-5 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-white/12 px-3 py-1.5 text-[14px] text-white">
                <CalendarDays className="h-3.5 w-3.5" />
                {detailData.recordDate}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-white/12 px-3 py-1.5 text-[14px] text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                시설 승인 기록
              </span>
            </div>

            <h1
              className={`mt-5 break-keep leading-tight text-white ${largeText ? "text-[32px]" : "text-[29px]"}`}
              style={{ fontWeight: 880 }}
            >
              오늘 {detailData.residentName} 어르신은
              <br className="hidden min-[430px]:block" />
              이렇게 지내셨어요.
            </h1>

            <p
              className={`mt-4 break-keep leading-relaxed text-[#E6EBF1] ${largeText ? "text-[18px]" : "text-[16px]"}`}
            >
              {primaryNote}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-white min-[520px]:grid-cols-4">
            {statusItems.map((item) => (
              <div
                key={item.label}
                className="min-h-[108px] border-r border-t border-[#E1E6ED] p-4 first:border-t-0 even:border-r-0 min-[520px]:border-t-0"
              >
                <div
                  className={`flex items-center gap-2 text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </div>
                <p
                  className={`mt-2 break-keep leading-snug text-[#172033] ${largeText ? "text-[17px]" : "text-[16px]"}`}
                  style={{ fontWeight: 820 }}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {inquiryTelHref && !isAdminPreview ? (
          <a
            href={inquiryTelHref}
            className={`mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-[8px] border border-[#263247] bg-white px-4 text-[#263247] shadow-[0_18px_42px_-36px_rgba(17,24,39,0.42)] ${largeText ? "text-[17px]" : "text-[16px]"}`}
            style={{ fontWeight: 840 }}
          >
            <MessageCircle className="h-5 w-5" />
            시설에 바로 문의하기
          </a>
        ) : null}

        <section className="mt-4 rounded-[8px] border border-[#D8DEE8] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p
                className={`text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
              >
                자세히 볼 내용
              </p>
              <h2
                className={`mt-1 text-[#172033] ${largeText ? "text-[22px]" : "text-[21px]"}`}
                style={{ fontWeight: 860 }}
              >
                궁금한 항목을 눌러 주세요
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-[8px] bg-[#EEF6F1] px-3 py-1.5 text-[#3F7251] ${largeText ? "text-[14px]" : "text-[13px]"}`}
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
                    setActiveSection(section.key);
                    setShowAllSections(false);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[96px] rounded-[8px] border p-3 text-left transition ${
                    selected
                      ? "border-[#263247] bg-[#F4F7FA] text-[#172033] shadow-[0_12px_30px_-26px_rgba(17,24,39,0.5)]"
                      : "border-[#D8DEE8] bg-white text-[#4E5866] hover:border-[#263247]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                        selected
                          ? "bg-[#263247] text-white"
                          : "bg-[#F4F7FA] text-[#687386]"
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
                    className={`mt-2 line-clamp-2 break-keep leading-snug text-[#687386] ${largeText ? "text-[14px]" : "text-[13px]"}`}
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
                  <>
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
                    {photoHasNext ? (
                      <div className="border-t border-[#E5E7EB] p-3">
                        <button
                          type="button"
                          onClick={loadMorePhotos}
                          disabled={photosLoadingMore}
                          className={`flex h-11 w-full items-center justify-center rounded-[8px] border border-[#E5E7EB] bg-white text-[#374151] transition ${
                            largeText ? "text-[15px]" : "text-[14px]"
                          } disabled:cursor-not-allowed disabled:opacity-55`}
                          style={{ fontWeight: 780 }}
                        >
                          {photosLoadingMore ? "사진을 불러오는 중입니다" : "사진 더 보기"}
                        </button>
                      </div>
                    ) : null}
                  </>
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
          {inquiryDisabled ? (
            <button
              type="button"
              disabled
              className={`mt-5 flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[8px] bg-white/65 text-[#6B7280] ${
                largeText ? "text-[16px]" : "text-[15px]"
              }`}
              style={{ fontWeight: 800 }}
            >
              <Phone className="h-4 w-4" />
              시설에 문의하기
            </button>
          ) : (
            <a
              href={inquiryTelHref ?? "#"}
              className={`mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-white text-[#111827] ${
                largeText ? "text-[16px]" : "text-[15px]"
              }`}
              style={{ fontWeight: 800 }}
            >
              <Phone className="h-4 w-4" />
              시설에 문의하기
            </a>
          )}
          {inquiryDisabled ? (
            <p
              className={`mt-2 text-center text-[#D1D5DB] ${largeText ? "text-[13px]" : "text-[12px]"}`}
            >
              {isAdminPreview
                ? "관리자 미리보기에서는 문의 기능이 비활성화됩니다."
                : "시설 연락처가 등록되지 않아 문의하기를 사용할 수 없습니다."}
            </p>
          ) : null}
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
