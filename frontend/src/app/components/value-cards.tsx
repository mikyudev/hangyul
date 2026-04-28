import { Upload, Sparkles, MessageCircleHeart } from "lucide-react";

const items = [
  {
    icon: Upload,
    title: "업로드 한 번으로 기록 정리",
    desc: "상담·간호·생활일지 파일을 한 번에 업로드하면 자동으로 정돈됩니다.",
  },
  {
    icon: Sparkles,
    title: "AI 초안 생성 후 사람 검토",
    desc: "AI가 초안을 만들고 실무자가 빠르게 확인·수정할 수 있습니다.",
  },
  {
    icon: MessageCircleHeart,
    title: "보호자에게 안심 메시지 전달",
    desc: "따뜻하고 읽기 쉬운 메시지로 보호자에게 알림톡 발송합니다.",
  },
];

export function ValueCards() {
  return (
    <section id="service" data-section-reveal className="mx-auto max-w-[1280px] px-8 py-24">
      <div className="grid gap-5 md:grid-cols-3">
        {items.map((it) => (
          <div
            key={it.title}
            data-reveal-item
            className="group rounded-3xl border border-black/5 bg-white p-8 shadow-[0_2px_20px_-8px_rgba(30,42,36,0.08)] transition-all hover:shadow-[0_20px_40px_-20px_rgba(30,42,36,0.15)]"
          >
            <div className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF1ED] text-[#4F7A6A]">
              <it.icon className="h-5 w-5" />
            </div>
            <h3 className="text-[19px] tracking-tight text-[#1E2A24]" style={{ fontWeight: 500 }}>
              {it.title}
            </h3>
            <p className="mt-3 text-[14px] leading-relaxed text-[#4B5A52]">{it.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
