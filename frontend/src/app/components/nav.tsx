import { useEffect, useState, type MouseEvent } from "react";
import { CircleHelp, ListChecks, Route, Sparkles } from "lucide-react";
import { EvergreenLogoMark } from "./logo-text";

const links = [
  { label: "서비스", href: "#service", icon: Sparkles },
  { label: "기능", href: "#features", icon: ListChecks },
  { label: "이용 흐름", href: "#flow", icon: Route },
  { label: "FAQ", href: "#faq", icon: CircleHelp },
];

const scrollMarks = [
  { label: "처음", href: "#top", progress: 0, offset: 10, size: 13 },
  { label: "서비스", href: "#service", progress: 0.24, offset: -8, size: 13 },
  { label: "이용 흐름", href: "#flow", progress: 0.52, offset: -18, size: 13 },
  { label: "기능", href: "#features", progress: 0.74, offset: -6, size: 13 },
  { label: "FAQ", href: "#faq", progress: 1, offset: 8, size: 13 },
];

const trailDots = [
  { progress: 0.09, offset: 2, size: 5 },
  { progress: 0.17, offset: -13, size: 7 },
  { progress: 0.36, offset: -22, size: 5 },
  { progress: 0.43, offset: -7, size: 6 },
  { progress: 0.63, offset: -24, size: 6 },
  { progress: 0.84, offset: 0, size: 5 },
  { progress: 0.92, offset: -15, size: 7 },
];

const pathDots = [...scrollMarks, ...trailDots].sort((a, b) => a.progress - b.progress);

let activeScrollFrame: number | null = null;

function easeOutCubic(progress: number) {
  return 1 - Math.pow(1 - progress, 3);
}

function easeInOut(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

function getPathOffset(progress: number) {
  const nextIndex = pathDots.findIndex((dot) => dot.progress >= progress);

  if (nextIndex <= 0) {
    return pathDots[0].offset;
  }

  const next = pathDots[nextIndex];
  const previous = pathDots[nextIndex - 1];
  const span = Math.max(0.01, next.progress - previous.progress);
  const localProgress = easeInOut((progress - previous.progress) / span);

  return previous.offset + (next.offset - previous.offset) * localProgress;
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

export function Nav() {
  const [activeHref, setActiveHref] = useState("#top");
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let frame: number | null = null;

    const updateActiveMark = () => {
      frame = null;
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / scrollable));
      const probeY = window.scrollY + window.innerHeight * 0.42;
      let nextHref = scrollMarks[0].href;

      for (const mark of scrollMarks) {
        const target = document.getElementById(mark.href.slice(1));
        if (target && target.offsetTop - 80 <= probeY) {
          nextHref = mark.href;
        }
      }

      setActiveHref(nextHref);
      setScrollProgress(progress);
    };

    const requestUpdate = () => {
      if (frame !== null) {
        return;
      }

      frame = window.requestAnimationFrame(updateActiveMark);
    };

    updateActiveMark();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  const activeOffset = getPathOffset(scrollProgress);

  return (
    <>
      <nav
        className="pointer-events-auto"
        style={{
          position: "fixed",
          top: "50%",
          right: "28px",
          zIndex: 90,
          width: "84px",
          height: "46vh",
          minHeight: "320px",
          transform: "translateY(-50%)",
        }}
        aria-label="랜딩 페이지 위치"
      >
        {pathDots.map((dot) => {
          const passed = scrollProgress >= dot.progress;
          const isSectionDot = "href" in dot;

          return (
            <span
              key={`${dot.progress}-${dot.offset}`}
              aria-hidden
              className="absolute left-1/2 rounded-full transition-all duration-300 ease-out"
              style={{
                top: `${dot.progress * 100}%`,
                width: passed ? `${Math.max(dot.size + 4, 12)}px` : `${dot.size}px`,
                height: passed ? `${Math.max(dot.size + 4, 12)}px` : `${dot.size}px`,
                backgroundColor: passed ? "#111812" : "#1F2A21",
                opacity: passed ? 0.48 : isSectionDot ? 0.22 : 0.16,
                transform: `translate(${dot.offset}px, -50%)`,
                boxShadow: passed ? "0 14px 30px -20px rgba(17, 24, 18, 0.7)" : "none",
              }}
            />
          );
        })}

        {scrollMarks.map((mark) => (
          <a
            key={mark.href}
            href={mark.href}
            onClick={(event) => scrollToSection(event, mark.href)}
            className="absolute left-1/2 rounded-full"
            style={{
              top: `${mark.progress * 100}%`,
              width: "28px",
              height: "28px",
              transform: `translate(${mark.offset - 7}px, -50%)`,
            }}
            aria-label={`${mark.label} 섹션으로 이동`}
            title={mark.label}
          />
        ))}

        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 h-[20px] w-[20px] rounded-full bg-[#0B100C] shadow-[0_18px_36px_-13px_rgba(11,16,12,0.78)] transition-all duration-300 ease-out"
          style={{
            top: `${scrollProgress * 100}%`,
            transform: `translate(${activeOffset}px, -50%)`,
          }}
        />
      </nav>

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
