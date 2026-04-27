import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  FileUp,
  Home,
  LogOut,
  Menu,
  Search,
  Send,
  Settings,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  pathname: string;
  hash?: string;
};

const navItems: NavItem[] = [
  { label: "업무 홈", icon: Home, href: "/admin/dashboard", pathname: "/admin/dashboard" },
  { label: "입소자 관리", icon: UsersRound, href: "/admin/residents", pathname: "/admin/residents" },
  { label: "문서 업로드", icon: FileUp, href: "/admin/workflow", pathname: "/admin/workflow" },
  { label: "발송 내역", icon: Send, href: "/admin/workflow#send", pathname: "/admin/workflow", hash: "#send" },
  { label: "일주일 알림", icon: CalendarDays, href: "/admin/workflow#weekly", pathname: "/admin/workflow", hash: "#weekly" },
];

function useCurrentLocation() {
  const [loc, setLoc] = useState(() => ({
    pathname: window.location.pathname,
    hash: window.location.hash,
  }));

  useEffect(() => {
    const update = () =>
      setLoc({ pathname: window.location.pathname, hash: window.location.hash });
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, []);

  return loc;
}

function isItemActive(item: NavItem, loc: { pathname: string; hash: string }) {
  if (item.pathname !== loc.pathname) return false;
  if (item.hash) return loc.hash === item.hash;
  return !loc.hash;
}

function PortalBrand() {
  return (
    <a href="/admin/dashboard" aria-label="한결 관리자 홈" className="flex items-center gap-4">
      <span className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-[24px] bg-[#F7FBF8] ring-1 ring-[#D7E6DC]">
        <span className="absolute h-10 w-10 rounded-full border-[4px] border-[#E0A193]" />
        <span className="absolute bottom-2 right-1.5 h-5 w-9 -rotate-12 rounded-[999px_999px_999px_0] bg-[#A9B78E]" />
        <span className="relative h-[18px] w-[18px] rounded-full bg-[#7E8E6D]" />
      </span>
      <span>
        <span className="block text-[28px] leading-none tracking-[-0.05em] text-[#6F8060]" style={{ fontWeight: 800 }}>
          한결
        </span>
        <span className="mt-2 block text-[15px] tracking-[-0.01em] text-[#6B7785]">
          관리자 포털 · care communication
        </span>
      </span>
    </a>
  );
}

function PortalTopBar() {
  return (
    <div className="border-b border-[#E5EDF5] bg-[#F6FAFE]">
      <div className="mx-auto flex h-9 max-w-[1320px] items-center justify-between px-5 text-[13px] text-[#5D6B7B] sm:px-8">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-5 items-center rounded-full bg-white px-2 text-[12px] text-[#256FC1] ring-1 ring-[#CFE0F2]" style={{ fontWeight: 650 }}>
            한결요양원
          </span>
          <span className="hidden truncate text-[#6B7785] sm:inline">안전한 돌봄 소통을 위한 한결 관리자 포털입니다.</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="hidden items-center gap-1.5 text-[#5D6B7B] hover:text-[#256FC1] sm:flex"
            aria-label="설정"
          >
            <Settings className="h-4 w-4" />
            설정
          </button>
          <a href="/" className="text-[#256FC1] hover:underline">
            서비스 소개
          </a>
        </div>
      </div>
    </div>
  );
}

function PortalMainHeader() {
  return (
    <div className="bg-white">
      <div className="mx-auto flex min-h-[100px] max-w-[1320px] items-center gap-7 px-5 py-5 sm:px-8">
        <div className="shrink-0">
          <PortalBrand />
        </div>

        <label className="hidden min-w-0 flex-1 items-center rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-5 transition focus-within:border-[#2F7FD3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2F7FD3]/10 lg:flex">
          <Search className="h-5 w-5 text-[#7890A8]" />
          <input
            type="search"
            placeholder="입소자, 보호자, 문서명을 검색해 주세요"
            className="h-14 min-w-0 flex-1 bg-transparent px-4 text-[16px] text-[#14233A] outline-none placeholder:text-[#899BAD]"
          />
          <kbd className="ml-2 hidden items-center gap-1 rounded-md border border-[#D5E2EF] bg-white px-2 py-1 text-[11px] text-[#7A8898] xl:inline-flex" style={{ fontWeight: 650 }}>
            <span>Ctrl</span>
            <span>K</span>
          </kbd>
        </label>

        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] hover:shadow-[0_12px_28px_-24px_rgba(28,64,108,0.55)]"
            aria-label="알림"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-[#E65A5A] ring-2 ring-white" />
          </button>
          <div className="hidden h-12 items-center gap-3 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1.5 pr-5 md:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
              <UserRound className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[15px] leading-none text-[#253B55]" style={{ fontWeight: 720 }}>
                박민정 선생님
              </span>
              <span className="mt-1 block text-[12px] text-[#7A8898]">생활지원팀 관리자</span>
            </span>
          </div>
          <a
            href="/admin/login"
            className="hidden h-12 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white px-5 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] sm:flex"
            style={{ fontWeight: 650 }}
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </a>
          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] lg:hidden"
            aria-label="전체 메뉴"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function PortalNavTabs() {
  const loc = useCurrentLocation();

  return (
    <nav className="border-t border-[#E7EEF6] bg-[linear-gradient(180deg,#FFFFFF_0%,#F8FBFF_100%)]">
      <div className="mx-auto flex min-h-[64px] max-w-[1320px] items-center px-5 py-3 sm:px-8">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = isItemActive(item, loc);
            return (
              <a
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3] ${
                  active
                    ? "bg-[#256FC1] text-white shadow-[0_14px_30px_-24px_rgba(37,111,193,0.9)]"
                    : "border border-[#DCE6F2] bg-white/85 text-[#4E6074] hover:border-[#BBD2EA] hover:bg-[#EEF6FF] hover:text-[#256FC1]"
                }`}
                style={{ fontWeight: 720 }}
              >
                <item.icon className="h-[18px] w-[18px]" />
                {item.label}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#CFE0F2] bg-white shadow-[0_20px_55px_-42px_rgba(28,64,108,0.5)]">
      <PortalTopBar />
      <PortalMainHeader />
      <PortalNavTabs />
    </header>
  );
}
