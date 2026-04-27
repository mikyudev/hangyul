export function Footer() {
  const cols = [
    { title: "서비스", links: ["소개", "기능", "이용 흐름", "FAQ"] },
    { title: "사용자", links: ["보호자 페이지", "관리자 페이지", "도움말"] },
    { title: "회사", links: ["팀 소개", "문의하기", "개인정보처리방침"] },
  ];
  return (
    <footer className="border-t border-black/5 bg-[#FAFAF7]">
      <div className="mx-auto max-w-[1280px] px-8 py-16">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#7FA68F] to-[#4F7A6A]" />
              <span
                className="text-[17px] tracking-tight text-[#1E2A24]"
                style={{ fontWeight: 600 }}
              >
                한결
              </span>
            </div>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-[#4B5A52]">
              요양시설의 기록을 보호자가 안심할 수 있는 소식으로 이어주는 AI
              커뮤니케이션 플랫폼.
            </p>
            <p className="mt-6 text-[12px] text-[#7b8a83]">
              pyokyungbo@gmail.com
            </p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#7b8a83]">
                {c.title}
              </div>
              <ul className="mt-4 space-y-2">
                {c.links.map((l) => (
                  <li key={l}>
                    <a
                      href={l === "관리자 페이지" ? "/admin/login" : "#"}
                      className="text-[14px] text-[#1E2A24] hover:text-[#4F7A6A]"
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-black/5 pt-6 text-[12px] text-[#7b8a83] md:flex-row md:items-center">
          <span>© 2026 한결. All rights reserved.</span>
          <span>Made with care for families and caregivers.</span>
        </div>
      </div>
    </footer>
  );
}
