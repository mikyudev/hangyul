import { ArrowRight } from "lucide-react";

const steps = [
  { n: "01", title: "업로드", desc: "기록 파일을 한 번에" },
  { n: "02", title: "검토", desc: "AI 초안을 빠르게 확인" },
  { n: "03", title: "발송", desc: "보호자에게 알림톡 전달" },
];

export function TimeSaving() {
  return (
    <section data-section-reveal className="bg-[#1E2A24] py-28 text-white">
      <div className="mx-auto max-w-[1280px] px-8">
        <div data-section-heading className="mx-auto max-w-2xl text-center">
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#7FA68F]">
            Built for speed
          </span>
          <h2
            className="mt-3 tracking-tight"
            style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            하루, 3일, 혹은 주 1회 발송도
            <br />
            오래 걸리지 않도록 설계했습니다.
          </h2>
        </div>

        <div className="mt-16 flex flex-col items-stretch gap-4 md:flex-row md:items-center md:justify-center">
          {steps.map((s, i) => (
            <div key={s.n} data-reveal-item className="flex items-center gap-4">
              <div className="min-w-[220px] rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur">
                <div className="text-[12px] tracking-[0.18em] text-[#7FA68F]">{s.n}</div>
                <div className="mt-3 text-[22px] tracking-tight" style={{ fontWeight: 500 }}>
                  {s.title}
                </div>
                <div className="mt-1 text-[13px] text-white/60">{s.desc}</div>
              </div>
              {i < steps.length - 1 && (
                <ArrowRight className="hidden h-5 w-5 text-white/30 md:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
