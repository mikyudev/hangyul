import { CalendarDays, ClipboardList, FileText, Home } from "lucide-react";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";
import { GuardianBrandLink } from "./guardian-logo";
import { GuardianNotificationButton } from "./guardian-notification";
import { GuardianUserMenu } from "./guardian-user-menu";

type GuardianHeaderActive = "home" | "records" | "programs" | "insights" | null;

type GuardianHeaderProps = {
  guardianName: string;
  active?: GuardianHeaderActive;
  variant?: "default" | "wide";
};

const NAV_ITEMS = [
  { key: "home", label: "홈", href: GUARDIAN_ROUTES.home, icon: Home },
  { key: "records", label: "기록", href: GUARDIAN_ROUTES.records, icon: ClipboardList },
  { key: "programs", label: "프로그램 일정", href: GUARDIAN_ROUTES.programs, icon: CalendarDays },
  { key: "insights", label: "변화 리포트", href: GUARDIAN_ROUTES.insights, icon: FileText },
] as const;

export function GuardianHeader({ guardianName, active = null, variant = "default" }: GuardianHeaderProps) {
  const isWide = variant === "wide";
  const heightClassName = isWide ? "min-h-[74px]" : "min-h-[70px]";
  const navHeightClassName = isWide ? "h-[74px]" : "h-[70px]";
  const widthClassName = isWide ? "max-w-[1560px]" : "max-w-[1320px]";
  const paddingClassName = isWide ? "px-8 min-[1640px]:px-0" : "px-5";
  const logoTextClassName = isWide ? "text-[25px] text-[#0C1E39]" : "text-[24px] text-[#0C1E39]";
  const actionGapClassName = isWide ? "gap-4" : "gap-3";

  return (
    <header className="sticky top-0 z-30 border-b border-[#D8E1EC] bg-white/95 backdrop-blur">
      <div className={`mx-auto flex w-full items-center ${heightClassName} ${widthClassName} ${paddingClassName}`}>
        <GuardianBrandLink textClassName={logoTextClassName} />

        <nav
          className={`ml-auto hidden ${navHeightClassName} items-center gap-2 whitespace-nowrap text-[15px] text-[#17233C] md:flex`}
          style={{ fontWeight: 800 }}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = item.key === active;
            return (
              <a
                key={item.key}
                href={item.href}
                className={`inline-flex h-10 items-center gap-2 rounded-[9px] px-3 transition ${
                  selected ? "bg-[#EAF5EF] text-[#174C35]" : "text-[#5A6880] hover:bg-[#F3F6FA] hover:text-[#17233C]"
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${selected ? "text-[#23734F]" : "text-[#5A6880]"}`} />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className={`ml-auto flex items-center ${actionGapClassName} md:ml-8`}>
          <GuardianNotificationButton />
          <GuardianUserMenu name={guardianName || "보호자"} className="hidden md:block" />
        </div>
      </div>
    </header>
  );
}
