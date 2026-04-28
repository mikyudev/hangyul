import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Building2,
  CalendarDays,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Send,
  Settings,
  X,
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

function IconButton({ label, icon: Icon }: { label: string; icon: LucideIcon }) {
  return (
    <button
      type="button"
      className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247]"
      aria-label={label}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

type NoticeCategory = "공지" | "기능" | "정책" | "팁";

type Notice = {
  id: string;
  title: string;
  body: string;
  date: string;
  category: NoticeCategory;
};

const initialNotices: Notice[] = [
  {
    id: "n-001",
    title: "외래 진료 안내 템플릿(TPL-V) 출시",
    body: "어르신 외래 진료 일정을 보호자에게 알릴 때 사용하는 신규 템플릿이 추가되었습니다. 송신 화면 템플릿 목록에서 바로 사용하실 수 있습니다.",
    date: "2026.04.25",
    category: "기능",
  },
  {
    id: "n-002",
    title: "5월 첫째 주 시스템 점검 안내",
    body: "2026년 5월 4일(월) 02:00~04:00 동안 정기 시스템 점검이 진행됩니다. 해당 시간에는 발송 예약이 일시 중단되니, 5월 3일 발송분까지 미리 검토를 마쳐 주세요.",
    date: "2026.04.22",
    category: "공지",
  },
  {
    id: "n-003",
    title: "카카오 알림톡 양식 변경 안내",
    body: "5월 1일부터 카카오 알림톡 정책이 일부 변경되어, 일일 안부 템플릿(TPL-B)의 머리말이 자동으로 갱신됩니다. 별도 작업은 필요하지 않습니다.",
    date: "2026.04.18",
    category: "정책",
  },
  {
    id: "n-004",
    title: "그룹 필터로 일괄 사진 업로드하기",
    body: "결과 수정 단계에서 같은 프로그램에 참여한 어르신을 필터링한 뒤 한 번에 사진을 첨부하실 수 있습니다. 필터 결과 영역의 \"필터된 N명에게 사진 첨부\" 버튼을 활용해 보세요.",
    date: "2026.04.15",
    category: "팁",
  },
  {
    id: "n-005",
    title: "보호자 OAuth 연결 가이드 업데이트",
    body: "보호자가 카카오 OAuth 인증을 통해 어르신과 연결되는 흐름이 정리된 가이드가 갱신되었습니다. 입소자 관리 페이지에서 보호자 추가 시 참고해 주세요.",
    date: "2026.04.10",
    category: "기능",
  },
];

const categoryStyles: Record<NoticeCategory, string> = {
  공지: "bg-[#F0F3FA] text-[#4E5866]",
  기능: "bg-[#EEF6FF] text-[#256FC1]",
  정책: "bg-[#FFF2DA] text-[#9A661F]",
  팁: "bg-[#ECEBFF] text-[#554CB8]",
};

function CategoryBadge({ category }: { category: NoticeCategory }) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] ${categoryStyles[category]}`}
      style={{ fontWeight: 720 }}
    >
      {category}
    </span>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = initialNotices.filter((notice) => !readIds.has(notice.id)).length;

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleToggleItem(id: string) {
    setExpandedId((current) => (current === id ? null : id));
    setReadIds((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }

  function handleMarkAllRead() {
    setReadIds(new Set(initialNotices.map((notice) => notice.id)));
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="공지사항"
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247]"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#E65A5A] ring-2 ring-white" />
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-[380px] border border-[#D9E0EA] bg-white shadow-[0_28px_70px_-32px_rgba(20,35,58,0.45)]">
          <div className="flex items-center justify-between border-b border-[#E1E6ED] px-4 py-3">
            <div>
              <p className="text-[11px] uppercase text-[#6E7786]">한결 공지사항</p>
              <h2 className="text-[15px] text-[#14233A]" style={{ fontWeight: 760 }}>
                서비스 공지
                {unreadCount > 0 ? (
                  <span className="ml-1 text-[12px] text-[#E65A5A]" style={{ fontWeight: 700 }}>
                    · {unreadCount}건 미열람
                  </span>
                ) : null}
              </h2>
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[12px] text-[#256FC1] hover:underline"
                style={{ fontWeight: 700 }}
              >
                모두 읽음
              </button>
            ) : null}
          </div>

          <ul className="max-h-[420px] overflow-y-auto">
            {initialNotices.map((notice) => {
              const unread = !readIds.has(notice.id);
              const expanded = expandedId === notice.id;

              return (
                <li key={notice.id} className="border-b border-[#E1E6ED] last:border-b-0">
                  <button
                    type="button"
                    onClick={() => handleToggleItem(notice.id)}
                    className="block w-full px-4 py-3 text-left transition hover:bg-[#F8FBFF]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2">
                        <CategoryBadge category={notice.category} />
                        <span
                          className="min-w-0 flex-1 text-[13px] leading-snug text-[#14233A]"
                          style={{ fontWeight: unread ? 760 : 500 }}
                        >
                          {notice.title}
                        </span>
                        {unread ? (
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E65A5A]" />
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-[#7A8898]">
                        {notice.date}
                      </span>
                    </div>
                    {expanded ? (
                      <p className="mt-2 text-[12.5px] leading-relaxed text-[#4E6074]">
                        {notice.body}
                      </p>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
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
          <NotificationBell />
          <span className="hidden sm:inline-flex">
            <IconButton label="설정" icon={Settings} />
          </span>
          <div className="hidden h-11 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1 pr-4 lg:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
              <Building2 className="h-[18px] w-[18px]" />
            </span>
            <span>
              <span className="block text-[14px] leading-none text-[#253B55]" style={{ fontWeight: 760 }}>
                한결요양원
              </span>
              <span className="mt-1 block text-[11px] text-[#7A8898]">시설 관리자 계정</span>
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
