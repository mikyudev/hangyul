import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { logout as requestLogout } from "../lib/auth-api";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";

type GuardianUserMenuProps = {
  name: string;
  className?: string;
};

export function GuardianUserMenu({ name, className = "" }: GuardianUserMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const displayName = name || "보호자";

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

  const handleLogout = async () => {
    try {
      await requestLogout();
    } catch {
      // 로그아웃 요청이 실패해도 보호자 화면에서는 세션 종료 흐름을 계속 진행한다.
    }
    window.location.href = GUARDIAN_ROUTES.signup;
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-10 items-center gap-2 rounded-[8px] px-2 text-[15px] text-[#17233C] transition hover:bg-[#F2F6FA]"
        style={{ fontWeight: 820 }}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {displayName}님
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[172px] overflow-hidden rounded-[10px] border border-[#C7D1DE] bg-white p-1.5 shadow-[0_20px_44px_-28px_rgba(15,34,62,0.55)]"
        >
          <a
            href={GUARDIAN_ROUTES.mypage}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex h-11 items-center gap-2 rounded-[8px] px-3 text-[14px] text-[#13233C] transition hover:bg-[#F3F7FA]"
            style={{ fontWeight: 820 }}
          >
            <UserRound className="h-4 w-4 text-[#23734F]" />
            마이페이지
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              void handleLogout();
            }}
            className="flex h-11 w-full items-center gap-2 rounded-[8px] px-3 text-left text-[14px] text-[#B42318] transition hover:bg-[#FFF4F3]"
            style={{ fontWeight: 820 }}
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </button>
        </div>
      ) : null}
    </div>
  );
}
