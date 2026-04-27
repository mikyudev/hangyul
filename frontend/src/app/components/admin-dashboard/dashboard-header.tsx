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
  { label: "발송 내역", icon: Send, href: "/admin/workflow#send", match: [] },
  { label: "일주일 알림", icon: CalendarDays, href: "/admin/workflow#weekly", match: [] },
];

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
      <div className="mx-auto flex h-10 max-w-[1320px] items-center justify-between px-5 text-[14px] text-[#5D6B7B] sm:px-8">
        <span>안전한 돌봄 소통을 위한 한결 관리자 포털입니다.</span>
        <div className="hidden items-center gap-5 md:flex">
          <span>한결요양원</span>
          <span>화면크기 100%</span>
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
      <div className="mx-auto flex min-h-[112px] max-w-[1320px] items-center gap-7 px-5 py-6 sm:px-8">
        <div className="shrink-0">
          <PortalBrand />
        </div>

        <label className="hidden min-w-0 flex-1 items-center rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-5 transition focus-within:border-[#2F7FD3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2F7FD3]/10 lg:flex">
          <Search className="h-6 w-6 text-[#7890A8]" />
          <input
            type="search"
            placeholder="입소자, 보호자, 문서명을 검색해 주세요"
            className="h-16 min-w-0 flex-1 bg-transparent px-4 text-[17px] text-[#14233A] outline-none placeholder:text-[#899BAD]"
          />
        </label>

        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] hover:shadow-[0_12px_28px_-24px_rgba(28,64,108,0.55)]"
            aria-label="알림"
          >
            <Bell className="h-6 w-6" />
            <span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-[#E65A5A] ring-2 ring-white" />
          </button>
          <button
            type="button"
            className="hidden h-14 w-14 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] sm:flex"
            aria-label="설정"
          >
            <Settings className="h-6 w-6" />
          </button>
          <div className="hidden h-14 items-center gap-3 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1.5 pr-5 md:flex">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
              <UserRound className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-[16px] leading-none text-[#253B55]" style={{ fontWeight: 720 }}>
                박민정 선생님
              </span>
              <span className="mt-1.5 block text-[12px] text-[#7A8898]">생활지원팀 관리자</span>
            </span>
          </div>
          <a
            href="/admin/login"
            className="hidden h-14 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white px-5 text-[15px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1] sm:flex"
            style={{ fontWeight: 650 }}
          >
            <LogOut className="h-5 w-5" />
            로그아웃
          </a>
          <button
            type="button"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] lg:hidden"
            aria-label="전체 메뉴"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

function PortalNavTabs() {
  const pathname = window.location.pathname;

  return (
    <nav className="border-t border-[#E7EEF6] bg-[linear-gradient(180deg,#FFFFFF_0%,#F8FBFF_100%)]">
      <div className="mx-auto flex min-h-[72px] max-w-[1320px] items-center gap-5 px-5 py-3 sm:px-8">
        <span className="hidden shrink-0 text-[13px] uppercase tracking-[0.18em] text-[#7A9BC1] lg:inline">
          Admin Navigation
        </span>
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = item.match.includes(pathname);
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
