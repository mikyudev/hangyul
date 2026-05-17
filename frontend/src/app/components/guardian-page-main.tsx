import type { ReactNode } from "react";

type GuardianPageMainWidth = "narrow" | "wide";

type GuardianPageMainProps = {
  children: ReactNode;
  className?: string;
  maxWidth?: GuardianPageMainWidth;
};

const maxWidthClassNames: Record<GuardianPageMainWidth, string> = {
  narrow: "max-w-[1180px]",
  wide: "max-w-[1320px]",
};

export function GuardianPageMain({
  children,
  className = "",
  maxWidth = "wide",
}: GuardianPageMainProps) {
  return (
    <main className={`mx-auto w-full ${maxWidthClassNames[maxWidth]} px-4 py-6 sm:px-5 md:py-8 ${className}`}>
      {children}
    </main>
  );
}
