import { useState } from "react";
import {
  Bell,
  CalendarDays,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Send,
  Settings,
  X,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { LogoText } from "../logo-text";

const navItems: Array<{ label: string; icon: LucideIcon; href: string; match: string[] }> = [
  { label: "업무 홈", icon: Home, href: "/admin/dashboard", match: ["/admin/dashboard"] },
  { label: "입소자 관리", icon: UsersRound, href: "/admin/residents", match: ["/admin/residents"] },
  { label: "알림톡 발송", icon: MessageCircle, href: "/admin/workflow", match: ["/admin/workflow"] },
  { label: "발송 내역", icon: Send, href: "/admin/sends", match: ["/admin/sends"] },
  { label: "일주일 알림", icon: CalendarDays, href: "/admin/weekly", match: ["/admin/weekly"] },
];

function PortalBrand() {
  return (
    <a href="/admin/dashboard" aria-label="한결 관리자 홈" className="evergreen-logo-hover flex items-center">
      <LogoText
        withMark
        className="text-[30px] leading-none text-[#111813] sm:text-[34px]"
        markClassName="h-9 w-9 sm:h-10 sm:w-10"
        textClassName="tracking-[-0.04em]"
      />
    </a>
  );
}

function IconButton({ label, icon: Icon, indicator = false }: { label: string; icon: LucideIcon; indicator?: boolean }) {
  return (
    <button
      type="button"
      className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247]"
      aria-label={label}
    >
      <Icon className="h-5 w-5" />
      {indicator ? <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#E65A5A] ring-2 ring-white" /> : null}
    </button>
  );
}

function MenuToggle({
  open,
  onClick,
}: {
  open: boolean;
  onClick: () => void;
}) {
  const Icon = open ? X : Menu;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={open ? "관리자 메뉴 닫기" : "관리자 메뉴 열기"}
      aria-expanded={open}
      className="flex h-13 w-13 shrink-0 items-center justify-center text-[#111813] transition hover:bg-[#F2F4F7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] sm:h-14 sm:w-14"
    >
      <Icon className="h-9 w-9" strokeWidth={2.8} />
    </button>
  );
}

function PortalMainHeader({
  menuOpen,
  onMenuToggle,
  showMenuToggle = true,
}: {
  menuOpen: boolean;
  onMenuToggle: () => void;
  showMenuToggle?: boolean;
}) {
  return (
    <div className="border-b border-[#E1E6ED] bg-white">
      <div className="mx-auto flex min-h-[88px] max-w-[1440px] items-center gap-4 px-5 py-3 sm:px-8">
        <div className="flex shrink-0 items-center gap-5">
          <PortalBrand />
          {showMenuToggle ? <MenuToggle open={menuOpen} onClick={onMenuToggle} /> : null}
        </div>

        <label className="hidden h-12 min-w-0 flex-1 max-w-[560px] items-center rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-5 transition focus-within:border-[#263247] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#263247]/10 md:flex">
          <Search className="h-5 w-5 text-[#7890A8]" />
          <input
            type="search"
            placeholder="입소자, 보호자, 문서명 검색"
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#14233A] outline-none placeholder:text-[#899BAD]"
          />
        </label>

        <div className="ml-auto flex items-center gap-2">
          <IconButton label="알림" icon={Bell} indicator />
          <span className="hidden sm:inline-flex">
            <IconButton label="설정" icon={Settings} />
          </span>
          <div className="hidden h-11 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1 pr-4 lg:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
              <UserRound className="h-[18px] w-[18px]" />
            </span>
            <span>
              <span className="block text-[14px] leading-none text-[#253B55]" style={{ fontWeight: 760 }}>
                박민정 선생님
              </span>
              <span className="mt-1 block text-[11px] text-[#7A8898]">생활지원팀 관리자</span>
            </span>
          </div>
          <a
            href="/admin/login"
            className="hidden h-11 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white px-5 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247] sm:flex"
            style={{ fontWeight: 700 }}
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </a>
        </div>
      </div>
    </div>
  );
}

function PersistentNavBar() {
  const pathname = window.location.pathname;
  const hash = window.location.hash;

  return (
    <nav className="border-b border-[#D9E0EA] bg-[#FAFBFC]" aria-label="관리자 주요 메뉴">
      <div className="mx-auto grid max-w-[1440px] gap-2 px-5 py-3 sm:grid-cols-2 sm:px-8 lg:grid-cols-5">
        {navItems.map((item) => {
          const active = item.match.includes(pathname) || (item.href.includes("#") && `${pathname}${hash}` === item.href);
          return (
            <a
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex h-12 items-center justify-center gap-2 overflow-hidden border px-4 text-[15px] transition-all duration-300 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                active
                  ? "border-[#263247] bg-[#263247] text-white"
                  : "border-[#D4DCE7] bg-white text-[#4E5866] hover:border-[#AEB8C8] hover:bg-[#F3F6FB] hover:text-[#1C2B46]"
              }`}
              style={{ fontWeight: 760 }}
            >
              <span
                className={`absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#1C2B46] transition-transform duration-300 ${
                  active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
              <item.icon className="relative h-5 w-5" />
              <span className="relative">{item.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}

function AdminMenuPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = window.location.pathname;
  const hash = window.location.hash;

  return (
    <div
      className={`absolute inset-x-0 top-full z-40 border-b border-[#D9E0EA] bg-white/96 shadow-[0_28px_70px_-52px_rgba(20,35,58,0.45)] backdrop-blur transition-all duration-300 ${
        open
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-2 opacity-0"
      }`}
      aria-hidden={!open}
    >
      <nav className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8" aria-label="관리자 주요 메뉴">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {navItems.map((item) => {
            const active = item.match.includes(pathname) || (item.href.includes("#") && `${pathname}${hash}` === item.href);
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`group relative flex h-13 items-center justify-center gap-2 overflow-hidden border px-4 text-[15px] transition-all duration-300 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                  active
                    ? "border-[#263247] bg-[#263247] text-white"
                    : "border-[#D4DCE7] bg-white text-[#4E5866] hover:border-[#AEB8C8] hover:bg-[#F3F6FB] hover:text-[#1C2B46]"
                }`}
                style={{ fontWeight: 760 }}
              >
                <span
                  className={`absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#1C2B46] transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
                <item.icon className="relative h-5 w-5" />
                <span className="relative">{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function DashboardHeader({ variant = "menu" }: { variant?: "menu" | "bar" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const showMenu = variant === "menu";

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_16px_42px_-38px_rgba(28,64,108,0.45)]">
      <PortalMainHeader
        menuOpen={showMenu ? menuOpen : false}
        onMenuToggle={() => setMenuOpen((current) => !current)}
        showMenuToggle={showMenu}
      />
      {showMenu ? <AdminMenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} /> : <PersistentNavBar />}
    </header>
  );
}
