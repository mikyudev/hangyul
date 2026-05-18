import { CalendarDays, Home, UserRound } from "lucide-react";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";

type GuardianBottomNavActive = "home" | "programs" | "mypage";

type GuardianBottomNavProps = {
  active?: GuardianBottomNavActive | null;
  dark?: boolean;
};

const ITEMS = [
  { key: "home", label: "홈", href: GUARDIAN_ROUTES.home, icon: Home },
  { key: "programs", label: "일정", href: GUARDIAN_ROUTES.programs, icon: CalendarDays },
  { key: "mypage", label: "마이", href: GUARDIAN_ROUTES.mypage, icon: UserRound },
] as const;

export function GuardianBottomNav({ active = null, dark = false }: GuardianBottomNavProps) {
  const wrapperClassName = dark
    ? "fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px] border-t border-white/10 bg-[#071D36]/96 px-5 pb-4 pt-3 backdrop-blur md:hidden"
    : "fixed inset-x-0 bottom-0 z-20 border-t border-[#D8E1EC] bg-white/96 px-5 pb-4 pt-3 shadow-[0_-14px_34px_-28px_rgba(17,24,39,0.32)] backdrop-blur md:hidden";
  const textClassName = dark ? "text-white" : "text-[#243247]";

  return (
    <nav className={wrapperClassName}>
      <div className={`mx-auto grid max-w-[430px] grid-cols-3 text-center text-[12px] ${textClassName}`}>
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const selected = item.key === active;
          const iconClassName = dark
            ? selected
              ? "fill-[#BEE6CC] text-[#BEE6CC]"
              : "text-white/78"
            : selected
              ? "text-[#23734F]"
              : "text-[#6B7789]";

          return (
            <a key={item.key} href={item.href} className="flex flex-col items-center gap-1.5">
              <span className={`flex h-9 w-12 items-center justify-center rounded-full ${selected ? (dark ? "bg-white/12" : "bg-[#EAF5EF]") : ""}`}>
                <Icon className={`h-6 w-6 ${iconClassName}`} />
              </span>
              <span style={{ fontWeight: selected ? 840 : 720 }}>{item.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
