import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  MessageCircle,
  PencilLine,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import {
  ExtractionPreviewPage,
  StatusBadge,
  type ResidentPreviewRecord,
} from "../components/admin-workflow/extraction-preview-page";

type WorkflowStepId = "upload" | "extraction" | "grouping" | "preview" | "send";
type WorkflowStage =
  | "idle"
  | "uploaded"
  | "extracted"
  | "grouped"
  | "previewed"
  | "sendReady";

type WorkflowStep = {
  id: WorkflowStepId;
  label: string;
  desc: string;
  icon: LucideIcon;
  requiredStage: WorkflowStage;
};

type UploadedDocument = {
  id: string;
  name: string;
  kind: string;
  rows: string;
  status: "검증 완료" | "처리 중" | "확인 필요";
};

type DraftGroup = {
  id: string;
  title: string;
  type: "공통" | "특이" | "개별";
  count: number;
  residents: string[];
  message: string;
  status: string;
  tone: "green" | "orange" | "blue";
};

const stageRank: Record<WorkflowStage, number> = {
  idle: 0,
  uploaded: 1,
  extracted: 2,
  grouped: 3,
  previewed: 4,
  sendReady: 5,
};

const workflowSteps: WorkflowStep[] = [
  {
    id: "upload",
    label: "업로드",
    desc: "엑셀 3종 등록",
    icon: UploadCloud,
    requiredStage: "uploaded",
  },
  {
    id: "extraction",
    label: "추출 결과",
    desc: "파싱/매칭 확인",
    icon: FileCheck2,
    requiredStage: "extracted",
  },
  {
    id: "grouping",
    label: "수정/그룹화",
    desc: "초안 편집",
    icon: FolderKanban,
    requiredStage: "grouped",
  },
  {
    id: "preview",
    label: "미리보기",
    desc: "보호자 화면 확인",
    icon: Eye,
    requiredStage: "previewed",
  },
  {
    id: "send",
    label: "송신",
    desc: "승인 후 발송",
    icon: Send,
    requiredStage: "sendReady",
  },
];

const uploadedDocuments: UploadedDocument[] = [
  {
    id: "care",
    name: "2026-04-27_케어기록.xlsx",
    kind: "CARE_RECORD",
    rows: "148행",
    status: "검증 완료",
  },
  {
    id: "program",
    name: "운영기록지_4월4주.xlsx",
    kind: "PROGRAM_LOG",
    rows: "6개 시트",
    status: "검증 완료",
  },
  {
    id: "consult",
    name: "상담일지_4월.xlsx",
    kind: "CONSULTATION_LOG",
    rows: "12건",
    status: "확인 필요",
  },
];

const residentPreviewRecords: ResidentPreviewRecord[] = [
  {
    id: "r-001",
    name: "김영숙",
    room: "301호",
    floor: "3층",
    care: "식사 양호 · 체온 36.5°C",
    program: "오후 원예 활동 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-002",
    name: "박정자",
    room: "302호",
    floor: "3층",
    care: "점심 1/2 섭취",
    program: "인지 놀이 불참",
    consultation: "보호자 통화 기록",
    status: "확인 필요",
  },
  {
    id: "r-003",
    name: "이순례",
    room: "305호",
    floor: "3층",
    care: "혈압 정상 · 수면 7시간",
    program: "노래 교실 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-004",
    name: "최말순",
    room: "410호",
    floor: "4층",
    care: "외래 일정 메모",
    program: "산책 참여",
    consultation: "상담 노출 검토",
    status: "확인 필요",
  },
  {
    id: "r-005",
    name: "오춘자",
    room: "303호",
    floor: "3층",
    care: "아침 3/4 · 점심 1",
    program: "미술 활동 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-006",
    name: "윤길자",
    room: "307호",
    floor: "3층",
    care: "체온 36.7°C · 맥박 정상",
    program: "오전 체조 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-007",
    name: "한기철",
    room: "201호",
    floor: "2층",
    care: "수면 6시간 40분",
    program: "음악 감상 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-008",
    name: "문정호",
    room: "206호",
    floor: "2층",
    care: "점심 식사량 저하",
    program: "프로그램 휴식",
    consultation: "가족 문의 기록",
    status: "확인 필요",
  },
  {
    id: "r-009",
    name: "송미자",
    room: "209호",
    floor: "2층",
    care: "활력징후 정상",
    program: "종이접기 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-010",
    name: "장미숙",
    room: "311호",
    floor: "3층",
    care: "저녁 3/4 섭취",
    program: "산책 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-011",
    name: "김옥자",
    room: "312호",
    floor: "3층",
    care: "오후 피로감 관찰",
    program: "원예 활동 부분 참여",
    consultation: "보호자 요청사항 확인",
    status: "확인 필요",
  },
  {
    id: "r-012",
    name: "정복례",
    room: "315호",
    floor: "3층",
    care: "체온 36.4°C · 혈압 정상",
    program: "노래 교실 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-013",
    name: "하춘식",
    room: "401호",
    floor: "4층",
    care: "복약 완료 · 식사 양호",
    program: "인지 활동 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-014",
    name: "박영수",
    room: "402호",
    floor: "4층",
    care: "복약 시간 조정 메모",
    program: "오후 프로그램 참여",
    consultation: "노출 없음",
    status: "확인 필요",
  },
  {
    id: "r-015",
    name: "고순덕",
    room: "405호",
    floor: "4층",
    care: "수면 7시간 20분",
    program: "산책 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-016",
    name: "이만수",
    room: "408호",
    floor: "4층",
    care: "식사 양호 · 낙상 없음",
    program: "미술 활동 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-017",
    name: "조명자",
    room: "411호",
    floor: "4층",
    care: "아침 식사 소량",
    program: "프로그램 불참",
    consultation: "상담 노출 검토",
    status: "확인 필요",
  },
  {
    id: "r-018",
    name: "서복순",
    room: "416호",
    floor: "4층",
    care: "활력징후 정상",
    program: "음악 치료 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-019",
    name: "홍순애",
    room: "202호",
    floor: "2층",
    care: "체온 36.6°C",
    program: "오전 체조 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-020",
    name: "강태호",
    room: "203호",
    floor: "2층",
    care: "저녁 식사 1/2",
    program: "인지 놀이 참여",
    consultation: "보호자 통화 기록",
    status: "확인 필요",
  },
  {
    id: "r-021",
    name: "배순자",
    room: "207호",
    floor: "2층",
    care: "수면 8시간",
    program: "종이접기 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-022",
    name: "남기남",
    room: "308호",
    floor: "3층",
    care: "혈압 정상",
    program: "오후 원예 활동 참여",
    consultation: "노출 없음",
    status: "정상",
  },
  {
    id: "r-023",
    name: "전말례",
    room: "317호",
    floor: "3층",
    care: "기침 관찰 메모",
    program: "프로그램 휴식",
    consultation: "노출 없음",
    status: "확인 필요",
  },
  {
    id: "r-024",
    name: "유정희",
    room: "418호",
    floor: "4층",
    care: "식사 양호 · 체온 정상",
    program: "산책 참여",
    consultation: "노출 없음",
    status: "정상",
  },
];

const extractionStats = [
  {
    label: "매칭된 어르신",
    value: "46명",
    desc: "자동 매칭 43명, 후보 확인 3명",
    icon: UsersRound,
    tone: "blue",
  },
  {
    label: "케어 기록",
    value: "148건",
    desc: "식사, 활력징후, 수면 기록 포함",
    icon: ClipboardList,
    tone: "green",
  },
  {
    label: "프로그램",
    value: "6건",
    desc: "참여자 기준 자동 그룹 생성",
    icon: Sparkles,
    tone: "purple",
  },
  {
    label: "확인 필요",
    value: "7건",
    desc: "상담일지 보호자 노출 검토",
    icon: AlertTriangle,
    tone: "orange",
  },
];

const draftGroups: DraftGroup[] = [
  {
    id: "stable",
    title: "안정 상태 공통 그룹",
    type: "공통",
    count: 28,
    residents: ["김영숙", "이순례", "오춘자", "윤길자", "한기철"],
    message:
      "오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한 하루를 보내셨습니다.",
    status: "일괄 승인 가능",
    tone: "green",
  },
  {
    id: "meal",
    title: "식사량 확인 그룹",
    type: "특이",
    count: 6,
    residents: ["박정자", "문정호", "송미자"],
    message:
      "점심 식사량이 평소보다 적어 직원이 컨디션을 살피고 있습니다. 저녁에는 무리 없이 식사하셨습니다.",
    status: "표현 확인",
    tone: "orange",
  },
  {
    id: "consultation",
    title: "상담일지 검토 그룹",
    type: "개별",
    count: 3,
    residents: ["최말순", "김옥자"],
    message:
      "보호자님과 공유해도 되는 상담 내용인지 확인한 뒤 상세페이지 노출 여부를 선택해 주세요.",
    status: "수동 검토",
    tone: "blue",
  },
];

const finalChecks = [
  "동의 완료 보호자만 발송 대상에 포함",
  "퇴소 처리 어르신 자동 제외",
  "200자 초과 초안 없음",
  "상담일지 노출 항목 직원 검토 완료",
];

const toneClass = {
  blue: "bg-[#EEF6FF] text-[#256FC1]",
  green: "bg-[#EDF7F1] text-[#317657]",
  orange: "bg-[#FFF6E8] text-[#A86516]",
  purple: "bg-[#F1EEFF] text-[#6352B8]",
};

function isStageAtLeast(current: WorkflowStage, required: WorkflowStage) {
  return stageRank[current] >= stageRank[required];
}

function useActiveWorkflowStep() {
  const [activeStepId, setActiveStepId] = useState<WorkflowStepId>("upload");

  useEffect(() => {
    const sections = workflowSteps
      .map((step) => document.getElementById(step.id))
      .filter((section): section is HTMLElement => Boolean(section));

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visibleEntry?.target.id) {
          setActiveStepId(visibleEntry.target.id as WorkflowStepId);
        }
      },
      {
        rootMargin: "-28% 0px -56% 0px",
        threshold: [0.1, 0.35, 0.6],
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return activeStepId;
}

function scrollToStep(id: WorkflowStepId) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function WorkflowShell({
  id,
  number,
  icon: Icon,
  eyebrow,
  title,
  desc,
  children,
}: {
  id: WorkflowStepId;
  number: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-[176px] rounded-lg border border-[#DCE6F2] bg-white p-5 shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)] sm:p-6 lg:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-[#E6EEF7] pb-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
            <Icon className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[13px] uppercase tracking-[0.16em] text-[#5792CF]">
              {eyebrow}
            </p>
            <h2
              className="mt-1 text-[28px] leading-tight tracking-[-0.02em] text-[#14233A]"
              style={{ fontWeight: 820 }}
            >
              {number}. {title}
            </h2>
            <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[#667486]">
              {desc}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6">{children}</div>
    </section>
  );
}

function WorkflowStageGuard({
  icon: Icon,
  title,
  desc,
  action,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[280px] items-center justify-center rounded-lg border border-dashed border-[#BBD2EA] bg-[#FBFDFF] p-8 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
          <Icon className="h-6 w-6" />
        </div>
        <p
          className="mt-4 text-[22px] text-[#14233A]"
          style={{ fontWeight: 840 }}
        >
          {title}
        </p>
        <p className="mx-auto mt-2 max-w-xl text-[16px] leading-relaxed text-[#667486]">
          {desc}
        </p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}

function WorkflowStepper({
  activeStepId,
  stage,
}: {
  activeStepId: WorkflowStepId;
  stage: WorkflowStage;
}) {
  return (
    <aside className="hidden xl:block">
      <div className="sticky top-[172px] rounded-lg border border-[#CFE0F2] bg-white/95 p-3 shadow-[0_18px_50px_-38px_rgba(28,64,108,0.5)] backdrop-blur">
        <div className="px-2 py-2">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#5792CF]">
            Workflow
          </p>
          <p
            className="mt-1 text-[18px] text-[#14233A]"
            style={{ fontWeight: 820 }}
          >
            현재 단계
          </p>
        </div>

        <ol className="mt-1 space-y-2">
          {workflowSteps.map((step, index) => {
            const active = step.id === activeStepId;
            const available = isStageAtLeast(stage, step.requiredStage);
            const complete = stageRank[stage] > stageRank[step.requiredStage];
            const Icon = step.icon;

            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => scrollToStep(step.id)}
                  aria-current={active ? "step" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-[#256FC1] bg-[#EEF6FF] text-[#14233A] shadow-[0_12px_28px_-24px_rgba(37,111,193,0.72)]"
                      : available
                        ? "border-[#D7E8DC] bg-[#FBFEFC] text-[#253B55]"
                        : "border-[#E3ECF6] bg-white text-[#667486] hover:border-[#BBD2EA] hover:bg-[#FBFDFF]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      active
                        ? "bg-[#256FC1] text-white"
                        : available
                          ? "bg-[#E7F4EC] text-[#317657]"
                          : "bg-[#F2F5F8] text-[#7A8898]"
                    }`}
                  >
                    {complete ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block text-[15px]"
                      style={{ fontWeight: active ? 820 : 720 }}
                    >
                      {index + 1}. {step.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-[#7A8898]">
                      {complete ? "완료" : available ? "진행 가능" : step.desc}
                    </span>
                  </span>
                  {active ? (
                    <ChevronRight className="h-4 w-4 text-[#256FC1]" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}

function MobileStepSummary({ activeStepId }: { activeStepId: WorkflowStepId }) {
  const activeStep =
    workflowSteps.find((step) => step.id === activeStepId) ?? workflowSteps[0];

  return (
    <div className="xl:hidden rounded-lg border border-[#DCE6F2] bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">
            현재 단계
          </p>
          <p
            className="mt-1 text-[18px] text-[#14233A]"
            style={{ fontWeight: 820 }}
          >
            {activeStep.label}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          {workflowSteps.map((step, index) => (
            <button
              key={step.id}
              type="button"
              onClick={() => scrollToStep(step.id)}
              aria-label={`${step.label}로 이동`}
              className={`h-9 w-9 rounded-lg text-[13px] ${
                activeStepId === step.id
                  ? "bg-[#256FC1] text-white"
                  : "bg-[#F2F5F8] text-[#667486]"
              }`}
              style={{ fontWeight: 780 }}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PageIntro({ stage }: { stage: WorkflowStage }) {
  const metrics = isStageAtLeast(stage, "extracted")
    ? [
        ["추출 대상", "46명"],
        ["확인 필요", "7건"],
        ["예상 완료", "8분"],
      ]
    : isStageAtLeast(stage, "uploaded")
      ? [
          ["업로드", "3건"],
          ["처리 상태", "대기"],
          ["다음 단계", "추출"],
        ]
      : [
          ["업로드", "0건"],
          ["처리 상태", "준비"],
          ["다음 단계", "업로드"],
        ];

  return (
    <section className="px-1 py-2 lg:py-3">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
        <UploadCloud className="h-4 w-4" />
        문서 업로드 워크플로우
      </div>
      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1
            className="text-[34px] leading-tight tracking-[-0.03em] text-[#14233A] sm:text-[42px]"
            style={{ fontWeight: 840 }}
          >
            업로드부터 송신까지 한 화면에서 처리
          </h1>
          <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#5D6B7B]">
            파일을 올리기 전에는 이후 단계의 더미 데이터가 보이지 않습니다. 실제
            업무처럼 업로드, 추출, 검토가 끝날 때마다 다음 내용이 열립니다.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center sm:min-w-[360px]">
          {metrics.map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg bg-white px-3 py-3 shadow-[0_10px_28px_-24px_rgba(28,64,108,0.42)] ring-1 ring-[#E1EAF4]"
            >
              <p className="text-[12px] text-[#667486]">{label}</p>
              <p
                className="mt-1 text-[22px] text-[#14233A]"
                style={{ fontWeight: 820 }}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function UploadSection({
  stage,
  onUpload,
}: {
  stage: WorkflowStage;
  onUpload: () => void;
}) {
  const [selectedKind, setSelectedKind] = useState("CARE_RECORD");
  const hasUpload = isStageAtLeast(stage, "uploaded");
  const kinds = [
    {
      id: "CARE_RECORD",
      label: "케어 기록",
      desc: "어르신명, 기록일자, 담당팀, 기록내용",
    },
    {
      id: "PROGRAM_LOG",
      label: "운영기록지",
      desc: "프로그램 메타와 참여자 목록",
    },
    {
      id: "CONSULTATION_LOG",
      label: "상담일지",
      desc: "상담일시, 대상자, 내용, 조치내용",
    },
  ];

  return (
    <WorkflowShell
      id="upload"
      number="1"
      icon={UploadCloud}
      eyebrow="Upload"
      title="문서 업로드"
      desc="파일 종류를 먼저 선택한 뒤 엑셀 파일을 올립니다. 업로드 즉시 확장자, 용량, 필수 컬럼을 검증합니다."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <div className="grid gap-2">
            {kinds.map((kind) => (
              <button
                key={kind.id}
                type="button"
                onClick={() => setSelectedKind(kind.id)}
                className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
                  selectedKind === kind.id
                    ? "border-[#256FC1] bg-[#EEF6FF]"
                    : "border-[#DCE6F2] bg-white hover:border-[#BBD2EA]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    selectedKind === kind.id
                      ? "bg-[#256FC1] text-white"
                      : "bg-[#F2F5F8] text-[#7A8898]"
                  }`}
                >
                  {selectedKind === kind.id ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" />
                  )}
                </span>
                <span>
                  <span
                    className="block text-[16px] text-[#14233A]"
                    style={{ fontWeight: 760 }}
                  >
                    {kind.label}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-[#667486]">
                    {kind.desc}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-4">
            <p
              className="text-[15px] text-[#253B55]"
              style={{ fontWeight: 760 }}
            >
              업로드 전 확인
            </p>
            <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-[#667486]">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#317657]" />
                .xlsx 파일, 최대 50MB까지 허용
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#317657]" />
                같은 기간 자료는 중복 여부를 먼저 안내
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#317657]" />
                상담일지는 보호자 노출 여부를 별도로 검토
              </li>
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border-2 border-dashed border-[#AAC8E8] bg-[#FBFDFF] p-7 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
              <UploadCloud className="h-8 w-8" />
            </div>
            <h3
              className="mt-5 text-[24px] tracking-[-0.02em] text-[#14233A]"
              style={{ fontWeight: 820 }}
            >
              파일을 끌어오거나 선택해 주세요
            </h3>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#667486]">
              선택된 종류:{" "}
              <span className="text-[#256FC1]">{selectedKind}</span>. 검증이
              끝나면 다음 단계에서 결과를 확인합니다.
            </p>
            <button
              type="button"
              onClick={onUpload}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-[#256FC1] px-5 text-[16px] text-white transition hover:bg-[#1F5FA7]"
              style={{ fontWeight: 760 }}
            >
              <FileSpreadsheet className="h-5 w-5" />
              {hasUpload ? "업로드 다시 처리" : "샘플 업로드 완료 처리"}
            </button>
          </div>

          {hasUpload ? (
            <div className="space-y-2">
              {uploadedDocuments.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-4 rounded-lg border border-[#E1EAF4] bg-white p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                    <FileCheck2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-[15px] text-[#14233A]"
                      style={{ fontWeight: 760 }}
                    >
                      {file.name}
                    </p>
                    <p className="mt-1 text-[13px] text-[#7A8898]">
                      {file.kind} · {file.rows}
                    </p>
                  </div>
                  <StatusBadge status={file.status} />
                </div>
              ))}
            </div>
          ) : (
            <WorkflowStageGuard
              icon={FileSpreadsheet}
              title="아직 업로드된 문서가 없습니다"
              desc="문서를 올리기 전에는 추출 결과와 이후 단계 데이터가 표시되지 않습니다."
            />
          )}
        </div>
      </div>
    </WorkflowShell>
  );
}

function ExtractionSection({
  stage,
  onExtractionComplete,
  onReviewComplete,
}: {
  stage: WorkflowStage;
  onExtractionComplete: () => void;
  onReviewComplete: () => void;
}) {
  const hasUpload = isStageAtLeast(stage, "uploaded");
  const hasExtraction = isStageAtLeast(stage, "extracted");

  return (
    <WorkflowShell
      id="extraction"
      number="2"
      icon={FileCheck2}
      eyebrow="Extraction"
      title="추출 결과"
      desc="업로드된 원본에서 어르신과 기록을 매칭한 결과입니다. 필터와 페이지네이션으로 많은 어르신도 빠르게 검토합니다."
    >
      {!hasUpload ? (
        <WorkflowStageGuard
          icon={UploadCloud}
          title="업로드 후 확인할 수 있습니다"
          desc="먼저 1단계에서 문서를 업로드해야 추출 미리보기와 필터가 열립니다."
        />
      ) : !hasExtraction ? (
        <WorkflowStageGuard
          icon={FileCheck2}
          title="추출 처리를 기다리는 중입니다"
          desc="업로드된 문서 3건이 검증되었습니다. 추출 완료 후 어르신별 미리보기 표가 표시됩니다."
          action={
            <button
              type="button"
              onClick={onExtractionComplete}
              className="h-12 rounded-lg bg-[#256FC1] px-5 text-[16px] text-white"
              style={{ fontWeight: 780 }}
            >
              추출 완료 상태로 보기
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {extractionStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[14px] text-[#667486]">{stat.label}</p>
                    <p
                      className="mt-2 text-[30px] leading-none tracking-[-0.03em] text-[#14233A]"
                      style={{ fontWeight: 840 }}
                    >
                      {stat.value}
                    </p>
                  </div>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-lg ${toneClass[stat.tone as keyof typeof toneClass]}`}
                  >
                    <stat.icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-[#7A8898]">
                  {stat.desc}
                </p>
              </div>
            ))}
          </div>

          <ExtractionPreviewPage records={residentPreviewRecords} />

          {!isStageAtLeast(stage, "grouped") ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onReviewComplete}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#256FC1] px-5 text-[16px] text-white"
                style={{ fontWeight: 780 }}
              >
                추출 검토 완료
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </WorkflowShell>
  );
}

function GroupingSection({
  stage,
  onGroupingComplete,
}: {
  stage: WorkflowStage;
  onGroupingComplete: () => void;
}) {
  const enabled = isStageAtLeast(stage, "grouped");
  const [selectedGroupId, setSelectedGroupId] = useState(draftGroups[0].id);
  const selectedGroup = useMemo(
    () =>
      draftGroups.find((group) => group.id === selectedGroupId) ??
      draftGroups[0],
    [selectedGroupId],
  );

  return (
    <WorkflowShell
      id="grouping"
      number="3"
      icon={FolderKanban}
      eyebrow="Edit"
      title="수정/그룹화"
      desc="비슷한 초안은 그룹으로 묶고, 민감하거나 개별 확인이 필요한 내용은 카드 위에서 바로 수정합니다."
    >
      {!enabled ? (
        <WorkflowStageGuard
          icon={FileCheck2}
          title="추출 검토 후 열립니다"
          desc="어르신별 추출 결과를 확인해야 수정/그룹화 초안이 표시됩니다."
        />
      ) : (
        <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-3">
            {draftGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroupId(group.id)}
                className={`block w-full rounded-lg border bg-white p-4 text-left transition hover:border-[#BBD2EA] ${
                  selectedGroupId === group.id
                    ? "border-[#256FC1] ring-4 ring-[#256FC1]/10"
                    : "border-[#DCE6F2]"
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className="text-[20px] tracking-[-0.02em] text-[#14233A]"
                        style={{ fontWeight: 820 }}
                      >
                        {group.title}
                      </h3>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[12px] ${group.tone === "green" ? toneClass.green : group.tone === "orange" ? toneClass.orange : toneClass.blue}`}
                      >
                        {group.status}
                      </span>
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#4E6074]">
                      {group.message}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-lg bg-[#F6FAFE] px-4 py-3 text-center">
                    <p
                      className="text-[26px] leading-none text-[#14233A]"
                      style={{ fontWeight: 840 }}
                    >
                      {group.count}
                    </p>
                    <p className="mt-1 text-[12px] text-[#7A8898]">대상자</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {group.residents.map((resident) => (
                    <span
                      key={resident}
                      className="rounded-full bg-[#F2F5F8] px-3 py-1.5 text-[13px] text-[#4E6074]"
                    >
                      {resident}
                    </span>
                  ))}
                  {group.count > group.residents.length ? (
                    <span className="rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[13px] text-[#256FC1]">
                      +{group.count - group.residents.length}명
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[#DCE6F2] bg-[#FBFDFF] p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                <PencilLine className="h-5 w-5" />
              </span>
              <div>
                <p
                  className="text-[17px] text-[#14233A]"
                  style={{ fontWeight: 820 }}
                >
                  선택 초안 편집
                </p>
                <p className="mt-0.5 text-[13px] text-[#667486]">
                  {selectedGroup.title}
                </p>
              </div>
            </div>

            <label className="mt-5 block">
              <span
                className="text-[14px] text-[#253B55]"
                style={{ fontWeight: 760 }}
              >
                보호자 안내 문구
              </span>
              <textarea
                defaultValue={selectedGroup.message}
                key={selectedGroup.id}
                className="mt-2 min-h-[170px] w-full resize-none rounded-lg border border-[#CFE0F2] bg-white p-4 text-[15px] leading-relaxed text-[#14233A] outline-none focus:border-[#256FC1] focus:ring-4 focus:ring-[#256FC1]/10"
                maxLength={200}
              />
            </label>

            <div className="mt-4 rounded-lg border border-[#F0DEB9] bg-[#FFF9F1] p-3 text-[14px] leading-relaxed text-[#8A6330]">
              이름, 전화번호, 질병명처럼 민감한 표현은 발송 전에 한 번 더 확인해
              주세요.
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="h-11 rounded-lg border border-[#DCE6F2] bg-white text-[14px] text-[#4E6074]"
                style={{ fontWeight: 720 }}
              >
                임시 저장
              </button>
              <button
                type="button"
                onClick={onGroupingComplete}
                className="h-11 rounded-lg bg-[#256FC1] text-[14px] text-white"
                style={{ fontWeight: 760 }}
              >
                미리보기로 진행
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkflowShell>
  );
}

function PreviewSection({
  stage,
  onPreviewComplete,
}: {
  stage: WorkflowStage;
  onPreviewComplete: () => void;
}) {
  const enabled = isStageAtLeast(stage, "previewed");

  return (
    <WorkflowShell
      id="preview"
      number="4"
      icon={Eye}
      eyebrow="Preview"
      title="미리보기"
      desc="보호자가 알림톡과 상세페이지에서 보게 될 내용을 미리 확인합니다. 사진, 프로그램, 상담 노출 항목까지 함께 점검합니다."
    >
      {!enabled ? (
        <WorkflowStageGuard
          icon={FolderKanban}
          title="수정/그룹화 후 열립니다"
          desc="초안 편집과 승인 처리가 끝나야 보호자 미리보기 데이터가 표시됩니다."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className="rounded-lg bg-[#DDEAF6] p-4">
            <div className="rounded-lg bg-white p-5 shadow-[0_20px_48px_-36px_rgba(48,68,90,0.45)]">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF7F0] text-[#317657]">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <p
                    className="text-[15px] text-[#253B55]"
                    style={{ fontWeight: 800 }}
                  >
                    한결요양원 알림
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#7A8898]">
                    오늘 오후 6시 발송 예정
                  </p>
                </div>
              </div>
              <div className="mt-5 rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-4">
                <p
                  className="text-[18px] leading-relaxed text-[#14233A]"
                  style={{ fontWeight: 820 }}
                >
                  김영숙 어르신 오늘의 안부
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-[#4E6074]">
                  오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한
                  하루를 보내셨습니다.
                </p>
                <button
                  type="button"
                  className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#43A875] text-[15px] text-white"
                  style={{ fontWeight: 760 }}
                >
                  자세히 보기
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-[#7A8898]">
                수신 거부는 시설로 연락해 주세요. 본 메시지는 동의 보호자에게만
                발송됩니다.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#DCE6F2] bg-[#FBFDFF] p-4">
            <div className="flex flex-col gap-3 border-b border-[#E1EAF4] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3
                  className="text-[20px] text-[#14233A]"
                  style={{ fontWeight: 820 }}
                >
                  보호자 상세페이지 미리보기
                </h3>
                <p className="mt-1 text-[14px] text-[#667486]">
                  2026.04.27 · 김영숙 어르신 · 한결요양원
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#BBD2EA] bg-white px-3 text-[14px] text-[#256FC1]"
                style={{ fontWeight: 720 }}
              >
                새 탭 미리보기
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {[
                ["식사 상태", "아침 3/4 · 점심 1 · 저녁 3/4", "정상"],
                ["활력징후", "혈압 122/78 · 체온 36.5°C", "정상"],
                ["프로그램", "오후 원예 활동 참여", "노출"],
                ["상담 내용", "표시 안 함", "OFF"],
              ].map(([label, value, badge]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[#E1EAF4] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[14px] text-[#667486]">{label}</p>
                    <span className="rounded-full bg-[#F2F5F8] px-2.5 py-1 text-[12px] text-[#4E6074]">
                      {badge}
                    </span>
                  </div>
                  <p
                    className="mt-3 text-[16px] leading-relaxed text-[#14233A]"
                    style={{ fontWeight: 760 }}
                  >
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-lg border border-[#D7E8DC] bg-[#FBFEFC] p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-[#317657]" />
                <div>
                  <p
                    className="text-[15px] text-[#253B55]"
                    style={{ fontWeight: 760 }}
                  >
                    권한 확인
                  </p>
                  <p className="mt-1 text-[14px] leading-relaxed text-[#667486]">
                    보호자 상세페이지는 카카오 OAuth 인증 후 본인과 연결된
                    어르신 데이터만 노출됩니다.
                  </p>
                </div>
              </div>
            </div>

            {!isStageAtLeast(stage, "sendReady") ? (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={onPreviewComplete}
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#256FC1] px-5 text-[16px] text-white"
                  style={{ fontWeight: 780 }}
                >
                  미리보기 확인 완료
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </WorkflowShell>
  );
}

function SendSection({ stage }: { stage: WorkflowStage }) {
  const enabled = isStageAtLeast(stage, "sendReady");

  return (
    <WorkflowShell
      id="send"
      number="5"
      icon={Send}
      eyebrow="Send"
      title="송신"
      desc="승인된 초안을 발송 대기열에 넣습니다. 실제 발송 전 대상자와 제외 조건을 마지막으로 확인합니다."
    >
      {!enabled ? (
        <WorkflowStageGuard
          icon={Eye}
          title="미리보기 확인 후 열립니다"
          desc="보호자 미리보기까지 확인해야 송신 준비 상태와 최종 버튼이 표시됩니다."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-lg border border-[#DCE6F2] bg-[#FBFDFF] p-4">
            <div className="flex flex-col gap-4 border-b border-[#E1EAF4] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3
                  className="text-[20px] text-[#14233A]"
                  style={{ fontWeight: 820 }}
                >
                  발송 대상 요약
                </h3>
                <p className="mt-1 text-[14px] text-[#667486]">
                  동의, 매칭, 퇴소 여부를 기준으로 자동 산정됩니다.
                </p>
              </div>
              <span
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#EEF6FF] px-3 text-[14px] text-[#256FC1]"
                style={{ fontWeight: 760 }}
              >
                TPL-B 일일 안내
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                ["발송 가능", "42명", "CONSENTED + kakao_uid"],
                ["제외", "4명", "미동의/퇴소/매칭 실패"],
                ["예약 시간", "18:00", "시설 기본값"],
              ].map(([label, value, desc]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[#E1EAF4] bg-white p-4"
                >
                  <p className="text-[13px] text-[#667486]">{label}</p>
                  <p
                    className="mt-2 text-[30px] leading-none text-[#14233A]"
                    style={{ fontWeight: 840 }}
                  >
                    {value}
                  </p>
                  <p className="mt-3 text-[12px] leading-relaxed text-[#7A8898]">
                    {desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {finalChecks.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-lg border border-[#E1EAF4] bg-white px-4 py-3"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E7F4EC] text-[#317657]">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="text-[15px] text-[#4E6074]">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#CFE0F2] bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                <CalendarClock className="h-5 w-5" />
              </span>
              <div>
                <p
                  className="text-[17px] text-[#14233A]"
                  style={{ fontWeight: 820 }}
                >
                  최종 작업
                </p>
                <p className="mt-0.5 text-[13px] text-[#667486]">
                  발송 전 테스트 권장
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                className="h-12 rounded-lg border border-[#DCE6F2] bg-white text-[15px] text-[#4E6074]"
                style={{ fontWeight: 720 }}
              >
                임시 저장
              </button>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#BBD2EA] bg-[#EEF6FF] text-[15px] text-[#256FC1]"
                style={{ fontWeight: 760 }}
              >
                <MessageCircle className="h-4 w-4" />
                테스트 발송
              </button>
              <button
                type="button"
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-lg bg-[#256FC1] px-5 py-3 text-[17px] text-white shadow-[0_18px_34px_-24px_rgba(37,111,193,0.8)]"
                style={{ fontWeight: 800 }}
              >
                <Send className="h-5 w-5" />
                발송 대기열에 넣기
              </button>
            </div>

            <div className="mt-5 rounded-lg bg-[#F6FAFE] p-4 text-[14px] leading-relaxed text-[#667486]">
              승인된 초안은 다음 발송 사이클에 처리됩니다. 데이터가 부족한
              어르신은 자동으로 스킵되고 보호자에게 메시지가 발송되지 않습니다.
            </div>
          </div>
        </div>
      )}
    </WorkflowShell>
  );
}

export function AdminWorkflowPage() {
  const activeStepId = useActiveWorkflowStep();
  const [stage, setStage] = useState<WorkflowStage>("idle");

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative">
        <div className="relative mx-auto max-w-[1320px] px-5 py-6 sm:px-8 lg:py-8">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_272px]">
            <div className="min-w-0 space-y-6">
              <PageIntro stage={stage} />
              <MobileStepSummary activeStepId={activeStepId} />
              <UploadSection
                stage={stage}
                onUpload={() => setStage("uploaded")}
              />
              <ExtractionSection
                stage={stage}
                onExtractionComplete={() => setStage("extracted")}
                onReviewComplete={() => setStage("grouped")}
              />
              <GroupingSection
                stage={stage}
                onGroupingComplete={() => setStage("previewed")}
              />
              <PreviewSection
                stage={stage}
                onPreviewComplete={() => setStage("sendReady")}
              />
              <SendSection stage={stage} />
            </div>

            <WorkflowStepper activeStepId={activeStepId} stage={stage} />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>
            한결 관리자 포털 · 문서 검토와 보호자 송신 업무를 안전하게
            진행합니다.
          </span>
          <span>운영 지원 pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
