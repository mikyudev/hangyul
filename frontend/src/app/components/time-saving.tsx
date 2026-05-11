import { ArrowRight } from "lucide-react";

const steps = [
  { n: "01", title: "업로드", desc: "기록 파일을 한 번에" },
  { n: "02", title: "검토", desc: "AI 초안을 빠르게 확인" },
  { n: "03", title: "발송", desc: "보호자에게 알림톡 전달" },
];

export function TimeSaving() {
  return (
    <section data-section-reveal className="bg-white py-24 text-[#1E2A24] sm:py-28">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div data-section-heading className="mx-auto max-w-[860px] text-center">
          <h2 className="text-4xl font-bold leading-[1.18] text-[#1F2A21] sm:text-5xl lg:text-6xl">
            하루, 3일, 혹은 주 1회 발송도
            <br />
            오래 걸리지 않도록 설계했습니다.
          </h2>
        </div>

        <div className="mt-16 flex flex-col items-stretch gap-4 md:flex-row md:items-center md:justify-center">
          {steps.map((s, i) => (
            <div key={s.n} data-reveal-item className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="min-h-[172px] w-full rounded-[30px] border border-black/10 bg-white p-8 md:w-[300px] lg:w-[330px]">
                <div className="text-lg font-bold text-[#86A491]">{s.n}</div>
                <div className="mt-8 text-3xl font-bold text-[#1F2A21]">
                  {s.title}
                </div>
                <div className="mt-3 text-base text-[#4B5A52]">{s.desc}</div>
              </div>
              {i < steps.length - 1 && (
                <ArrowRight className="mx-auto h-8 w-8 rotate-90 text-[#9AA3AE] md:mx-2 md:rotate-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
