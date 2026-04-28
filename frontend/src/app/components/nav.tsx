import { LogoText } from "./logo-text";

const links = [
  { label: "서비스", href: "#service" },
  { label: "기능", href: "#features" },
  { label: "이용 흐름", href: "#flow" },
  { label: "FAQ", href: "#faq" },
];

export function Nav() {
  return (
    <header data-nav className="fixed inset-x-0 top-3 z-50 flex w-full justify-center px-4 pointer-events-none sm:top-5">
      <div className="inline-flex max-w-full pointer-events-auto">
        <div className="inline-flex min-h-12 max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-[#141A1F]/95 p-1.5 shadow-[0_18px_48px_-26px_rgba(20,26,31,0.72)] backdrop-blur-xl">
          <a
            href="#top"
            aria-label="한결 홈"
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
