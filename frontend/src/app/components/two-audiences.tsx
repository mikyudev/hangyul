import { Heart, Briefcase } from "lucide-react";

const guardian = [
  "부모님의 하루를 더 자주 확인",
  "요양원 소식을 부담 없이 이해",
  "안심할 수 있는 짧고 정리된 메시지",
];

const admin = [
  "여러 기록을 한 번에 업로드",
  "비슷한 내용을 AI가 정리",
  "빠르게 검토하고 일괄 발송",
];

function Panel({
  id,
  icon: Icon,
  label,
  title,
  items,
  tone,
}: {
  id: string;
  icon: typeof Heart;
  label: string;
  title: string;
  items: string[];
  tone: "warm" | "cool";
}) {
  const bg = tone === "warm" ? "bg-[#FAF4EC]" : "bg-[#EEF2F1]";
  const accent = tone === "warm" ? "text-[#A77B4A]" : "text-[#4F7A6A]";
  const chip = tone === "warm" ? "bg-white" : "bg-white";
  return (
    <div id={id} data-reveal-item className={`${bg} rounded-[28px] p-10`}>
      <div className={`inline-flex items-center gap-2 ${accent}`}>
        <Icon className="h-4 w-4" />
        <span className="text-[12px] uppercase tracking-[0.18em]">{label}</span>
      </div>
      <h3
        className="mt-5 tracking-tight text-[#1E2A24]"
        style={{ fontSize: "28px", lineHeight: 1.25, fontWeight: 500, letterSpacing: "-0.01em" }}
      >
        {title}
      </h3>
      <div className="mt-8 space-y-3">
        {items.map((it) => (
          <div
            key={it}
            className={`${chip} rounded-2xl border border-black/5 px-5 py-4 text-[15px] text-[#1E2A24]`}
          >
            {it}
          </div>
        ))}
      </div>
      <div className="mt-8 aspect-[16/9] rounded-2xl border border-dashed border-black/10 bg-white/60">
        <div className="flex h-full items-center justify-center text-[12px] text-[#7b8a83]">
          preview placeholder
        </div>
      </div>
    </div>
  );
}

export function TwoAudiences() {
  return (
    <section data-section-reveal className="mx-auto max-w-[1280px] px-8 py-28">
      <div data-section-heading className="mx-auto max-w-2xl text-center">
        <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
          For everyone involved
        </span>
        <h2
          className="mt-3 tracking-tight text-[#1E2A24]"
          style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
        >
          두 사용자 모두에게 필요한 가치
        </h2>
      </div>
      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <Panel
          id="guardian"
          icon={Heart}
          label="For Guardians"
          title="보호자에게는 따뜻한 안심을"
          items={guardian}
          tone="warm"
        />
        <Panel
          id="admin"
          icon={Briefcase}
          label="For Admins"
          title="실무자에게는 효율적인 흐름을"
          items={admin}
          tone="cool"
        />
      </div>
    </section>
  );
}
