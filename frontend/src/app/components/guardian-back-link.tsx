import { ChevronLeft } from "lucide-react";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";

type GuardianBackLinkVariant = "plain" | "mobileButton";

type GuardianBackLinkProps = {
  href?: string;
  label?: string;
  variant?: GuardianBackLinkVariant;
};

export function GuardianBackLink({
  href = GUARDIAN_ROUTES.home,
  label = "홈으로",
  variant = "plain",
}: GuardianBackLinkProps) {
  const className =
    variant === "mobileButton"
      ? "mb-5 inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#C7D1DE] px-3 text-[14px] text-[#13233C] md:hidden"
      : "mb-5 inline-flex items-center gap-2 text-[14px] text-[#526072]";
  const fontWeight = variant === "mobileButton" ? 820 : 760;

  return (
    <a href={href} className={className} style={{ fontWeight }}>
      <ChevronLeft className="h-4 w-4" />
      {label}
    </a>
  );
}
