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
import { useState, type ReactNode } from "react";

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

type DetailSectionKey = "basic" | "activity" | "health" | "cognition" | "training";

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
    conditionTags: ["준와상", "치매", "고혈압", "당뇨", "수면장애", "골절 후유증"],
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
    pathParts[0] === "guardian" && pathParts[1] === "portal" && pathParts[2] === "residents"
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
  const selectedData = detailOverrides[queryResidentId || pathResidentId] ?? defaultDetailData;

  if (!selectedDetailId) return selectedData;

  return {
    ...selectedData,
    detailId: selectedDetailId,
    recordDate: detailRecordDates[selectedDetailId] ?? selectedData.recordDate,
  };
}

function TinyIconButton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E7DED0] bg-white text-[#3F4E45] shadow-[0_10px_26px_-22px_rgba(32,43,36,0.45)]"
    >
      {children}
    </button>
  );
}

function InfoChip({ children }: { children: string }) {
  return (
    <span className="inline-flex min-h-8 items-center rounded-full border border-[#E2DCCF] bg-white px-3 text-[14px] leading-none text-[#4E5C52]">
      {children}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-[8px] border border-[#E7DED0] bg-white p-4">
      <div className="flex items-center gap-2 text-[#6B7C70]">
        <Icon className="h-4 w-4" />
        <span className="text-[13px]">{label}</span>
      </div>
      <p className="mt-2 text-[16px] leading-snug text-[#1E2A24]" style={{ fontWeight: 760 }}>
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
}: {
  eyebrow: string;
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[8px] border border-[#E7DED0] bg-white p-5 shadow-[0_18px_44px_-36px_rgba(47,61,52,0.35)]">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF5EE] text-[#547A5F]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] text-[#7A867D]">{eyebrow}</p>
          <h2 className="mt-0.5 text-[21px] leading-snug text-[#1E2A24]" style={{ fontWeight: 800 }}>
            {title}
          </h2>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NoteList({ notes }: { notes: string[] }) {
  return (
    <ul className="space-y-2.5">
      {notes.filter(Boolean).map((note) => (
        <li key={note} className="flex gap-2 text-[16px] leading-relaxed text-[#414D45]">
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#5D8F67]" />
          <span>{note}</span>
        </li>
      ))}
    </ul>
  );
}

function CheckRow({ label, checked }: { label: string; checked: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[8px] bg-[#F8F6F0] px-3 py-2.5">
      <span className="text-[15px] text-[#5D675F]">{label}</span>
      <span
        className={`rounded-full px-2.5 py-1 text-[13px] ${
          checked ? "bg-[#DDEDDD] text-[#426E4E]" : "bg-[#ECE7DB] text-[#7A7266]"
        }`}
        style={{ fontWeight: 760 }}
      >
        {checked ? "진행" : "미진행"}
      </span>
    </div>
  );
}

function StaffRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[13px] text-[#7A867D]">{label}</p>
        <p className="mt-0.5 truncate text-[16px] text-[#26352D]" style={{ fontWeight: 760 }}>
          {value || "담당자 확인 중"}
        </p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#A29C90]" />
    </div>
  );
}

export function GuardianCareDetailPage() {
  const [activeSection, setActiveSection] = useState<DetailSectionKey | null>("activity");
  const [showAllSections, setShowAllSections] = useState(false);
  const detailData = getSelectedDetailData();
  const physical = detailData.sections.physicalSupport;
  const cognition = detailData.sections.cognition;
  const health = detailData.sections.healthNursing;
  const recovery = detailData.sections.recoveryTraining;
  const mealRecordCount = physical.meals.filter((meal) => meal.amount !== "기록 없음").length;
  const statusItems = [
    { label: "식사", value: mealRecordCount > 0 ? "식사 기록 있음" : "기록 없음", icon: Utensils },
    { label: "활동", value: detailData.inOuting, icon: Activity },
    { label: "건강", value: health.note.includes("안정") ? "안정적" : "확인 필요", icon: HeartPulse },
    { label: "간호", value: health.nursingCare ? "간호관리 진행" : "기록 없음", icon: ShieldCheck },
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
  const selectedSection = detailSections.find((section) => section.key === activeSection);
  const shouldShowSection = (key: DetailSectionKey) => showAllSections || activeSection === key;

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F6F2E8] text-[#1E2A24]">
      <header className="sticky top-0 z-20 border-b border-[#E6DDCF] bg-[#F6F2E8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[520px] items-center justify-between px-4">
          <TinyIconButton label="뒤로가기">
            <ArrowLeft className="h-5 w-5" />
          </TinyIconButton>
          <div className="text-center">
            <p className="text-[13px] text-[#7A867D]">한결 알림톡 상세 정보</p>
            <p className="text-[17px] text-[#1E2A24]" style={{ fontWeight: 800 }}>
              오늘 어르신 소식
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllSections((current) => !current)}
            className={`flex h-10 items-center justify-center rounded-full border px-3 text-[13px] transition ${
              showAllSections
                ? "border-[#263A2D] bg-[#263A2D] text-white"
                : "border-[#E7DED0] bg-white text-[#3F4E45]"
            }`}
            style={{ fontWeight: 780 }}
          >
            {showAllSections ? "접기" : "전체보기"}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[520px] px-4 pb-10 pt-4">
        <section className="overflow-hidden rounded-[8px] bg-[#263A2D] text-white shadow-[0_24px_60px_-40px_rgba(24,39,30,0.72)]">
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[13px] text-[#DCE7DB]">
                <CalendarDays className="h-3.5 w-3.5" />
                {detailData.recordDate}
              </span>
            </div>

            <h1 className="mt-4 text-[31px] leading-tight text-white" style={{ fontWeight: 860 }}>
              {detailData.guardianName}님,
              <br />
              {detailData.residentName} 어르신의 오늘 케어 기록입니다.
            </h1>

            <p className="mt-4 text-[16px] leading-relaxed text-[#DCE7DB]">
              아침과 점심 식사는 각각 1공기씩 드셨고, 실내 보행 보조와 근력 유지 운동을 무리 없이 진행했습니다.
            </p>
          </div>

          <div className="grid grid-cols-2 border-t border-white/10">
            {statusItems.map((item) => (
              <div key={item.label} className="border-r border-t border-white/10 p-4 first:border-t-0 even:border-r-0">
                <div className="flex items-center gap-2 text-[13px] text-[#C7D7C8]">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </div>
                <p className="mt-1 text-[15px] text-white" style={{ fontWeight: 760 }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#E7DED0] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(47,61,52,0.28)]">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#7A867D]">오늘 기록 요약</p>
              <h2 className="mt-1 text-[21px] text-[#1E2A24]" style={{ fontWeight: 820 }}>
                확인가능 항목
              </h2>
            </div>
            <span className="rounded-full bg-[#F4F1E9] px-3 py-1.5 text-[13px] text-[#6B7C70]" style={{ fontWeight: 760 }}>
              {showAllSections ? "전체" : selectedSection?.label ?? "선택 전"}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {detailSections.map((section) => {
              const Icon = section.icon;
              const selected = !showAllSections && activeSection === section.key;

              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => {
                    setActiveSection((current) => (current === section.key ? null : section.key));
                    setShowAllSections(false);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[84px] rounded-[8px] border p-3 text-left transition ${
                    selected
                      ? "border-[#547A5F] bg-[#EEF7EF] text-[#1E2A24] shadow-[0_12px_30px_-26px_rgba(47,61,52,0.6)]"
                      : "border-[#ECE5D8] bg-[#FCFAF5] text-[#4E5C52]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                        selected ? "bg-white text-[#547A5F]" : "bg-white text-[#8A948B]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[15px]" style={{ fontWeight: 800 }}>
                      {section.label}
                    </span>
                  </div>
                  <p className="mt-2 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] leading-snug text-[#6B7C70]">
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
        <section className="overflow-hidden rounded-[8px] border border-[#E7DED0] bg-white">
          <div className="flex aspect-[4/3] items-center justify-center bg-[linear-gradient(135deg,#FAF7EF,#EEF5EE)] text-center">
            <div className="px-5">
              <Camera className="mx-auto h-8 w-8 text-[#8D988E]" />
              <p className="mt-3 text-[20px] text-[#4E5C52]" style={{ fontWeight: 800 }}>
                사진이 들어가는 곳
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-[8px] border border-[#E7DED0] bg-white p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[13px] text-[#7A867D]">어르신 기본 정보</p>
              <h2 className="mt-1 text-[24px] text-[#1E2A24]" style={{ fontWeight: 840 }}>
                {detailData.residentName} 어르신
              </h2>
            </div>
            <span className="rounded-full bg-[#EEF5EE] px-3 py-1.5 text-[14px] text-[#547A5F]" style={{ fontWeight: 800 }}>
              {detailData.resident.careGrade}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <SummaryCard label="생년월일" value={detailData.resident.birthDate} icon={CalendarDays} />
            <SummaryCard label="인정번호" value={detailData.resident.careNumber} icon={ShieldCheck} />
            <SummaryCard label="외출" value={detailData.inOuting} icon={Home} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[...detailData.resident.conditionTags, ...detailData.resident.assistiveDeviceTags].map((tag) => (
              <InfoChip key={tag}>{tag}</InfoChip>
            ))}
          </div>
        </section>
            </>
          ) : null}

          {shouldShowSection("activity") ? (
            <>
        <section className="grid grid-cols-3 gap-2">
          {physical.meals.map((meal) => (
            <div
              key={meal.label}
              className={`rounded-[8px] border p-4 ${
                meal.amount === "기록 없음"
                  ? "border-[#E7DED0] bg-[#FBF8F1] text-[#7E7569]"
                  : "border-[#D9E7D9] bg-[#F4FAF4] text-[#315E3B]"
              }`}
            >
              <Utensils className="h-4 w-4" />
              <p className="mt-3 text-[13px] opacity-75">{meal.label}</p>
              <p className="mt-1 text-[16px] leading-tight" style={{ fontWeight: 800 }}>
                {meal.amount}
              </p>
            </div>
          ))}
        </section>

          <SectionCard eyebrow="식사 · 신체활동" title="일상 케어 기록" icon={Activity}>
            <NoteList notes={[physical.note, `배변 기록: ${physical.toilet}`, `산책·외출: ${physical.walkOuting}`]} />
            <div className="mt-4 grid gap-2">
              <CheckRow label="개인위생 지원" checked={physical.hygieneSupport} />
              <CheckRow label="목욕 지원" checked={physical.bathingSupport} />
              <CheckRow label="체위변경" checked={physical.repositioning} />
              <CheckRow label="이동도움 및 기능 유지" checked={physical.mobilitySupport} />
            </div>
          </SectionCard>
            </>
          ) : null}

          {shouldShowSection("health") ? (
          <SectionCard eyebrow="건강 · 간호" title="오늘의 건강 상태" icon={HeartPulse}>
            <div className="mb-4 rounded-[8px] bg-[#F8F6F0] p-4">
              <div className="flex items-center gap-2 text-[#5D675F]">
                <Thermometer className="h-4 w-4" />
                <span className="text-[13px]">혈압 / 체온</span>
              </div>
              <p className="mt-2 text-[18px] text-[#1E2A24]" style={{ fontWeight: 820 }}>
                {health.vital}
              </p>
            </div>
            <NoteList notes={[health.note]} />
            <div className="mt-4 grid gap-2">
              <CheckRow label="건강관리" checked={health.healthCare} />
              <CheckRow label="간호관리" checked={health.nursingCare} />
              <CheckRow label="응급서비스" checked={health.emergency} />
            </div>
          </SectionCard>
          ) : null}

          {shouldShowSection("cognition") ? (
          <SectionCard eyebrow="인지 · 의사소통" title="대화와 정서 지원" icon={Brain}>
            <NoteList notes={[cognition.note]} />
            <div className="mt-4 grid gap-2">
              <CheckRow label="인지관리 지원" checked={cognition.cognitionSupport} />
              <CheckRow label="말벗 및 격려" checked={cognition.communication} />
            </div>
          </SectionCard>
          ) : null}

          {shouldShowSection("training") ? (
          <SectionCard eyebrow="기능회복훈련" title="운동 및 프로그램" icon={Dumbbell}>
            <NoteList notes={[recovery.program, recovery.note]} />
            <div className="mt-4 grid gap-2">
              <CheckRow label="신체·일상생활 동작훈련" checked={recovery.dailyTraining} />
              <CheckRow label="인지기능 향상훈련" checked={recovery.cognitiveTraining} />
              <CheckRow label="물리·작업치료" checked={recovery.physicalTherapy} />
            </div>
          </SectionCard>
          ) : null}
        </div>

        <section className="mt-4 rounded-[8px] border border-[#E7DED0] bg-white p-5">
          <h2 className="text-[19px] text-[#1E2A24]" style={{ fontWeight: 820 }}>
            담당 기록자
          </h2>
          <div className="mt-4 space-y-3">
            <StaffRow label="생활 케어" value={physical.writer} />
            <StaffRow label="건강 간호" value={health.writer} />
            <StaffRow label="인지 지원" value={cognition.writer} />
            <StaffRow label="기능회복훈련" value={recovery.writer} />
          </div>
        </section>

        <section className="mt-4 rounded-[8px] bg-[#1E2A24] p-5 text-white">
          <div className="flex gap-3">
            <Home className="mt-1 h-5 w-5 shrink-0 text-[#CADACB]" />
            <div>
              <h2 className="text-[21px] text-white" style={{ fontWeight: 820 }}>
                {detailData.facilityName} 드림
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#DDE7DE]">
                본 내용은 보호자님께서 수신 동의하신 어르신 일일 케어 알림입니다.
                응급 상황이나 즉시 확인이 필요한 내용은 별도로 연락드리겠습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-white text-[16px] text-[#1E2A24]"
            style={{ fontWeight: 800 }}
          >
            <Phone className="h-4 w-4" />
            시설에 문의하기
          </button>
        </section>

        <p className="px-2 py-5 text-center text-[13px] leading-relaxed text-[#7A867D]">
          상세 기록 ID {detailData.detailId} · 어르신 ID {detailData.residentId}
        </p>
      </main>
    </div>
  );
}
