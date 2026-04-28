import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FileText,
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

type WorkflowStepId = "upload" | "review" | "send";
type WorkflowStage = "idle" | "uploaded" | "reviewed";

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
  reviewed: 2,
};

const workflowSteps: WorkflowStep[] = [
  { id: "upload", label: "문서 업로드", desc: "엑셀·PDF 등록", icon: UploadCloud, requiredStage: "uploaded" },
  { id: "review", label: "결과 수정 및 그룹화", desc: "필터·편집·그룹화", icon: FolderKanban, requiredStage: "reviewed" },
  { id: "send", label: "송신", desc: "미리보기 후 발송", icon: Send, requiredStage: "reviewed" },
];

const uploadedDocuments: UploadedDocument[] = [
  { id: "care", name: "장기요양급여 제공기록지.xlsx", kind: "CARE_RECORD", rows: "47명 · 312건", status: "검증 완료" },
  { id: "program", name: "프로그램 운영기록지.xlsx", kind: "PROGRAM_LOG", rows: "9개 프로그램 · 참여 41명", status: "검증 완료" },
  { id: "consult", name: "상담일지.xlsx", kind: "CONSULTATION_LOG", rows: "47명 · 124건", status: "확인 필요" },
  { id: "newsletter", name: "가정통신문.pdf", kind: "NEWSLETTER", rows: "표준 안내문", status: "검증 완료" },
];

const residentPreviewRecords: ResidentPreviewRecord[] = [
  { id: "r-001", name: "김영숙", room: "301호", floor: "3층", care: "식사 양호 · 체온 36.5°C", program: "오후 원예 활동 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-002", name: "박정자", room: "302호", floor: "3층", care: "점심 1/2 섭취", program: "인지 놀이 불참", consultation: "보호자 통화 기록", status: "확인 필요" },
  { id: "r-003", name: "이순례", room: "305호", floor: "3층", care: "혈압 정상 · 수면 7시간", program: "노래 교실 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-004", name: "최말순", room: "410호", floor: "4층", care: "외래 일정 메모", program: "산책 참여", consultation: "상담 노출 검토", status: "확인 필요" },
  { id: "r-005", name: "오춘자", room: "303호", floor: "3층", care: "아침 3/4 · 점심 1", program: "미술 활동 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-006", name: "윤길자", room: "307호", floor: "3층", care: "체온 36.7°C · 맥박 정상", program: "오전 체조 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-007", name: "한기철", room: "201호", floor: "2층", care: "수면 6시간 40분", program: "음악 감상 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-008", name: "문정호", room: "206호", floor: "2층", care: "점심 식사량 저하", program: "프로그램 휴식", consultation: "가족 문의 기록", status: "확인 필요" },
  { id: "r-009", name: "송미자", room: "209호", floor: "2층", care: "활력징후 정상", program: "종이접기 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-010", name: "장미숙", room: "311호", floor: "3층", care: "저녁 3/4 섭취", program: "산책 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-011", name: "김옥자", room: "312호", floor: "3층", care: "오후 피로감 관찰", program: "원예 활동 부분 참여", consultation: "보호자 요청사항 확인", status: "확인 필요" },
  { id: "r-012", name: "정복례", room: "315호", floor: "3층", care: "체온 36.4°C · 혈압 정상", program: "노래 교실 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-013", name: "하춘식", room: "401호", floor: "4층", care: "복약 완료 · 식사 양호", program: "인지 활동 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-014", name: "박영수", room: "402호", floor: "4층", care: "복약 시간 조정 메모", program: "오후 프로그램 참여", consultation: "노출 없음", status: "확인 필요" },
  { id: "r-015", name: "고순덕", room: "405호", floor: "4층", care: "수면 7시간 20분", program: "산책 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-016", name: "이만수", room: "408호", floor: "4층", care: "식사 양호 · 낙상 없음", program: "미술 활동 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-017", name: "조명자", room: "411호", floor: "4층", care: "아침 식사 소량", program: "프로그램 불참", consultation: "상담 노출 검토", status: "확인 필요" },
  { id: "r-018", name: "서복순", room: "416호", floor: "4층", care: "활력징후 정상", program: "음악 치료 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-019", name: "홍순애", room: "202호", floor: "2층", care: "체온 36.6°C", program: "오전 체조 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-020", name: "강태호", room: "203호", floor: "2층", care: "저녁 식사 1/2", program: "인지 놀이 참여", consultation: "보호자 통화 기록", status: "확인 필요" },
  { id: "r-021", name: "배순자", room: "207호", floor: "2층", care: "수면 8시간", program: "종이접기 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-022", name: "남기남", room: "308호", floor: "3층", care: "혈압 정상", program: "오후 원예 활동 참여", consultation: "노출 없음", status: "정상" },
  { id: "r-023", name: "전말례", room: "317호", floor: "3층", care: "기침 관찰 메모", program: "프로그램 휴식", consultation: "노출 없음", status: "확인 필요" },
  { id: "r-024", name: "유정희", room: "418호", floor: "4층", care: "식사 양호 · 체온 정상", program: "산책 참여", consultation: "노출 없음", status: "정상" },
];

const extractionStats = [
  { label: "매칭된 어르신", value: "46명", desc: "자동 매칭 43명, 후보 확인 3명", icon: UsersRound, tone: "blue" },
  { label: "케어 기록", value: "148건", desc: "식사, 활력징후, 수면 기록 포함", icon: ClipboardList, tone: "blue" },
  { label: "프로그램", value: "6건", desc: "참여자 기준 자동 그룹 생성", icon: Sparkles, tone: "blue" },
  { label: "확인 필요", value: "7건", desc: "상담일지 보호자 노출 검토", icon: AlertTriangle, tone: "orange" },
];

const draftGroups: DraftGroup[] = [
  {
    id: "stable",
    title: "안정 상태 공통 그룹",
    type: "공통",
    count: 28,
    residents: ["김영숙", "이순례", "오춘자", "윤길자", "한기철"],
    message: "오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한 하루를 보내셨습니다.",
    status: "일괄 승인 가능",
    tone: "green",
  },
  {
    id: "meal",
    title: "식사량 확인 그룹",
    type: "특이",
    count: 6,
    residents: ["박정자", "문정호", "송미자"],
    message: "점심 식사량이 평소보다 적어 직원이 컨디션을 살피고 있습니다. 저녁에는 무리 없이 식사하셨습니다.",
    status: "표현 확인",
    tone: "orange",
  },
  {
    id: "consultation",
    title: "상담일지 검토 그룹",
    type: "개별",
    count: 3,
    residents: ["최말순", "김옥자"],
    message: "보호자님과 공유해도 되는 상담 내용인지 확인한 뒤 상세페이지 노출 여부를 선택해 주세요.",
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
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      className="scroll-mt-[176px] rounded-lg border border-[#DCE6F2] bg-white p-4 shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)] sm:p-5"
    >
      <div className="flex flex-col gap-3 border-b border-[#E6EEF7] pb-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#5792CF]" style={{ fontWeight: 720 }}>
              {eyebrow}
            </p>
            <h2 className="mt-0.5 text-[20px] leading-tight tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
              {number}. {title}
            </h2>
            <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[#667486]">{desc}</p>
          </div>
        </div>
      </div>

      <div className="mt-4">{children}</div>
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
    <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-dashed border-[#BBD2EA] bg-[#FBFDFF] p-6 text-center">
      <div>
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
          <Icon className="h-5 w-5" />
        </div>
        <p className="mt-3 text-[16px] text-[#14233A]" style={{ fontWeight: 800 }}>
          {title}
        </p>
        <p className="mx-auto mt-1 max-w-xl text-[13px] leading-relaxed text-[#667486]">{desc}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}

function WorkflowStepper({ activeStepId, stage }: { activeStepId: WorkflowStepId; stage: WorkflowStage }) {
  return (
    <aside className="hidden xl:block">
      <div className="sticky top-[172px] rounded-lg border border-[#CFE0F2] bg-white/95 p-3 shadow-[0_18px_50px_-38px_rgba(28,64,108,0.5)] backdrop-blur">
        <div className="px-2 py-2">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#5792CF]">Workflow</p>
          <p className="mt-1 text-[18px] text-[#14233A]" style={{ fontWeight: 820 }}>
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
                        ? "border-[#DCE6F2] bg-white text-[#253B55]"
                        : "border-[#E3ECF6] bg-white text-[#667486] hover:border-[#BBD2EA] hover:bg-[#FBFDFF]"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      active ? "bg-[#256FC1] text-white" : available ? "bg-[#DBE9F8] text-[#1F5FA7]" : "bg-[#F2F5F8] text-[#7A8898]"
                    }`}
                  >
                    {complete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px]" style={{ fontWeight: active ? 820 : 720 }}>
                      {index + 1}. {step.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-[#7A8898]">{complete ? "완료" : available ? "진행 가능" : step.desc}</span>
                  </span>
                  {active ? <ChevronRight className="h-4 w-4 text-[#256FC1]" /> : null}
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
  const activeStep = workflowSteps.find((step) => step.id === activeStepId) ?? workflowSteps[0];

  return (
    <div className="xl:hidden rounded-lg border border-[#DCE6F2] bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">현재 단계</p>
          <p className="mt-1 text-[18px] text-[#14233A]" style={{ fontWeight: 820 }}>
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
                activeStepId === step.id ? "bg-[#256FC1] text-white" : "bg-[#F2F5F8] text-[#667486]"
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

function UploadSection({ stage, onUpload }: { stage: WorkflowStage; onUpload: () => void }) {
  const [selectedKind, setSelectedKind] = useState("CARE_RECORD");
  const hasUpload = isStageAtLeast(stage, "uploaded");
  const kinds: Array<{ id: string; label: string; desc: string; icon: LucideIcon }> = [
    { id: "CARE_RECORD", label: "장기요양급여 제공기록지", desc: "활력징후·식사·투약·욕창 등 일자별 기록", icon: FileSpreadsheet },
    { id: "PROGRAM_LOG", label: "프로그램 운영기록지", desc: "프로그램 일시·참여자·참여도/만족도/수행도", icon: ClipboardList },
    { id: "CONSULTATION_LOG", label: "상담일지", desc: "신체활동·인지·건강간호·기능회복훈련 특이사항", icon: PencilLine },
    { id: "NEWSLETTER", label: "가정통신문", desc: "보호자 발송용 안내문(PDF)", icon: FileText },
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
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-3">
          <div className="grid gap-1.5">
            {kinds.map((kind) => {
              const KindIcon = kind.icon;
              const isSelected = selectedKind === kind.id;
              return (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => setSelectedKind(kind.id)}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                    isSelected ? "border-[#256FC1] bg-[#EEF6FF]" : "border-[#DCE6F2] bg-white hover:border-[#BBD2EA]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isSelected ? "bg-[#256FC1] text-white" : "bg-[#EEF1F7] text-[#5D6B7B]"
                    }`}
                  >
                    {isSelected ? <Check className="h-3.5 w-3.5" /> : <KindIcon className="h-3.5 w-3.5" />}
                  </span>
                  <span>
                    <span className="block text-[14px] text-[#14233A]" style={{ fontWeight: 760 }}>
                      {kind.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-[#7A8898]">{kind.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-3">
            <p className="text-[13px] text-[#253B55]" style={{ fontWeight: 760 }}>
              업로드 전 확인
            </p>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-[#667486]">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-[#256FC1]" />
                .xlsx 파일, 최대 50MB까지 허용
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-[#256FC1]" />
                같은 기간 자료는 중복 여부를 먼저 안내
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-[#256FC1]" />
                상담일지는 보호자 노출 여부를 별도로 검토
              </li>
            </ul>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-lg border-2 border-dashed border-[#AAC8E8] bg-[#FBFDFF] p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-[17px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
              파일을 끌어오거나 선택해 주세요
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-[#667486]">
              선택된 종류: <span className="text-[#256FC1]">{selectedKind}</span>. 검증 후 다음 단계에서 결과를 확인합니다.
            </p>
            <button
              type="button"
              onClick={onUpload}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#256FC1] px-4 text-[14px] text-white transition hover:bg-[#1F5FA7]"
              style={{ fontWeight: 760 }}
            >
              <FileSpreadsheet className="h-4 w-4" />
              {hasUpload ? "업로드 다시 처리" : "샘플 업로드 완료 처리"}
            </button>
          </div>

          {hasUpload ? (
            <div className="space-y-1.5">
              {uploadedDocuments.map((file) => (
                <div key={file.id} className="flex items-center gap-3 rounded-lg border border-[#E1EAF4] bg-white p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-[#14233A]" style={{ fontWeight: 760 }}>
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7A8898]">
                      {file.kind} · {file.rows}
                    </p>
                  </div>
                  <StatusBadge status={file.status} />
                </div>
              ))}
            </div>
          ) : (
            <WorkflowStageGuard icon={FileSpreadsheet} title="아직 업로드된 문서가 없습니다" desc="문서를 올리기 전에는 추출 결과와 이후 단계 데이터가 표시되지 않습니다." />
          )}
        </div>
      </div>
    </WorkflowShell>
  );
}

function ReviewSection({
  stage,
  onReviewComplete,
}: {
  stage: WorkflowStage;
  onReviewComplete: () => void;
}) {
  const hasUpload = isStageAtLeast(stage, "uploaded");
  const isReviewed = isStageAtLeast(stage, "reviewed");

  return (
    <WorkflowShell
      id="review"
      number="2"
      icon={FolderKanban}
      eyebrow="Review"
      title="결과 수정 및 그룹화"
      desc="추출된 어르신별 기록을 필터로 검토하고, 그룹별 안내 문구를 다듬습니다."
    >
      {!hasUpload ? (
        <WorkflowStageGuard
          icon={UploadCloud}
          title="업로드 후 확인할 수 있습니다"
          desc="먼저 1단계에서 문서를 업로드하면 추출 결과 표와 자동 그룹이 표시됩니다."
        />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            {extractionStats.map((stat) => (
              <div key={stat.label} className="rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-2.5">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClass[stat.tone as keyof typeof toneClass]}`}>
                    <stat.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <p className="text-[12px] text-[#667486]">{stat.label}</p>
                      <p className="text-[17px] leading-none tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
                        {stat.value}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[#7A8898]">{stat.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <ExtractionPreviewPage records={residentPreviewRecords} groups={draftGroups} />

          {!isReviewed ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onReviewComplete}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#256FC1] px-4 text-[14px] text-white"
                style={{ fontWeight: 760 }}
              >
                결과 검토 완료
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </WorkflowShell>
  );
}

function SendSection({ stage }: { stage: WorkflowStage }) {
  const enabled = isStageAtLeast(stage, "reviewed");

  return (
    <WorkflowShell
      id="send"
      number="3"
      icon={Send}
      eyebrow="Send"
      title="송신"
      desc="보호자가 받게 될 화면을 확인하고, 대상과 조건을 마지막으로 점검한 뒤 발송합니다."
    >
      {!enabled ? (
        <WorkflowStageGuard
          icon={FolderKanban}
          title="결과 수정 및 그룹화 후 열립니다"
          desc="2단계에서 검토와 편집을 마쳐야 송신 화면이 활성화됩니다."
        />
      ) : (
        <div className="space-y-5">
          <div>
            <p className="text-[13px] text-[#253B55]" style={{ fontWeight: 760 }}>
              보호자가 받게 될 화면 미리보기
            </p>
            <p className="mt-0.5 text-[12px] text-[#7A8898]">알림톡 카드와 상세페이지를 동시에 확인합니다.</p>

            <div className="mt-2.5 grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)]">
              <div className="rounded-lg bg-[#DDEAF6] p-3">
                <div className="rounded-lg bg-white p-4 shadow-[0_20px_48px_-36px_rgba(48,68,90,0.45)]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                      <MessageCircle className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[13px] text-[#253B55]" style={{ fontWeight: 780 }}>
                        한결요양원 알림
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7A8898]">오늘 오후 6시 발송 예정</p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-lg border border-[#E1EAF4] bg-[#FBFDFF] p-3">
                    <p className="text-[14px] leading-snug text-[#14233A]" style={{ fontWeight: 800 }}>
                      김영숙 어르신 오늘의 안부
                    </p>
                    <p className="mt-2 text-[12px] leading-relaxed text-[#4E6074]">
                      오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한 하루를 보내셨습니다.
                    </p>
                    <button
                      type="button"
                      className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#256FC1] text-[13px] text-white"
                      style={{ fontWeight: 720 }}
                    >
                      자세히 보기
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#7A8898]">
                    수신 거부는 시설로 연락해 주세요. 본 메시지는 동의 보호자에게만 발송됩니다.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#DCE6F2] bg-[#FBFDFF] p-3">
                <div className="flex flex-col gap-2 border-b border-[#E1EAF4] pb-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h3 className="text-[14px] text-[#14233A]" style={{ fontWeight: 800 }}>
                      보호자 상세페이지
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#667486]">2026.04.28 · 김영숙 어르신 · 한결요양원</p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#BBD2EA] bg-white px-3 text-[12px] text-[#256FC1]"
                    style={{ fontWeight: 720 }}
                  >
                    새 탭 미리보기
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {[
                    ["식사 상태", "아침 3/4 · 점심 1 · 저녁 3/4", "정상"],
                    ["활력징후", "혈압 122/78 · 체온 36.5°C", "정상"],
                    ["프로그램", "오후 원예 활동 참여", "노출"],
                    ["상담 내용", "표시 안 함", "OFF"],
                  ].map(([label, value, badge]) => (
                    <div key={label} className="rounded-lg border border-[#E1EAF4] bg-white p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] text-[#667486]">{label}</p>
                        <span className="rounded-full bg-[#F2F5F8] px-2 py-0.5 text-[11px] text-[#4E6074]">{badge}</span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#14233A]" style={{ fontWeight: 720 }}>
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-lg border border-[#CFE0F2] bg-[#FBFDFF] p-2.5">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 text-[#256FC1]" />
                    <p className="text-[12px] leading-relaxed text-[#4E6074]">
                      보호자 상세페이지는 카카오 OAuth 인증 후 본인과 연결된 어르신 데이터만 노출됩니다.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-lg border border-[#DCE6F2] bg-[#FBFDFF] p-3">
              <div className="flex flex-col gap-2 border-b border-[#E1EAF4] pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-[14px] text-[#14233A]" style={{ fontWeight: 800 }}>
                    발송 대상 요약
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[#667486]">동의·매칭·퇴소 여부 기준으로 자동 산정됩니다.</p>
                </div>
                <span className="inline-flex h-8 items-center justify-center rounded-lg bg-[#EEF6FF] px-2.5 text-[12px] text-[#256FC1]" style={{ fontWeight: 720 }}>
                  TPL-B 일일 안내
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  ["발송 가능", "42명", "CONSENTED + kakao_uid"],
                  ["제외", "4명", "미동의/퇴소/매칭 실패"],
                  ["예약 시간", "18:00", "시설 기본값"],
                ].map(([label, value, desc]) => (
                  <div key={label} className="rounded-lg border border-[#E1EAF4] bg-white p-3">
                    <p className="text-[12px] text-[#667486]">{label}</p>
                    <p className="mt-1 text-[20px] leading-none text-[#14233A]" style={{ fontWeight: 820 }}>
                      {value}
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#7A8898]">{desc}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1.5">
                {finalChecks.map((item) => (
                  <div key={item} className="flex items-center gap-2.5 rounded-lg border border-[#E1EAF4] bg-white px-3 py-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[12px] text-[#4E6074]">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#CFE0F2] bg-white p-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                  <CalendarClock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[14px] text-[#14233A]" style={{ fontWeight: 800 }}>
                    최종 작업
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#667486]">발송 전 테스트 권장</p>
                </div>
              </div>

              <div className="mt-3 grid gap-1.5">
                <button type="button" className="h-10 rounded-lg border border-[#DCE6F2] bg-white text-[13px] text-[#4E6074]" style={{ fontWeight: 720 }}>
                  임시 저장
                </button>
                <button
                  type="button"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#BBD2EA] bg-[#EEF6FF] text-[13px] text-[#256FC1]"
                  style={{ fontWeight: 720 }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  테스트 발송
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-lg bg-[#256FC1] px-4 text-[14px] text-white shadow-[0_18px_34px_-24px_rgba(37,111,193,0.8)]"
                  style={{ fontWeight: 760 }}
                >
                  <Send className="h-4 w-4" />
                  발송 대기열에 넣기
                </button>
              </div>

              <div className="mt-3 rounded-lg bg-[#F6FAFE] p-3 text-[12px] leading-relaxed text-[#667486]">
                승인된 초안은 다음 발송 사이클에 처리됩니다. 데이터가 부족한 어르신은 자동으로 스킵됩니다.
              </div>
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
              <MobileStepSummary activeStepId={activeStepId} />
              <UploadSection
                stage={stage}
                onUpload={() => {
                  setStage("uploaded");
                  setTimeout(() => scrollToStep("review"), 80);
                }}
              />
              <ReviewSection
                stage={stage}
                onReviewComplete={() => {
                  setStage("reviewed");
                  setTimeout(() => scrollToStep("send"), 80);
                }}
              />
              <SendSection stage={stage} />
            </div>

            <WorkflowStepper activeStepId={activeStepId} stage={stage} />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>한결 관리자 포털 · 문서 검토와 보호자 송신 업무를 안전하게 진행합니다.</span>
          <span>운영 지원 contact@hangyeol.example</span>
        </div>
      </footer>
    </div>
  );
}
