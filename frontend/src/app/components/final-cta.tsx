export function FinalCta() {
  return (
    <section data-section-reveal className="mx-auto max-w-[1280px] px-8 pb-28">
      <div data-reveal-item className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-[#EAF1ED] via-[#F4F6F2] to-[#F6EFE3] px-10 py-20 text-center">
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#7FA68F]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[#D9C5A2]/30 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <h2
            className="tracking-tight text-[#1E2A24]"
            style={{ fontSize: "42px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.02em" }}
          >
            보호자와 더 자주,
            <br />더 안심되는 소통을 시작해보세요.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-[#4B5A52]">
            도입 문의부터 온보딩까지, 한결 팀이 함께합니다.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <a href="/admin/login" className="rounded-full bg-[#1E2A24] px-6 py-3 text-[15px] text-white transition-transform hover:scale-[1.02]">
              관리자 페이지 보기
            </a>
            <button className="rounded-full border border-black/10 bg-white px-6 py-3 text-[15px] text-[#1E2A24] transition-colors hover:bg-white/80">
              서비스 문의하기
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
