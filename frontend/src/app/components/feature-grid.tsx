import {
  FileUp,
  ScanText,
  BarChart3,
  Layers,
  ShieldCheck,
  ImagePlus,
  Eye,
  Send,
} from "lucide-react";

const features = [
  { icon: FileUp, title: "파일 업로드", desc: "여러 형식의 기록 파일을 일괄 업로드" },
  { icon: ScanText, title: "AI 텍스트 추출", desc: "이미지·문서에서 핵심 내용을 정제" },
  { icon: BarChart3, title: "데이터 분석 결과", desc: "추출된 기록을 한눈에 정리" },
  { icon: Layers, title: "공통 요소 그룹화", desc: "비슷한 내용을 자동으로 묶어 관리" },
  { icon: ShieldCheck, title: "민감 정보 수정", desc: "개인정보를 안전하게 마스킹" },
  { icon: ImagePlus, title: "사진 업로드 / 임시 저장", desc: "일상 사진을 함께 첨부" },
  { icon: Eye, title: "미리보기 및 발송", desc: "보호자에게 보여질 메시지 미리 확인" },
  { icon: Send, title: "알림톡 송신", desc: "검토 완료된 내용을 일괄 발송" },
];

export function FeatureGrid() {
  return (
    <section id="features" data-section-reveal className="bg-[#F4F6F2] py-28">
      <div className="mx-auto max-w-[1280px] px-8">
        <div data-section-heading className="mx-auto max-w-2xl text-center">
          <span className="text-[12px] uppercase tracking-[0.18em] text-[#4F7A6A]">
            Key Features
          </span>
          <h2
            className="mt-3 tracking-tight text-[#1E2A24]"
            style={{ fontSize: "38px", lineHeight: 1.2, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            기록을 메시지로 바꾸는 모든 도구
          </h2>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div
              key={f.title}
              data-reveal-item
              className="group flex flex-col rounded-2xl border border-black/5 bg-white p-6 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-25px_rgba(30,42,36,0.2)]"
            >
              <div className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF1ED] text-[#4F7A6A]">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-[16px] tracking-tight text-[#1E2A24]" style={{ fontWeight: 500 }}>
                {f.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#4B5A52]">{f.desc}</p>
              <div className="mt-6 aspect-[4/3] rounded-lg border border-dashed border-black/10 bg-[#FAFAF7]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
