import { GUARDIAN_ROUTES } from "../lib/guardian-routes";

export const GUARDIAN_BRAND_NAME = "한결";

export function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path
        fill="currentColor"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
      />
      <path
        fill="currentColor"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
      />
      <path
        fill="currentColor"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
      />
    </svg>
  );
}

export function GuardianLogoMark({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return <HangyeolTreeLogo className={`h-9 w-7 shrink-0 ${dark ? "text-white" : "text-[#10241D]"} ${className}`} />;
}

export function GuardianBrandLink({
  dark = false,
  className = "",
  textClassName = "",
}: {
  dark?: boolean;
  className?: string;
  textClassName?: string;
}) {
  return (
    <a href={GUARDIAN_ROUTES.home} className={`flex items-center gap-3 ${className}`}>
      <GuardianLogoMark dark={dark} />
      <span className={textClassName || `text-[25px] ${dark ? "text-white" : "text-[#0C1E39]"}`} style={{ fontWeight: 900 }}>
        {GUARDIAN_BRAND_NAME}
      </span>
    </a>
  );
}
