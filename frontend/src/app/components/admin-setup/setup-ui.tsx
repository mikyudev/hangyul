import type { ReactNode } from "react";
import type { PreviewFilter, ValidationStatus } from "./types";

const statusClass: Record<ValidationStatus, string> = {
  "정상 등록 가능": "bg-[#EDF7F1] text-[#4E8061] ring-[#CFE8D8]",
  "중복 의심": "bg-[#FFF6E8] text-[#B7761F] ring-[#F4D9AF]",
  "필수값 누락": "bg-[#FFF0F0] text-[#C75454] ring-[#F3CACA]",
  "형식 오류": "bg-[#FFF0F0] text-[#C75454] ring-[#F3CACA]",
  "입소자 연결 필요": "bg-[#FFF6E8] text-[#B7761F] ring-[#F4D9AF]",
  "중복 연결 의심": "bg-[#FFF6E8] text-[#B7761F] ring-[#F4D9AF]",
  "수동 확인 필요": "bg-[#F2F0FF] text-[#6657C7] ring-[#DAD5FF]",
};

export function SetupCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[32px] border border-[#DCE6F2] bg-white shadow-[0_24px_80px_-58px_rgba(28,64,108,0.42)] ${className}`}>
      {children}
    </section>
  );
}

export function SetupStatusBadge({ status }: { status: ValidationStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ring-1 ${statusClass[status]}`}>
      {status}
    </span>
  );
}

export function SetupStepper({ step }: { step: 1 | 2 }) {
  const steps = [
    { n: 1, title: "입소자 등록", desc: "어르신 기본 정보 업로드" },
    { n: 2, title: "보호자 등록", desc: "보호자 연락처와 입소자 연결" },
  ];

  return (
    <div className="rounded-[30px] border border-[#DCE6F2] bg-white p-4 shadow-[0_18px_60px_-52px_rgba(28,64,108,0.36)]">
      <div className="grid gap-3 md:grid-cols-2">
        {steps.map((item) => {
          const active = item.n === step;
          const done = item.n < step;
          return (
            <div
              key={item.n}
              className={`rounded-[24px] border p-5 ${
                active
                  ? "border-[#BBD2EA] bg-[#EEF6FF]"
                  : done
                    ? "border-[#CFE8D8] bg-[#F3FAF5]"
                    : "border-[#E1EAF4] bg-[#FBFDFF]"
              }`}
            >
              <div className="flex items-center gap-4">
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl text-[18px] ${
                    active ? "bg-[#256FC1] text-white" : done ? "bg-[#4E8061] text-white" : "bg-white text-[#7A8898]"
                  }`}
                  style={{ fontWeight: 760 }}
                >
                  {item.n}
                </span>
                <div>
                  <div className="text-[19px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 760 }}>
                    {item.title}
                  </div>
                  <div className="mt-1 text-[14px] text-[#667486]">{item.desc}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UploadSummaryCard({
  total,
  valid,
  duplicate,
  needsReview,
  labels,
}: {
  total: number;
  valid: number;
  duplicate: number;
  needsReview: number;
  labels: {
    total: string;
    valid: string;
    duplicate: string;
    needsReview: string;
  };
}) {
  const items = [
    { label: labels.total, value: total, tone: "text-[#14233A]", bg: "bg-[#F4F8FC]" },
    { label: labels.valid, value: valid, tone: "text-[#4E8061]", bg: "bg-[#EDF7F1]" },
    { label: labels.duplicate, value: duplicate, tone: "text-[#B7761F]", bg: "bg-[#FFF6E8]" },
    { label: labels.needsReview, value: needsReview, tone: "text-[#C75454]", bg: "bg-[#FFF0F0]" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className={`rounded-[22px] ${item.bg} p-5`}>
          <div className="text-[14px] text-[#667486]">{item.label}</div>
          <div className={`mt-2 text-[34px] leading-none tracking-[-0.05em] ${item.tone}`} style={{ fontWeight: 800 }}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FilterTabs({
  value,
  onChange,
}: {
  value: PreviewFilter;
  onChange: (filter: PreviewFilter) => void;
}) {
  const filters: Array<{ value: PreviewFilter; label: string }> = [
    { value: "all", label: "전체 행" },
    { value: "valid", label: "정상 행" },
    { value: "needsReview", label: "수정 필요" },
    { value: "duplicate", label: "중복 의심" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          onClick={() => onChange(filter.value)}
          className={`rounded-full px-4 py-2 text-[14px] transition ${
            value === filter.value
              ? "bg-[#256FC1] text-white"
              : "border border-[#DCE6F2] bg-white text-[#4E6074] hover:border-[#BBD2EA] hover:text-[#256FC1]"
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
