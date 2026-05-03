import { type MouseEvent } from "react";
import { CircleHelp, ListChecks, Route, Sparkles } from "lucide-react";
import { EvergreenLogoMark } from "./logo-text";

const links = [
  { label: "서비스", href: "#service", icon: Sparkles },
  { label: "기능", href: "#features", icon: ListChecks },
  { label: "이용 흐름", href: "#flow", icon: Route },
  { label: "FAQ", href: "#faq", icon: CircleHelp },
];

let activeScrollFrame: number | null = null;

function easeOutCubic(progress: number) {
  return 1 - Math.pow(1 - progress, 3);
}

function scrollToSection(event: MouseEvent<HTMLAnchorElement>, href: string) {
  if (!href.startsWith("#")) {
    return;
  }

  const target = document.getElementById(href.slice(1));
  if (!target) {
    return;
  }

  event.preventDefault();

  if (activeScrollFrame) {
    window.cancelAnimationFrame(activeScrollFrame);
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const headerOffset = href === "#top" ? 0 : 24;
  const startY = window.scrollY;
  const targetY = Math.max(0, startY + target.getBoundingClientRect().top - headerOffset);
  const distance = targetY - startY;

  if (prefersReducedMotion || Math.abs(distance) < 2) {
    window.scrollTo({ top: targetY, behavior: "auto" });
    window.history.pushState(null, "", href);
    return;
  }

  const duration = Math.min(760, Math.max(420, Math.abs(distance) * 0.36));
  const startedAt = window.performance.now();

  const tick = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const nextY = startY + distance * easeOutCubic(progress);

    window.scrollTo(0, nextY);

    if (progress < 1) {
      activeScrollFrame = window.requestAnimationFrame(tick);
      return;
    }

    activeScrollFrame = null;
    window.history.pushState(null, "", href);
  };

  activeScrollFrame = window.requestAnimationFrame(tick);
}

function scrollToTopFromLogo() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.history.pushState(null, "", "#top");
}

export function Nav() {
  return (
    <>
      <header data-nav className="pointer-events-none fixed bottom-5 right-5 z-50 sm:bottom-7 sm:right-7">
        <div className="group/nav relative flex items-end justify-end pointer-events-auto">
          <span aria-hidden className="absolute bottom-full right-0 h-3 w-[164px]" />
          <nav
            aria-label="랜딩 페이지 메뉴"
            className="pointer-events-none absolute bottom-[calc(100%+12px)] right-0 w-[164px] translate-y-2 rounded-[20px] border border-black/5 bg-white/95 p-2 opacity-0 shadow-[0_24px_56px_-30px_rgba(31,42,33,0.52)] backdrop-blur-xl transition-all duration-200 ease-out group-hover/nav:pointer-events-auto group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:pointer-events-auto group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100"
          >
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(event) => scrollToSection(event, link.href)}
                  className="flex h-10 items-center gap-2.5 rounded-[14px] px-3 text-[14px] text-[#1F2A21] transition-colors hover:bg-[#EEF4EF] focus-visible:bg-[#EEF4EF] focus-visible:outline-none"
                  style={{ fontWeight: 700 }}
                >
                  <Icon className="h-4 w-4 text-[#4F7A6A]" />
                  {link.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={scrollToTopFromLogo}
            aria-label="랜딩 페이지 메뉴 열기"
            className="flex h-[62px] w-[62px] items-center justify-center rounded-full border border-white/12 bg-[#1F2A21] text-white shadow-[0_22px_52px_-26px_rgba(31,42,33,0.72)] outline-none transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#141A15] focus-visible:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-[#BFD8C8]/55 active:translate-y-0"
          >
            <EvergreenLogoMark className="h-9 w-7" tone="light" title="한결 메뉴" />
          </button>
        </div>
      </header>
    </>
  );
}
