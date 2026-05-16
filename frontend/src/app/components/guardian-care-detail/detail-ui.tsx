import { CheckCircle2, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function TinyIconButton({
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

export function InfoChip({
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

export function SummaryCard({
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

export function SectionCard({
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

export function NoteList({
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

export function CheckRow({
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

export function StaffRow({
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
