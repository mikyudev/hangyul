import type { CareRecordLoadingStep } from "./use-workflow-care-record-sse";

type LoadingStageProps = {
  fileName?: string;
  progress: number;
  step: CareRecordLoadingStep;
  processedCount: number;
  expectedCount: number;
};

type StepCopy = {
  title: string;
  description: (ctx: { processed: number; expected: number; fileName?: string }) => string;
};

const STEP_COPY: Record<CareRecordLoadingStep, StepCopy> = {
  uploading: {
    title: "파일을 안전하게 보내고 있어요",
    description: ({ fileName }) =>
      fileName ? `${fileName} 파일이 곧 도착해요` : "잠시만요, 곧 도착해요",
  },
  received: {
    title: "파일을 받았어요",
    description: () => "엑셀 내용을 살펴보고 있어요",
  },
  "refine-requested": {
    title: "AI에게 정제를 부탁했어요",
    description: () => "보호자가 읽기 쉬운 문장으로 다듬을 거예요",
  },
  refining: {
    title: "AI가 기록을 정제하고 있어요",
    description: ({ processed, expected }) =>
      expected > 0 ? `${processed} / ${expected}건 다듬는 중` : "기록을 한 줄씩 다듬고 있어요",
  },
  completed: {
    title: "마무리하고 있어요",
    description: () => "곧 검수 화면으로 이동해요",
  },
};

const STEP_ORDER: CareRecordLoadingStep[] = [
  "uploading",
  "received",
  "refine-requested",
  "refining",
  "completed",
];

export function LoadingStage({
  fileName,
  progress,
  step,
  processedCount,
  expectedCount,
}: LoadingStageProps) {
  const safeProgress = Math.max(0, Math.min(progress, 100));
  const copy = STEP_COPY[step];
  const description = copy.description({ processed: processedCount, expected: expectedCount, fileName });
  const currentIndex = STEP_ORDER.indexOf(step);

  return (
    <section className="border border-[#D8DEE8] bg-white p-8 sm:p-12">
      <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
        <StepArt step={step} />

        <div
          key={step}
          className="workflow-loading-copy mt-7 flex flex-col items-center"
          aria-live="polite"
        >
          <h2 className="text-[22px] leading-tight text-[#172033] sm:text-[24px]" style={{ fontWeight: 820 }}>
            {copy.title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#687383]">{description}</p>
        </div>

        <ol className="mt-7 flex w-full max-w-[420px] items-center justify-between gap-2" aria-hidden="true">
          {STEP_ORDER.map((s, idx) => {
            const isDone = idx < currentIndex || step === "completed";
            const isCurrent = idx === currentIndex && step !== "completed";
            return (
              <li key={s} className="flex flex-1 flex-col items-center">
                <span
                  className={[
                    "h-[8px] w-full",
                    isDone
                      ? "bg-[#263247]"
                      : isCurrent
                        ? "workflow-loading-pulse bg-[#5B7CFA]"
                        : "bg-[#E8EDF4]",
                  ].join(" ")}
                />
              </li>
            );
          })}
        </ol>

        <div className="mt-6 h-[4px] w-full overflow-hidden rounded-full bg-[#E8EDF4]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#5B7CFA] to-[#263247] transition-all duration-500"
            style={{ width: `${safeProgress}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] text-[#7A8898]">{safeProgress}% 완료</p>
      </div>
    </section>
  );
}

function StepArt({ step }: { step: CareRecordLoadingStep }) {
  return (
    <div
      className="relative flex h-32 w-32 items-center justify-center"
      role="status"
      aria-label="현재 처리 단계"
    >
      {step === "uploading" && <UploadingArt />}
      {step === "received" && <ReceivedArt />}
      {step === "refine-requested" && <RequestArt />}
      {step === "refining" && <RefiningArt />}
      {step === "completed" && <CompletedArt />}
    </div>
  );
}

function UploadingArt() {
  return (
    <svg viewBox="0 0 128 128" className="h-full w-full">
      <g className="workflow-loading-paper-float">
        <rect x="40" y="44" width="48" height="60" rx="6" fill="#F4F6FB" stroke="#263247" strokeWidth="2.5" />
        <line x1="50" y1="60" x2="78" y2="60" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />
        <line x1="50" y1="70" x2="78" y2="70" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />
        <line x1="50" y1="80" x2="70" y2="80" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="workflow-loading-uplink">
        <path d="M64 36 L64 18" stroke="#5B7CFA" strokeWidth="3" strokeLinecap="round" />
        <path d="M56 26 L64 18 L72 26" stroke="#5B7CFA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
}

function ReceivedArt() {
  return (
    <svg viewBox="0 0 128 128" className="h-full w-full">
      <circle cx="64" cy="64" r="44" fill="#EAF2FF" />
      <circle cx="64" cy="64" r="44" fill="none" stroke="#5B7CFA" strokeWidth="3" />
      <path
        d="M44 66 L58 80 L86 50"
        fill="none"
        stroke="#263247"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="workflow-loading-check-draw"
      />
    </svg>
  );
}

function RequestArt() {
  return (
    <svg viewBox="0 0 128 128" className="h-full w-full">
      <rect x="14" y="46" width="38" height="48" rx="5" fill="#F4F6FB" stroke="#263247" strokeWidth="2.5" />
      <line x1="22" y1="58" x2="44" y2="58" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />
      <line x1="22" y1="66" x2="44" y2="66" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />
      <line x1="22" y1="74" x2="38" y2="74" stroke="#C3CCDA" strokeWidth="2" strokeLinecap="round" />

      <path
        d="M52 70 L76 70"
        stroke="#D8DEE8"
        strokeWidth="2"
        strokeDasharray="2 4"
        strokeLinecap="round"
      />
      <g className="workflow-loading-dots">
        <circle cx="56" cy="70" r="3" fill="#5B7CFA" />
        <circle cx="64" cy="70" r="3" fill="#5B7CFA" />
        <circle cx="72" cy="70" r="3" fill="#5B7CFA" />
      </g>

      <g transform="translate(96 70)">
        <path
          d="M0 -18 L4.5 -5.5 L17 -5.5 L7 2.5 L11 15 L0 7.5 L-11 15 L-7 2.5 L-17 -5.5 L-4.5 -5.5 Z"
          fill="#5B7CFA"
          className="workflow-loading-star"
        />
      </g>
    </svg>
  );
}

function RefiningArt() {
  return (
    <svg viewBox="0 0 128 128" className="h-full w-full">
      <rect x="34" y="28" width="60" height="72" rx="6" fill="#F4F6FB" stroke="#263247" strokeWidth="2.5" />
      <line x1="44" y1="44" x2="84" y2="44" stroke="#C3CCDA" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="44" y1="56" x2="84" y2="56" stroke="#C3CCDA" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="44" y1="68" x2="78" y2="68" stroke="#C3CCDA" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="44" y1="80" x2="84" y2="80" stroke="#C3CCDA" strokeWidth="2.5" strokeLinecap="round" />

      <rect
        x="34"
        y="28"
        width="60"
        height="6"
        fill="#5B7CFA"
        opacity="0.45"
        className="workflow-loading-scan"
      />
    </svg>
  );
}

function CompletedArt() {
  return (
    <svg viewBox="0 0 128 128" className="h-full w-full workflow-loading-complete-float">
      <circle cx="64" cy="64" r="44" fill="#E6F7EE" />
      <circle cx="64" cy="64" r="44" fill="none" stroke="#1FAB6B" strokeWidth="3" />
      <path
        d="M44 66 L58 80 L86 50"
        fill="none"
        stroke="#1FAB6B"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
