import { CheckCircle2, CircleDot, LockKeyhole } from "lucide-react";
import type { WorkflowStepState } from "./types";
import { WorkflowCard } from "./workflow-ui";

const steps: Array<{ label: string; state: WorkflowStepState; desc: string }> = [
  { label: "업로드", state: "complete", desc: "문서 3건 등록" },
  { label: "추출 결과", state: "complete", desc: "AI 정제 완료" },
  { label: "수정/그룹화", state: "active", desc: "현재 검토 중" },
  { label: "미리보기", state: "pending", desc: "보호자 화면 확인" },
  { label: "송신", state: "pending", desc: "최종 발송" },
];

function StepIcon({ state }: { state: WorkflowStepState }) {
  if (state === "complete") {
    return <CheckCircle2 className="h-4 w-4" />;
  }

  if (state === "active") {
    return <CircleDot className="h-4 w-4" />;
  }

  return <LockKeyhole className="h-4 w-4" />;
}

export function WorkflowProgressCard() {
  return (
    <WorkflowCard className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#5792CF]">Current Flow</p>
          <h2 className="mt-1 text-[20px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 820 }}>
            현재 작업 흐름
          </h2>
        </div>
        <span className="rounded-full bg-[#EEF6FF] px-3 py-1 text-[12px] text-[#256FC1]" style={{ fontWeight: 760 }}>
          3 / 5
        </span>
      </div>

      <ol className="mt-5 space-y-2.5">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className={`relative flex gap-3 rounded-[18px] border p-3 transition ${
              step.state === "active"
                ? "border-[#9FC4EA] bg-[#EEF6FF]"
                : step.state === "complete"
                  ? "border-[#D9EADD] bg-[#FBFEFC]"
                  : "border-[#E2EAF3] bg-white"
            }`}
          >
            {index < steps.length - 1 ? (
              <span className="absolute left-[25px] top-[44px] h-[18px] w-px bg-[#DCE6F2]" aria-hidden="true" />
            ) : null}
            <span
              className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                step.state === "active"
                  ? "bg-[#256FC1] text-white"
                  : step.state === "complete"
                    ? "bg-[#EDF7F1] text-[#4E8061]"
                    : "bg-[#F2F5F8] text-[#8A98A8]"
              }`}
            >
              <StepIcon state={step.state} />
            </span>
            <div className="min-w-0">
              <p
                className={`text-[15px] ${
                  step.state === "pending" ? "text-[#667486]" : "text-[#14233A]"
                }`}
                style={{ fontWeight: 760 }}
              >
                {index + 1}. {step.label}
              </p>
              <p className="mt-0.5 text-[12px] text-[#7A8898]">{step.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </WorkflowCard>
  );
}
