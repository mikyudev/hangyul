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

const navItems: Array<{ label: string; icon: LucideIcon; href: string; match: string[] }> = [
  { label: "업무 홈", icon: Home, href: "/admin/dashboard", match: ["/admin/dashboard"] },
  { label: "입소자 관리", icon: UsersRound, href: "/admin/residents", match: ["/admin/residents"] },
  { label: "문서 업로드", icon: FileUp, href: "/admin/workflow", match: ["/admin/workflow"] },
  { label: "발송 내역", icon: Send, href: "/admin/sends", match: ["/admin/sends"] },
  { label: "일주일 알림", icon: CalendarDays, href: "/admin/weekly", match: ["/admin/weekly"] },
];

function PortalBrand() {
  return (
    <a href="/admin/dashboard" aria-label="한결 관리자 홈" className="flex min-w-[190px] items-center gap-3">
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-[#F7FBF8] ring-1 ring-[#D7E6DC]">
        <span className="absolute h-8 w-8 rounded-full border-[3px] border-[#E0A193]" />
        <span className="absolute bottom-1.5 right-1 h-4 w-7 -rotate-12 rounded-[999px_999px_999px_0] bg-[#A9B78E]" />
        <span className="relative h-3.5 w-3.5 rounded-full bg-[#7E8E6D]" />
      </span>
      <span>
        <span className="block text-[24px] leading-none tracking-[-0.04em] text-[#6F8060]" style={{ fontWeight: 820 }}>
          한결
        </span>
        <span className="mt-1.5 block text-[12px] tracking-[-0.01em] text-[#6B7785]">관리자 포털</span>
      </span>
    </a>
  );
}

function IconButton({ label, icon: Icon, indicator = false }: { label: string; icon: LucideIcon; indicator?: boolean }) {
  return (
    <button
      type="button"
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
      aria-label={label}
    >
      <Icon className="h-5 w-5" />
      {indicator ? <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#E65A5A] ring-2 ring-white" /> : null}
    </button>
  );
}

function PortalMainHeader() {
  return (
    <div className="border-b border-[#E6EEF7] bg-white">
      <div className="mx-auto flex min-h-[78px] max-w-[1320px] items-center gap-4 px-5 py-3 sm:px-8">
        <PortalBrand />

        <label className="hidden h-11 min-w-0 flex-1 max-w-[520px] items-center rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-4 transition focus-within:border-[#2F7FD3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2F7FD3]/10 lg:flex">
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
          <div className="hidden h-10 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1 pr-3 md:flex">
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
            className="hidden h-10 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white px-4 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] sm:flex"
            style={{ fontWeight: 700 }}
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </a>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] lg:hidden"
            aria-label="전체 메뉴"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminNavButtons() {
  const pathname = window.location.pathname;
  const hash = window.location.hash;

  return (
    <nav className="bg-[#F8FBFF]">
      <div className="mx-auto max-w-[1320px] px-5 py-3 sm:px-8">
        <div className="no-scrollbar mx-auto grid max-w-[1180px] grid-flow-col auto-cols-[minmax(164px,1fr)] gap-2 overflow-x-auto lg:grid-cols-5 lg:grid-flow-row">
          {navItems.map((item) => {
            const active = item.match.includes(pathname) || (item.href.includes("#") && `${pathname}${hash}` === item.href);
            return (
              <a
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex h-12 items-center justify-center gap-2 rounded-lg border px-4 text-[16px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3] ${
                  active
                    ? "border-[#256FC1] bg-[#256FC1] text-white shadow-[0_14px_30px_-24px_rgba(37,111,193,0.9)]"
                    : "border-[#CBD8E7] bg-white text-[#4E6074] hover:border-[#9FC4EA] hover:bg-[#EEF6FF] hover:text-[#256FC1]"
                }`}
                style={{ fontWeight: 760 }}
              >
                <item.icon className="h-5 w-5" />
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
    <header className="sticky top-0 z-40 border-b border-[#CFE0F2] bg-white shadow-[0_16px_42px_-36px_rgba(28,64,108,0.55)]">
      <PortalMainHeader />
      <AdminNavButtons />
    </header>
  );
}
