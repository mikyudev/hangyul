const links = [
  { label: "서비스", href: "#service" },
  { label: "기능", href: "#features" },
  { label: "이용 흐름", href: "#flow" },
  { label: "FAQ", href: "#faq" },
];

function HangyeolLogoMark() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFDF7] shadow-inner shadow-white/50 ring-1 ring-white/20">
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="h-[25px] w-[25px]"
        fill="none"
      >
        <path
          d="M11.5 23.2 24 13.4l12.5 9.8v11.6c0 2.2-1.8 4-4 4h-17c-2.2 0-4-1.8-4-4V23.2Z"
          stroke="#7F9A72"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 19.6h2.8M26.1 19.6h2.8M20.5 24.8h2.8M26.1 24.8h2.8"
          stroke="#7F9A72"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="18" cy="30.3" r="4.1" fill="#78906B" />
        <circle cx="30" cy="30.3" r="4.1" fill="#D8C69D" />
        <path
          d="M21.4 36.7c-3.7-.4-6.5-2.4-7.7-5.2M26.6 36.7c3.7-.4 6.5-2.4 7.7-5.2"
          stroke="#78906B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M24 34.4c-1.9-1.2-3.2-2.4-3.2-3.9 0-1 .8-1.8 1.9-1.8.7 0 1.1.3 1.3.7.2-.4.7-.7 1.3-.7 1.1 0 1.9.8 1.9 1.8 0 1.5-1.3 2.7-3.2 3.9Z"
          fill="#F2A476"
        />
      </svg>
    </span>
  );
}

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
            <HangyeolLogoMark />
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
