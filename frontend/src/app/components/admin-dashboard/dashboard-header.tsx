import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  Home,
  Menu,
  MessageCircle,
  Search,
  Send,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { LogoText } from "../logo-text";
import { categoryDotColor, initialNotices } from "../../lib/notices";
import { getReadNoticeIds, markAllNoticesRead, markNoticeRead } from "../../lib/notice-state";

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
        className="text-[21px] leading-none text-[#111813] sm:text-[24px]"
        markClassName="h-9 w-9 sm:h-10 sm:w-10"
        textClassName="-ml-1 tracking-[-0.04em]"
      />
    </a>
  );
}

const PREVIEW_LIMIT = 5;

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNoticeIds());
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = initialNotices.filter((notice) => !readIds.has(notice.id)).length;
  const previewNotices = initialNotices.slice(0, PREVIEW_LIMIT);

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

  function handleNoticeClick(id: string) {
    const next = markNoticeRead(id);
    setReadIds(next);
    window.location.assign(`/admin/notices#notice-${id}`);
  }

  function handleMarkAllRead() {
    const next = markAllNoticesRead(initialNotices.map((notice) => notice.id));
    setReadIds(next);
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
        <div className="absolute right-0 top-full z-50 mt-2 w-[380px] overflow-hidden border border-[#D9E0EA] bg-white shadow-[0_28px_70px_-32px_rgba(20,35,58,0.45)]">
          <div className="flex items-center justify-between border-b border-[#E1E6ED] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] text-[#14233A]" style={{ fontWeight: 760 }}>
                공지사항
              </h2>
              {unreadCount > 0 ? (
                <span
                  className="inline-flex h-[18px] min-w-[24px] items-center justify-center bg-[#FFEDED] px-1.5 text-[11px] tabular-nums text-[#C24747]"
                  style={{ fontWeight: 720 }}
                >
                  {unreadCount}
                </span>
              ) : null}
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[12px] text-[#5C7CA0] transition hover:text-[#2F4B6F]"
                style={{ fontWeight: 700 }}
              >
                모두 읽음
              </button>
            ) : null}
          </div>

          <ul>
            {previewNotices.map((notice) => {
              const unread = !readIds.has(notice.id);
              return (
                <li
                  key={notice.id}
                  className={`relative border-b border-[#EEF1F5] ${unread ? "bg-[#FAFCFF]" : "bg-white"}`}
                >
                  {unread ? (
                    <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[#6B8FC1]" />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleNoticeClick(notice.id)}
                    className="block w-full py-3 pl-5 pr-4 text-left transition hover:bg-[#F4F7FB]"
                  >
                    <p
                      className={`line-clamp-1 text-[13.5px] leading-snug ${unread ? "text-[#14233A]" : "text-[#4E5866]"}`}
                      style={{ fontWeight: unread ? 720 : 540 }}
                    >
                      {notice.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#7A8898]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className={`h-1.5 w-1.5 rounded-full ${categoryDotColor[notice.category]}`}
                        />
                        {notice.category}
                      </span>
                      <span aria-hidden className="text-[#C8CFD8]">·</span>
                      <span className="tabular-nums">{notice.date}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <a
            href="/admin/notices"
            className="flex items-center justify-center gap-1.5 border-t border-[#E1E6ED] bg-[#FAFBFD] py-3 text-[12.5px] text-[#3F5878] transition hover:bg-[#F0F4F9] hover:text-[#1F2F46]"
            style={{ fontWeight: 720 }}
          >
            전체 공지 보기
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}
    </div>
  );
}

function MenuTrigger({
  open,
  onHoverOpen,
  onHoverClose,
}: {
  open: boolean;
  onHoverOpen: () => void;
  onHoverClose: () => void;
}) {
  return (
    <button
      type="button"
      onMouseEnter={onHoverOpen}
      onMouseLeave={onHoverClose}
      onFocus={onHoverOpen}
      onBlur={onHoverClose}
      aria-label="관리자 메뉴"
      aria-expanded={open}
      className="flex h-13 w-13 shrink-0 items-center justify-center text-[#111813] transition hover:bg-[#F2F4F7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] sm:h-14 sm:w-14"
    >
      <Menu className="h-9 w-9" strokeWidth={2.8} />
    </button>
  );
}

function PortalMainHeader({
  menuOpen,
  onMenuHoverOpen,
  onMenuHoverClose,
  showMenuToggle = true,
}: {
  menuOpen: boolean;
  onMenuHoverOpen: () => void;
  onMenuHoverClose: () => void;
  showMenuToggle?: boolean;
}) {
  return (
    <div className="border-b border-[#E1E6ED] bg-white">
      <div className="mx-auto flex min-h-[88px] max-w-[1440px] items-center gap-4 px-5 py-3 sm:px-8">
        <div className="flex shrink-0 items-center gap-5">
          <PortalBrand />
          {showMenuToggle ? (
            <MenuTrigger open={menuOpen} onHoverOpen={onMenuHoverOpen} onHoverClose={onMenuHoverClose} />
          ) : null}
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
          <a
            href="/admin/mypage"
            aria-label="시설 관리자 마이페이지로 이동"
            className="hidden h-11 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1 pr-4 transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] lg:flex"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
              <Building2 className="h-[18px] w-[18px]" />
            </span>
            <span>
              <span className="block text-[14px] leading-none text-[#253B55]" style={{ fontWeight: 760 }}>
                한결요양원
              </span>
              <span className="mt-1 block text-[11px] text-[#7A8898]">시설 관리자 계정</span>
            </span>
          </a>
          <NotificationBell />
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
  const closeTimerRef = useRef<number | undefined>(undefined);
  const showMenu = variant === "menu";

  function cancelClose() {
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
  }

  function handleHoverOpen() {
    cancelClose();
    setMenuOpen(true);
  }

  function handleHoverClose() {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      setMenuOpen(false);
      closeTimerRef.current = undefined;
    }, 150);
  }

  useEffect(() => () => cancelClose(), []);

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_16px_42px_-38px_rgba(28,64,108,0.45)]">
      <PortalMainHeader
        menuOpen={showMenu ? menuOpen : false}
        onMenuHoverOpen={handleHoverOpen}
        onMenuHoverClose={handleHoverClose}
        showMenuToggle={showMenu}
      />
      {showMenu ? (
        <div onMouseEnter={handleHoverOpen} onMouseLeave={handleHoverClose}>
          <AdminMenuPanel open={menuOpen} onClose={() => setMenuOpen(false)} />
        </div>
      ) : (
        <PersistentNavBar />
      )}
    </header>
  );
}
