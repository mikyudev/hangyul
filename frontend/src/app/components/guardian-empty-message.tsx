import type { ReactNode } from "react";

type GuardianEmptyMessageSurface = "muted" | "white";
type GuardianEmptyMessageSize = "default" | "compact" | "inline" | "large";

type GuardianEmptyMessageProps = {
  children: ReactNode;
  className?: string;
  surface?: GuardianEmptyMessageSurface;
  size?: GuardianEmptyMessageSize;
};

const surfaceClassNames: Record<GuardianEmptyMessageSurface, string> = {
  muted: "bg-[#F8FAFC]",
  white: "bg-white",
};

const sizeClassNames: Record<GuardianEmptyMessageSize, string> = {
  compact: "rounded-[8px] px-3 py-4 text-[13px]",
  default: "rounded-[10px] p-5 text-[15px]",
  inline: "rounded-[9px] px-4 py-3 text-[14px]",
  large: "rounded-[12px] p-6 text-[16px]",
};

export function GuardianEmptyMessage({
  children,
  className = "",
  surface = "muted",
  size = "default",
}: GuardianEmptyMessageProps) {
  return (
    <p
      className={`border border-dashed border-[#C6D1DE] text-[#66758A] ${surfaceClassNames[surface]} ${sizeClassNames[size]} ${className}`}
    >
      {children}
    </p>
  );
}
