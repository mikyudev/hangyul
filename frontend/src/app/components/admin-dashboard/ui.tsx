import type { ReactNode } from "react";
import type { StatusTone, Tone } from "./types";

const toneClass: Record<Tone, string> = {
  blue: "bg-[#EEF6FF] text-[#256FC1]",
  green: "bg-[#EDF7F1] text-[#4E8061]",
  orange: "bg-[#FFF6E8] text-[#B7761F]",
  red: "bg-[#FFF0F0] text-[#C75454]",
  slate: "bg-[#F2F5F8] text-[#5B6877]",
};

const statusClass: Record<StatusTone, string> = {
  done: "bg-[#EDF7F1] text-[#4E8061]",
  progress: "bg-[#EEF6FF] text-[#256FC1]",
  warning: "bg-[#FFF6E8] text-[#B7761F]",
  ready: "bg-[#F2F0FF] text-[#6657C7]",
  muted: "bg-[#F2F5F8] text-[#5B6877]",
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
      className={`rounded-[28px] border border-[#DCE6F2] bg-white shadow-[0_18px_60px_-50px_rgba(28,64,108,0.42)] ${className}`}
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
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">{eyebrow}</p>
        )}
        <h2 className="mt-1 text-[22px] tracking-[-0.035em] text-[#14233A]" style={{ fontWeight: 760 }}>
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
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${toneClass[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] ${statusClass[tone]}`}>
      {children}
    </span>
  );
}
