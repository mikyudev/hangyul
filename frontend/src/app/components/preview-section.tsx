const previews = [
  { tag: "01", title: "추출 결과 목록 화면", desc: "업로드된 기록을 한눈에" },
  { tag: "02", title: "AI 초안 검토 화면", desc: "초안을 빠르게 훑어보기" },
  { tag: "03", title: "편집 / 승인 화면", desc: "세부 내용을 다듬고 승인" },
  { tag: "04", title: "보호자 메시지 미리보기", desc: "발송 전 최종 확인" },
];

export function PreviewSection() {
  return (
    <section data-section-reveal className="mx-auto max-w-[1280px] px-8 py-28">
      <div data-section-heading className="mx-auto max-w-2xl text-center">
        <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
          Product Preview
        </span>
        <h2
          className="mt-3 tracking-tight text-[#1E2A24]"
          style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
        >
          실제 화면에서 만나는 한결
        </h2>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        {previews.map((p) => (
          <div
            key={p.tag}
            data-reveal-item
            className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_2px_20px_-10px_rgba(30,42,36,0.1)]"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] tracking-[0.18em] text-[#7b8a83]">SCREEN {p.tag}</div>
                <h3 className="mt-1 text-[20px] tracking-tight text-[#1E2A24]" style={{ fontWeight: 500 }}>
                  {p.title}
                </h3>
                <p className="mt-1 text-[13px] text-[#4B5A52]">{p.desc}</p>
              </div>
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8C7C7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8DCC7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#C7D8CC]" />
              </div>
            </div>
            <div className="mt-5 aspect-[16/10] overflow-hidden rounded-2xl border border-dashed border-black/10 bg-gradient-to-br from-[#F4F6F2] to-white">
              <div className="flex h-full items-center justify-center text-[12px] text-[#7b8a83]">
                product screenshot placeholder
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
