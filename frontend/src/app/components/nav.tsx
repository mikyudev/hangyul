import { type MouseEvent } from "react";
import { LogoText } from "./logo-text";

const links = [
  { label: "서비스", href: "#service" },
  { label: "기능", href: "#features" },
  { label: "이용 흐름", href: "#flow" },
  { label: "FAQ", href: "#faq" },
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
  const headerOffset = href === "#top" ? 0 : 92;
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

export function Nav() {
  return (
    <header data-nav className="fixed inset-x-0 top-3 z-50 flex w-full justify-center px-4 pointer-events-none sm:top-5">
      <div className="inline-flex max-w-full pointer-events-auto">
        <div className="inline-flex min-h-12 max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-[#141A1F]/95 p-1.5 shadow-[0_18px_48px_-26px_rgba(20,26,31,0.72)] backdrop-blur-xl">
          <a
            href="#top"
            aria-label="한결 홈"
            onClick={(event) => scrollToSection(event, "#top")}
            className="group flex shrink-0 items-center rounded-full px-3 py-1 text-white transition-colors hover:bg-white/10"
          >
            <LogoText
              withMark
              tone="light"
              className="text-[20px] leading-none text-white"
              markClassName="h-7 w-7"
              textClassName="tracking-[-0.03em]"
            />
          </a>

          <nav className="no-scrollbar flex max-w-[calc(100vw-112px)] items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.055] p-1 sm:max-w-none">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(event) => scrollToSection(event, link.href)}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] tracking-[-0.01em] text-white/68 transition-all hover:bg-white/10 hover:text-white sm:px-4"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
