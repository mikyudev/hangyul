import type { ReactNode } from "react";
import type { ReviewGroup } from "./types";

export function WorkflowCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[30px] border border-[#DCE6F2] bg-white shadow-[0_20px_70px_-58px_rgba(28,64,108,0.44)] ${className}`}>
      {children}
    </section>
  );
}

export function WorkflowSectionHeader({
  eyebrow,
  title,
  desc,
  action,
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
      <div>
        {eyebrow && <p className="text-[12px] uppercase tracking-[0.16em] text-[#5792CF]">{eyebrow}</p>}
        <h2 className="mt-1 text-[26px] tracking-[-0.045em] text-[#14233A]" style={{ fontWeight: 800 }}>
          {title}
        </h2>
        {desc && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#667486]">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function GroupStatusBadge({ group }: { group: ReviewGroup }) {
  const className = {
    green: "bg-[#EDF7F1] text-[#4E8061]",
    orange: "bg-[#FFF6E8] text-[#B7761F]",
    blue: "bg-[#EEF6FF] text-[#256FC1]",
    red: "bg-[#FFF0F0] text-[#C75454]",
  }[group.tone];

  return <span className={`rounded-full px-3 py-1.5 text-[13px] ${className}`}>{group.status}</span>;
}
