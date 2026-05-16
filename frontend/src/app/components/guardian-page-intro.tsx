import type { ReactNode } from "react";

type GuardianPageIntroTitleSize = "default" | "large";

type GuardianPageIntroProps = {
  title: string;
  description: string;
  children?: ReactNode;
  titleSize?: GuardianPageIntroTitleSize;
};

const titleSizeClassNames: Record<GuardianPageIntroTitleSize, string> = {
  default: "md:text-[44px]",
  large: "md:text-[46px]",
};

export function GuardianPageIntro({
  title,
  description,
  children,
  titleSize = "default",
}: GuardianPageIntroProps) {
  return (
    <section className="border-b border-[#D8E1EC] pb-5">
      <div className={children ? "flex flex-col gap-4 md:flex-row md:items-end md:justify-between" : undefined}>
        <div>
          <h1 className={`break-keep text-[34px] leading-tight text-[#07162E] ${titleSizeClassNames[titleSize]}`} style={{ fontWeight: 940 }}>
            {title}
          </h1>
          <p className="mt-3 max-w-[720px] break-keep text-[16px] leading-relaxed text-[#526072]">
            {description}
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}
