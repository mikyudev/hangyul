import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Home,
  LogOut,
  MessageCircle,
  Search,
  Send,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { EvergreenLogoMark, LogoText } from "../logo-text";
import { categoryDotColor, initialNotices } from "../../lib/notices";
import {
  getReadNoticeIds,
  markAllNoticesRead,
  markNoticeRead,
} from "../../lib/notice-state";
import { logout as requestLogout } from "../../lib/auth-api";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  match: string[];
};

type NavGroup = {
  label: string;
  shortLabel: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    label: "운영",
    shortLabel: "운",
    items: [
      { label: "업무 홈", icon: Home, href: "/admin/dashboard", match: ["/admin/dashboard"] },
      { label: "입소자 관리", icon: UsersRound, href: "/admin/residents", match: ["/admin/residents", "/admin/guardians"] },
    ],
  },
  {
    label: "발송",
    shortLabel: "발",
    items: [
      { label: "알림톡 발송", icon: MessageCircle, href: "/admin/workflow", match: ["/admin/workflow"] },
      { label: "발송 내역", icon: Send, href: "/admin/sends", match: ["/admin/sends"] },

      { label: "상세 보기", icon: ClipboardList, href: "/admin/care-details", match: ["/admin/care-details"] },
    ],
  },
  {
    label: "지원",
    shortLabel: "지",
    items: [
      { label: "공지사항", icon: Bell, href: "/admin/notices", match: ["/admin/notices"] },
      { label: "1:1 문의", icon: CircleHelp, href: "/admin/inquiry", match: ["/admin/inquiry"] },
    ],
  },
  {
    label: "설정",
    shortLabel: "설",
    items: [
      { label: "마이페이지", icon: Settings, href: "/admin/mypage", match: ["/admin/mypage"] },
    ],
  },
];

const PREVIEW_LIMIT = 3;
const SIDEBAR_COLLAPSED_KEY = "hangyeol-admin-sidebar-collapsed";
const SIDEBAR_SCROLL_KEY = "hangyeol-admin-sidebar-scroll";
const SIDEBAR_FORCE_COLLAPSED_QUERY = "(max-width: 1023px)";

function shouldForceCollapsedSidebar() {
  return window.matchMedia(SIDEBAR_FORCE_COLLAPSED_QUERY).matches;
}
const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";

function navigateAdmin(href: string) {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== href) {
    window.history.pushState(null, "", href);
  }

  window.dispatchEvent(new Event(ADMIN_NAVIGATION_EVENT));

  window.setTimeout(() => {
    const hash = href.includes("#") ? href.split("#")[1] : "";
    const target = hash ? document.getElementById(hash) : null;

    if (target) {
      target.scrollIntoView({ block: "start" });
      return;
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }, 40);
}

function NotificationBell({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNoticeIds());
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = initialNotices.filter((notice) => !readIds.has(notice.id)).length;
  const previewNotices = initialNotices.slice(0, PREVIEW_LIMIT);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleNoticeClick(id: string) {
    const next = markNoticeRead(id);
    setReadIds(next);
    setOpen(false);
    navigateAdmin(`/admin/notices#notice-${id}`);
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
        title="공지사항"
        className={`relative flex items-center justify-center text-[#5D6D7D] transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-[#F4F8F4] hover:text-[#2F6B48] ${
          compact ? "h-11 w-11" : "h-10 w-10"
        }`}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E65A5A] ring-2 ring-white" />
        ) : null}
      </button>

      {open ? (
        <div
          className="absolute bottom-0 left-full z-[120] ml-3 max-h-[360px] w-72 overflow-hidden border border-[#D9E0EA] bg-white shadow-[0_18px_44px_-28px_rgba(20,35,58,0.42)]"
        >
          <div className="flex items-center justify-between border-b border-[#E1E6ED] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] text-[#14233A]" style={{ fontWeight: 760 }}>
                공지사항
              </h2>
              {unreadCount > 0 ? (
                <span
                  className="inline-flex h-[17px] min-w-[22px] items-center justify-center bg-[#FFEDED] px-1.5 text-[10.5px] tabular-nums text-[#C24747]"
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
                className="text-[11px] text-[#5C7CA0] transition hover:text-[#2F4B6F]"
                style={{ fontWeight: 700 }}
              >
                모두 읽음
              </button>
            ) : null}
          </div>

          {previewNotices.length === 0 ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-[#8A97A7]">
              등록된 공지사항이 없습니다.
            </div>
          ) : (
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
                      className="block w-full py-2.5 pl-4 pr-3 text-left transition hover:bg-[#F4F7FB]"
                    >
                      <p
                        className={`line-clamp-2 text-[12.5px] leading-snug ${unread ? "text-[#14233A]" : "text-[#4E5866]"}`}
                        style={{ fontWeight: unread ? 720 : 540 }}
                      >
                        {notice.title}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[#7A8898]">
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
          )}

          <a
            href="/admin/notices"
            onClick={(event) => {
              event.preventDefault();
              setOpen(false);
              navigateAdmin("/admin/notices");
            }}
            className="flex items-center justify-center gap-1.5 border-t border-[#E1E6ED] bg-[#FAFBFD] py-2.5 text-[12px] text-[#3F5878] transition hover:bg-[#F0F4F9] hover:text-[#1F2F46]"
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

function AdminProfile({
  compact = false,
  trailing,
  onNavigate,
}: {
  compact?: boolean;
  trailing?: ReactNode;
  onNavigate?: (event: ReactMouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  if (compact) {
    return (
      <a
        href="/admin/mypage"
        onClick={(event) => onNavigate?.(event, "/admin/mypage")}
        aria-label="시설 관리자 마이페이지로 이동"
        title="한결요양원"
        className="flex h-11 w-11 items-center justify-center text-[#2F6B48] transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-[#F4F8F4]"
      >
        <EvergreenLogoMark className="h-7 w-7" title="한결요양원" />
      </a>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3 border border-[#D8E7DB] bg-white p-2">
      <a
        href="/admin/mypage"
        onClick={(event) => onNavigate?.(event, "/admin/mypage")}
        aria-label="시설 관리자 마이페이지로 이동"
        className="flex min-w-0 flex-1 items-center gap-3 transition hover:text-[#2F6B48]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D8E7DB] bg-[#F4FAF5] text-[#2F6B48]">
          <EvergreenLogoMark className="h-7 w-7" title="한결요양원" />
        </span>
        <span className="min-w-0">
          <span
            className="block truncate text-[13.5px] leading-tight text-[#1F2B24]"
            style={{ fontWeight: 780 }}
          >
            한결요양원
          </span>
          <span className="mt-0.5 block truncate text-[11.5px] text-[#7A8898]">
            시설 관리자 계정
          </span>
        </span>
      </a>
      {trailing ? (
        <div
          className="shrink-0"
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {trailing}
        </div>
      ) : null}
    </div>
  );
}

function LogoutLink({ compact = false }: { compact?: boolean }) {
  async function handleLogout(event: ReactMouseEvent<HTMLAnchorElement>) {
    event.preventDefault();

    try {
      await requestLogout();
    } finally {
      window.location.href = "/admin/login";
    }
  }

  return (
    <a
      href="/admin/login"
      onClick={handleLogout}
      aria-label="로그아웃"
      title={compact ? "로그아웃" : undefined}
      className={`flex items-center justify-center border border-transparent text-[#6F7C8D] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:bg-white hover:text-[#B23A3A] ${
        compact ? "h-11 w-11" : "h-10 gap-2 px-3 text-[13px]"
      }`}
      style={{ fontWeight: 700 }}
    >
      <LogOut className="h-[18px] w-[18px]" />
      {compact ? null : <span>로그아웃</span>}
    </a>
  );
}

export function AdminSidebar() {
  const pathname = window.location.pathname;
  const navRef = useRef<HTMLElement>(null);
  const [isNarrowSidebar, setIsNarrowSidebar] = useState(shouldForceCollapsedSidebar);
  const [collapsed, setCollapsed] = useState(() => {
    if (window.location.pathname === "/admin/workflow") return true;
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const isCollapsed = collapsed || isNarrowSidebar;

  useEffect(() => {
    const query = window.matchMedia(SIDEBAR_FORCE_COLLAPSED_QUERY);
    const handleChange = () => setIsNarrowSidebar(query.matches);

    handleChange();
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      // localStorage can be unavailable in restricted browser modes.
    }
  }, [collapsed]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    try {
      const savedScroll = window.localStorage.getItem(SIDEBAR_SCROLL_KEY);
      if (savedScroll) {
        nav.scrollTop = Number(savedScroll);
      }
    } catch {
      // localStorage can be unavailable in restricted browser modes.
    }
  }, []);

  function rememberNavScroll() {
    const nav = navRef.current;
    if (!nav) return;

    try {
      window.localStorage.setItem(SIDEBAR_SCROLL_KEY, String(nav.scrollTop));
    } catch {
      // localStorage can be unavailable in restricted browser modes.
    }
  }

  function handleInternalNavigation(
    event: ReactMouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();
    rememberNavScroll();
    if (href === "/admin/workflow") {
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, "true");
      } catch {
        // localStorage can be unavailable in restricted browser modes.
      }
      setCollapsed(true);
    }
    navigateAdmin(href);
  }

  return (
    <aside
      aria-label="관리자 주요 메뉴"
      data-collapsed={isCollapsed}
      className={`sticky top-0 z-30 block h-[var(--app-vh)] shrink-0 self-start border-r border-[#D9E0EA] bg-[#FBFCFE] transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
        isCollapsed ? "w-[84px]" : "w-[248px]"
      }`}
    >
      <div className="relative flex h-full min-h-0 flex-col">
        <div
          className={`relative transition-[padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
            isCollapsed ? "px-3 pb-2 pt-3" : "px-5 py-5"
          }`}
        >
          <div className={isCollapsed ? "flex justify-center" : "flex items-center justify-between gap-3"}>
            <a
              href="/admin/dashboard"
              onClick={(event) => handleInternalNavigation(event, "/admin/dashboard")}
              aria-label="한결 관리자 홈"
              title="관리자 홈"
              className={`evergreen-logo-hover inline-flex w-fit max-w-full shrink-0 items-center transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                isCollapsed ? "justify-center" : "justify-start"
              }`}
            >
              {isCollapsed ? (
                <EvergreenLogoMark className="h-9 w-9" title="한결 관리자" />
              ) : (
                <LogoText
                  withMark
                  className="text-[20px] leading-none text-[#111813]"
                  markClassName="h-8 w-8"
                  textClassName="-ml-1"
                />
              )}
            </a>
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="사이드바 접기"
                aria-expanded
                title="접기"
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#E1E6ED] bg-white text-[#4E6074] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:border-[#C7DBCC] hover:bg-[#F7FBF8] hover:text-[#2F6B48] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        {isCollapsed && !isNarrowSidebar ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="사이드바 펼치기"
            aria-expanded={false}
            title="펼치기"
            className="absolute -right-3 top-4 z-40 flex h-7 w-7 items-center justify-center border border-[#D9E0EA] bg-white text-[#4E6074] shadow-[0_4px_10px_-4px_rgba(20,35,58,0.32)] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:border-[#C7DBCC] hover:bg-[#F7FBF8] hover:text-[#2F6B48] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <div className={`px-3 ${isCollapsed ? "pb-3" : "pb-4 pt-1"}`}>
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => {
                rememberNavScroll();
                navigateAdmin("/admin/search");
              }}
              aria-label="검색"
              title="검색"
              className={`mx-auto flex h-10 w-10 items-center justify-center border transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#C7DBCC] hover:bg-[#F7FBF8] hover:text-[#2F6B48] ${
                pathname === "/admin/search"
                  ? "border-[#D6E8DC] bg-[#EAF4EE] text-[#2F6B48]"
                  : "border-[#D7E2EC] bg-white text-[#7890A8]"
              }`}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                rememberNavScroll();
                navigateAdmin("/admin/search");
              }}
              className={`flex h-10 w-full items-center border px-3 text-left transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#C7DBCC] hover:bg-[#F7FBF8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                pathname === "/admin/search"
                  ? "border-[#D6E8DC] bg-[#EAF4EE]"
                  : "border-[#D7E2EC] bg-white"
              }`}
            >
              <Search className="h-4 w-4 text-[#7890A8]" />
              <span className="min-w-0 flex-1 px-2 text-[13px] text-[#899BAD]">
                입소자, 보호자, 문서명
              </span>
            </button>
          )}
        </div>

        <nav
          ref={navRef}
          onScroll={rememberNavScroll}
          className={`no-scrollbar flex flex-1 flex-col overflow-y-auto pb-4 transition-[padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
            isCollapsed ? "gap-2 px-3" : "gap-4 px-4"
          }`}
        >
          {navGroups.map((group, groupIndex) => (
            <div
              key={group.label}
              className={`flex flex-col gap-1.5 ${
                groupIndex === 0 ? "" : isCollapsed ? "border-t border-[#E7ECF2] pt-2" : "border-t border-[#E7ECF2] pt-4"
              }`}
            >
              <div
                aria-hidden={isCollapsed}
                className={`text-[10.5px] uppercase tracking-[0.16em] text-[#A0A8B4] ${
                  isCollapsed ? "h-2 overflow-hidden text-transparent" : "px-2"
                }`}
                style={{ fontWeight: 760 }}
              >
                {isCollapsed ? null : group.label}
              </div>

              <div className={`flex flex-col gap-1 ${isCollapsed ? "items-center" : ""}`}>
                {group.items.map((item) => {
                  const active = item.match.some(
                    (route) => pathname === route || pathname.startsWith(`${route}/`),
                  );
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      onClick={(event) => handleInternalNavigation(event, item.href)}
                      aria-current={active ? "page" : undefined}
                      title={isCollapsed ? item.label : undefined}
                      className={`group/sidebar-item relative flex h-10 items-center overflow-hidden border text-[14px] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                        isCollapsed ? "w-11 justify-center px-0" : "w-full gap-3 px-3"
                      } ${
                        active
                          ? "border-[#D6E8DC] bg-[#EAF4EE] text-[#2F6B48] shadow-[0_12px_24px_-22px_rgba(63,114,81,0.65)]"
                          : "border-transparent text-[#687383] hover:-translate-y-0.5 hover:bg-white hover:text-[#203025]"
                      }`}
                      style={{ fontWeight: active ? 780 : 620 }}
                    >
                      <item.icon className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-hover/sidebar-item:scale-[1.04]" />
                      <span
                        className={`min-w-0 whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${
                          isCollapsed ? "max-w-0 translate-x-1 opacity-0" : "max-w-[150px] translate-x-0 opacity-100"
                        }`}
                      >
                        {item.label}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`border-t border-[#E1E6ED] ${isCollapsed ? "px-3 py-2" : "p-3"}`}>
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <AdminProfile compact onNavigate={handleInternalNavigation} />
              <NotificationBell compact />
              <LogoutLink compact />
            </div>
          ) : (
            <div className="space-y-2">
              <AdminProfile trailing={<NotificationBell />} onNavigate={handleInternalNavigation} />
              <LogoutLink />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
