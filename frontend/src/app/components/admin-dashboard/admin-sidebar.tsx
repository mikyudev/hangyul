import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Home,
  MessageCircle,
  Search,
  Send,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { LogoText } from "../logo-text";
import { categoryDotColor, initialNotices } from "../../lib/notices";
import {
  getReadNoticeIds,
  markAllNoticesRead,
  markNoticeRead,
} from "../../lib/notice-state";

const navItems: Array<{
  label: string;
  icon: LucideIcon;
  href: string;
  match: string[];
}> = [
  { label: "업무 홈", icon: Home, href: "/admin/dashboard", match: ["/admin/dashboard"] },
  { label: "입소자 관리", icon: UsersRound, href: "/admin/residents", match: ["/admin/residents"] },
  { label: "알림톡 발송", icon: MessageCircle, href: "/admin/workflow", match: ["/admin/workflow"] },
  { label: "발송 내역", icon: Send, href: "/admin/sends", match: ["/admin/sends"] },
  { label: "일주일 알림", icon: CalendarDays, href: "/admin/weekly", match: ["/admin/weekly"] },
];

const PREVIEW_LIMIT = 5;
const COLLAPSED_STORAGE_KEY = "admin-sidebar-collapsed";

function readCollapsedFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function NotificationBell() {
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
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247]"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E65A5A] ring-2 ring-white" />
        ) : null}
      </button>

      {open ? (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-[380px] overflow-hidden border border-[#D9E0EA] bg-white shadow-[0_-28px_70px_-32px_rgba(20,35,58,0.45)]">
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

function FacilityChip({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <a
        href="/admin/mypage"
        aria-label="시설 관리자 마이페이지로 이동"
        title="한결요양원"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E2EF] bg-white text-[#256FC1] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF]"
      >
        <Building2 className="h-[18px] w-[18px]" />
      </a>
    );
  }
  return (
    <a
      href="/admin/mypage"
      aria-label="시설 관리자 마이페이지로 이동"
      className="flex flex-1 min-w-0 items-center gap-2 rounded-full border border-[#D5E2EF] bg-white py-1 pl-1 pr-3 transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF6FF] text-[#256FC1]">
        <Building2 className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0">
        <span
          className="block truncate text-[13px] leading-none text-[#253B55]"
          style={{ fontWeight: 760 }}
        >
          한결요양원
        </span>
        <span className="mt-1 block truncate text-[10.5px] text-[#7A8898]">
          시설 관리자 계정
        </span>
      </span>
    </a>
  );
}

export function AdminSidebar() {
  const pathname = window.location.pathname;
  const [collapsed, setCollapsed] = useState<boolean>(() => readCollapsedFromStorage());

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage failures (private mode etc.)
    }
  }, [collapsed]);

  return (
    <aside
      aria-label="관리자 주요 메뉴"
      className={`sticky top-0 hidden h-screen shrink-0 border-r border-[#D9E0EA] bg-white transition-[width] duration-200 lg:block ${
        collapsed ? "w-[68px]" : "w-[260px]"
      }`}
    >
      <div className="flex h-full flex-col">
        <div className={`flex items-center justify-between gap-2 border-b border-[#E1E6ED] py-4 ${collapsed ? "px-2" : "px-4"}`}>
          {collapsed ? null : (
            <a
              href="/admin/dashboard"
              aria-label="한결 관리자 홈"
              className="evergreen-logo-hover flex min-w-0 items-center"
            >
              <LogoText
                withMark
                className="text-[20px] leading-none text-[#111813]"
                markClassName="h-8 w-8"
                textClassName="-ml-1 tracking-[-0.04em]"
              />
            </a>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
            aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
            aria-pressed={collapsed}
            title={collapsed ? "펼치기" : "접기"}
            className={`flex h-8 w-8 items-center justify-center border border-[#D5E2EF] bg-white text-[#4E6074] transition hover:border-[#BBD2EA] hover:bg-[#F8FBFF] hover:text-[#263247] ${
              collapsed ? "mx-auto" : ""
            }`}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {collapsed ? null : (
          <div className="border-b border-[#E1E6ED] px-3 py-3">
            <label className="flex h-10 items-center rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-3 transition focus-within:border-[#263247] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#263247]/15">
              <Search className="h-4 w-4 text-[#7890A8]" />
              <input
                type="search"
                placeholder="입소자, 보호자, 문서명"
                className="h-full min-w-0 flex-1 bg-transparent px-2 text-[13px] text-[#14233A] outline-none placeholder:text-[#899BAD]"
              />
            </label>
          </div>
        )}

        <nav className={`flex flex-1 flex-col gap-1 overflow-y-auto ${collapsed ? "p-2" : "p-3"}`}>
          {navItems.map((item) => {
            const active = item.match.includes(pathname);
            if (collapsed) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  title={item.label}
                  className={`relative flex h-10 w-full items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                    active
                      ? "bg-[#F0F4F9] text-[#1C2B46]"
                      : "text-[#4E5866] hover:bg-[#F4F6F8] hover:text-[#1C2B46]"
                  }`}
                >
                  {active ? (
                    <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[#263247]" />
                  ) : null}
                  <item.icon className="h-5 w-5" />
                </a>
              );
            }
            return (
              <a
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 border-l-[3px] px-3 py-2.5 text-[14px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] ${
                  active
                    ? "border-[#263247] bg-[#F0F4F9] text-[#1C2B46]"
                    : "border-transparent text-[#4E5866] hover:bg-[#F4F6F8] hover:text-[#1C2B46]"
                }`}
                style={{ fontWeight: active ? 760 : 540 }}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className={`border-t border-[#E1E6ED] ${collapsed ? "p-2" : "p-3"}`}>
          <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}>
            <FacilityChip collapsed={collapsed} />
            <NotificationBell />
          </div>
        </div>
      </div>
    </aside>
  );
}
