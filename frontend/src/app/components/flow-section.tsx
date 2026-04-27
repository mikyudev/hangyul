import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  Layers3,
  LogIn,
  PencilLine,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserPlus,
  UsersRound,
} from "lucide-react";

type FlowGroupTone = "setup" | "processing" | "output";

type FlowStep = {
  number: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  ai?: boolean;
  final?: boolean;
};

type FlowGroup = {
  id: FlowGroupTone;
  eyebrow: string;
  title: string;
  desc: string;
  summary: string;
  steps: FlowStep[];
};

const flowGroups: FlowGroup[] = [
  {
    id: "setup",
    eyebrow: "Setup",
    title: "기반 구축",
    desc: "시설과 어르신, 보호자 정보를 먼저 정리해 이후 자동화가 흔들리지 않게 준비합니다.",
    summary: "01-05",
    steps: [
      { number: "01", title: "로그인 / 계정 확인", desc: "시설 단위 계정으로 안전하게 접속", icon: LogIn },
      { number: "02", title: "최초 온보딩", desc: "시설명, 발송 시간, 기본 설정 입력", icon: ShieldCheck },
      { number: "03", title: "입소자 등록", desc: "어르신 명단과 호실 정보를 구성", icon: UsersRound },
      { number: "04", title: "보호자 등록", desc: "동의 여부와 연락처를 어르신별 연결", icon: UserPlus },
      { number: "05", title: "기본 데이터 구축", desc: "방, 층, 프로그램 기준을 한 번에 정리", icon: ClipboardList },
    ],
  },
  {
    id: "processing",
    eyebrow: "Processing",
    title: "AI 정제",
    desc: "업로드된 기록을 어르신별로 구조화하고, 검토해야 할 내용만 실무자에게 드러냅니다.",
    summary: "06-10",
    steps: [
      { number: "06", title: "파일 업로드", desc: "케어기록, 운영기록지, 상담일지를 등록", icon: UploadCloud },
      { number: "07", title: "AI 텍스트 추출 및 정제", desc: "원본 기록을 보호자에게 읽히는 문장으로 변환", icon: Sparkles, ai: true },
      { number: "08", title: "데이터 분석 결과", desc: "식사, 활력, 프로그램, 상담 내용을 분류", icon: BarChart3 },
      { number: "09", title: "공통 요소 그룹화", desc: "비슷한 안부와 상태를 묶어 빠르게 검토", icon: Layers3 },
      { number: "10", title: "민감 정보 수정", desc: "개인정보와 노출 항목을 발송 전 점검", icon: PencilLine },
    ],
  },
  {
    id: "output",
    eyebrow: "Output",
    title: "최종 송신",
    desc: "마지막 확인 후 보호자에게 따뜻하고 정돈된 알림톡을 보냅니다.",
    summary: "11-12",
    steps: [
      { number: "11", title: "사진 업로드 / 임시 저장", desc: "일상 사진과 프로그램 내용을 함께 첨부", icon: ImagePlus },
      { number: "12", title: "최종 알림톡 송신", desc: "검토 완료본을 보호자에게 일괄 발송", icon: Send, final: true },
    ],
  },
];

const toneStyle: Record<FlowGroupTone, string> = {
  setup: "border-[#DDE8DF] bg-white",
  processing: "border-[#CFE3D8] bg-[#FBFDFB]",
  output: "border-[#E9DDBC] bg-[#FFFDF7]",
};

export function FlowSection() {
  return (
    <section id="flow" data-section-reveal className="bg-[#F4F6F2] py-28">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div data-section-heading className="mx-auto max-w-2xl text-center">
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
            Service Flow
          </span>
          <h2
            className="mt-3 tracking-tight text-[#1E2A24]"
            style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            업로드에서 알림톡까지,
            <br />
            3개의 흐름으로 가볍게 이어집니다
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#4B5A52]">
            복잡한 12단계는 시스템 안에서 흡수하고, 실무자는 업로드와 검토, 발송에 집중합니다.
          </p>
        </div>

        <div className="mt-16 space-y-6">
          {flowGroups.map((group) => (
            <div
              key={group.id}
              data-flow-group={group.id}
              className={`overflow-hidden rounded-[30px] border p-5 shadow-[0_30px_80px_-58px_rgba(30,42,36,0.45)] sm:p-6 ${toneStyle[group.id]}`}
            >
              <div className="grid gap-5 lg:grid-cols-[270px_1fr]">
                <div className="flex flex-col justify-between rounded-[24px] bg-[#1E2A24] p-6 text-white">
                  <div>
                    <span className="text-[12px] uppercase tracking-[0.18em] text-white/55">
                      {group.eyebrow}
                    </span>
                    <h3 className="mt-3 text-[30px] tracking-[-0.05em]" style={{ fontWeight: 760 }}>
                      {group.title}
                    </h3>
                    <p className="mt-4 text-[14px] leading-relaxed text-white/68">
                      {group.desc}
                    </p>
                  </div>
                  <div className="mt-8 flex items-end justify-between">
                    <span className="rounded-full bg-white/10 px-3 py-1.5 text-[12px] text-white/70">
                      {group.summary}
                    </span>
                    <span className="text-[52px] leading-none text-white/12" style={{ fontWeight: 780 }}>
                      {group.steps.length}
                    </span>
                  </div>
                </div>

                <div className={`grid gap-3 md:grid-cols-2 ${group.id === "output" ? "xl:grid-cols-2" : "xl:grid-cols-5"}`}>
                  {group.steps.map((step) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.number}
                        data-flow-card
                        data-ai-card={step.ai ? "" : undefined}
                        className={`relative min-h-[184px] overflow-hidden rounded-[22px] border p-5 ${
                          step.final
                            ? "border-[#1E2A24] bg-[#1E2A24] text-white shadow-[0_24px_54px_-34px_rgba(30,42,36,0.8)]"
                            : step.ai
                              ? "border-[#B8D7C6] bg-[#F7FCF9] text-[#1E2A24]"
                              : "border-[#E7ECE7] bg-white text-[#1E2A24]"
                        }`}
                      >
                        {step.ai ? (
                          <span className="pointer-events-none absolute right-4 top-4 h-16 w-16 rounded-full bg-[#B9E4C8]/35 blur-2xl" />
                        ) : null}
                        <div className="relative flex items-start justify-between gap-3">
                          <span
                            className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                              step.final ? "bg-white text-[#1E2A24]" : "bg-[#EAF1ED] text-[#4F7A6A]"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className={`text-[12px] ${step.final ? "text-white/50" : "text-[#7A8A81]"}`}>
                            {step.number}
                          </span>
                        </div>
                        <p className="relative mt-5 text-[17px] leading-snug tracking-[-0.04em]" style={{ fontWeight: 760 }}>
                          {step.title}
                        </p>
                        <p className={`relative mt-2 text-[13px] leading-relaxed ${step.final ? "text-white/64" : "text-[#5C6861]"}`}>
                          {step.desc}
                        </p>
                        {step.final ? (
                          <div className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] text-[#1E2A24]" style={{ fontWeight: 760 }}>
                            발송 준비 완료
                            <CheckCircle2 className="h-4 w-4" />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
