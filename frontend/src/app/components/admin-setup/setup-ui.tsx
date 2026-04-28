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
    <section className={`border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] ${className}`}>
      {children}
    </section>
  );
}

export function SetupStatusBadge({ status }: { status: ValidationStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded px-2.5 py-1 text-[12px] ring-1 ${statusClass[status]}`}>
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
    <div className="border border-[#D8DEE8] bg-white p-3">
      <div className="grid gap-2 md:grid-cols-2">
        {steps.map((item) => {
          const active = item.n === step;
          const done = item.n < step;
          return (
            <div
              key={item.n}
              className={`border p-4 ${
                active
                  ? "border-[#263247] bg-[#EEF1F5]"
                  : done
                    ? "border-[#CFE8D8] bg-[#F3FAF5]"
                    : "border-[#D8DEE8] bg-[#FAFBFC]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center text-[15px] ${
                    active ? "bg-[#263247] text-white" : done ? "bg-[#3F7251] text-white" : "bg-white text-[#7A8898]"
                  }`}
                  style={{ fontWeight: 760 }}
                >
                  {item.n}
                </span>
                <div>
                  <div className="text-[16px] text-[#172033]" style={{ fontWeight: 760 }}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[13px] text-[#687383]">{item.desc}</div>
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
    { label: labels.total, value: total, tone: "text-[#172033]", bg: "bg-[#F4F6F8]" },
    { label: labels.valid, value: valid, tone: "text-[#4E8061]", bg: "bg-[#EDF7F1]" },
    { label: labels.duplicate, value: duplicate, tone: "text-[#B7761F]", bg: "bg-[#FFF6E8]" },
    { label: labels.needsReview, value: needsReview, tone: "text-[#C75454]", bg: "bg-[#FFF0F0]" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className={`border border-[#D8DEE8] ${item.bg} p-4`}>
          <div className="text-[13px] text-[#687383]">{item.label}</div>
          <div className={`mt-2 text-[28px] leading-none ${item.tone}`} style={{ fontWeight: 800 }}>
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
          className={`border px-3.5 py-2 text-[13px] transition ${
            value === filter.value
              ? "border-[#263247] bg-[#263247] text-white"
              : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
