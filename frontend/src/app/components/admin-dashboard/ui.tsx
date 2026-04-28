import type { ReactNode } from "react";
import type { StatusTone, Tone } from "./types";

const toneClass: Record<Tone, string> = {
  blue: "bg-[#EEF1F5] text-[#263247]",
  green: "bg-[#E9F1EC] text-[#3F7251]",
  orange: "bg-[#FFF6E8] text-[#B7761F]",
  red: "bg-[#FFF0F0] text-[#C75454]",
  slate: "bg-[#F4F6F8] text-[#596371]",
};

const statusClass: Record<StatusTone, string> = {
  done: "bg-[#E9F1EC] text-[#3F7251]",
  progress: "bg-[#EEF1F5] text-[#263247]",
  warning: "bg-[#FFF6E8] text-[#B7761F]",
  ready: "bg-[#F2F0FF] text-[#6657C7]",
  muted: "bg-[#F4F6F8] text-[#596371]",
};

export function AdminCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[12px] uppercase text-[#6E7786]">{eyebrow}</p>
        )}
        <h2 className="mt-1 text-[20px] text-[#172033]" style={{ fontWeight: 780 }}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function ToneIcon({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${toneClass[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex rounded px-2.5 py-1 text-[12px] ${statusClass[tone]}`}>
      {children}
    </span>
  );
}
