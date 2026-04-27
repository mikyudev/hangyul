import { useState } from "react";
import { Plus } from "lucide-react";

const faqs = [
  {
    q: "어떤 파일을 업로드할 수 있나요?",
    a: "상담 기록, 간호 일지, 생활 일지 등 텍스트/이미지/PDF를 지원하며 여러 건을 한 번에 업로드할 수 있습니다.",
  },
  {
    q: "보호자 메시지는 어떻게 보내지나요?",
    a: "검토가 완료된 메시지는 카카오 알림톡을 통해 보호자에게 안전하게 전달됩니다.",
  },
  {
    q: "AI 초안은 수정할 수 있나요?",
    a: "실무자가 직접 편집할 수 있고, 공통 요소 그룹화와 승인 플로우를 거쳐 최종 발송됩니다.",
  },
  {
    q: "민감 정보는 어떻게 처리되나요?",
    a: "개인식별정보는 자동 탐지 후 마스킹 처리가 가능하며, 전 구간 암호화되어 저장됩니다.",
  },
  {
    q: "여러 입소자를 한 번에 검토할 수 있나요?",
    a: "층/병동/입소자별 필터링과 일괄 검토·발송 기능을 제공합니다.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" data-section-reveal className="mx-auto max-w-[1280px] px-8 py-28">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.3fr]">
        <div data-section-heading>
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">FAQ</span>
          <h2
            className="mt-3 tracking-tight text-[#1E2A24]"
            style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            자주 묻는 질문
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#4B5A52]">
            서비스 도입과 운영에 대해 자주 궁금해 하시는 내용을 정리했습니다.
          </p>
        </div>
        <div className="divide-y divide-black/10 border-y border-black/10">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <button
                key={f.q}
                data-reveal-item
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full flex-col items-start py-6 text-left"
              >
                <div className="flex w-full items-center justify-between gap-6">
                  <span className="text-[17px] tracking-tight text-[#1E2A24]" style={{ fontWeight: 500 }}>
                    {f.q}
                  </span>
                  <Plus
                    className={`h-5 w-5 shrink-0 text-[#4B5A52] transition-transform ${
                      isOpen ? "rotate-45" : ""
                    }`}
                  />
                </div>
                <div
                  className={`grid w-full transition-all ${
                    isOpen ? "mt-4 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden text-[14px] leading-relaxed text-[#4B5A52]">
                    {f.a}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
