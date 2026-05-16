import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type GuardianNotificationButtonProps = {
  dark?: boolean;
};

export function GuardianNotificationButton({ dark = false }: GuardianNotificationButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full transition ${
          dark ? "text-white hover:bg-white/10" : "text-[#0B1D38] hover:bg-[#F2F6FA]"
        }`}
        aria-label="알림 열기"
        aria-expanded={open}
      >
        <Bell className="h-6 w-6" />
      </button>

      {open ? (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[220px] rounded-[10px] border border-[#C7D1DE] bg-white p-2 shadow-[0_20px_44px_-28px_rgba(15,34,62,0.55)]">
          <div className="px-3 py-2">
            <p className="text-[14px] text-[#23734F]" style={{ fontWeight: 900 }}>
              알림
            </p>
            <p className="mt-2 break-keep text-[14px] leading-relaxed text-[#66758A]">
              새 알림이 없습니다.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
