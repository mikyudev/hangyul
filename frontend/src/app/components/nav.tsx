const links = [
  { label: "서비스", href: "#service" },
  { label: "기능", href: "#features" },
  { label: "이용 흐름", href: "#flow" },
  { label: "FAQ", href: "#faq" },
];

export function Nav() {
  return (
    <header data-nav className="sticky top-3 z-50 flex w-full justify-center px-4 sm:top-5">
      <div className="inline-flex max-w-full">
        <div className="inline-flex min-h-12 max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-[#141A1F]/95 p-1.5 shadow-[0_18px_48px_-26px_rgba(20,26,31,0.72)] backdrop-blur-xl">
          <a
            href="#top"
            aria-label="한결 홈"
            className="group flex shrink-0 items-center gap-2 rounded-full px-2 py-1 text-white transition-colors hover:bg-white/10 sm:pr-3"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.92] shadow-inner shadow-white/40">
              <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#8BA895] to-[#526E63]" />
            </span>
            <span className="hidden text-[15px] tracking-tight sm:inline" style={{ fontWeight: 680 }}>
              한결
            </span>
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
