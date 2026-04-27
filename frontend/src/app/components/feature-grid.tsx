import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Eye,
  FileUp,
  ImagePlus,
  Layers,
  ScanText,
  Send,
  ShieldCheck,
} from "lucide-react";

type Feature = {
  icon: LucideIcon;
  title: string;
  desc: string;
  rows: Array<{ label: string; value: string }>;
  chips: string[];
};

const features: Feature[] = [
  {
    icon: FileUp,
    title: "파일 업로드",
    desc: "여러 형식의 기록 파일을 일괄 업로드",
    rows: [
      { label: "케어기록", value: "148행 검증 완료" },
      { label: "운영기록지", value: "7개 프로그램 인식" },
      { label: "상담일지", value: "12건 대기" },
    ],
    chips: ["xlsx", "50MB", "3종"],
  },
  {
    icon: ScanText,
    title: "AI 텍스트 추출",
    desc: "이미지·문서에서 핵심 내용을 정제",
    rows: [
      { label: "김영숙", value: "식사 양호 · 체온 36.5도" },
      { label: "박정자", value: "점심 1/2 섭취" },
      { label: "이순례", value: "수면 7시간" },
    ],
    chips: ["OCR", "LLM", "자동 매칭"],
  },
  {
    icon: BarChart3,
    title: "데이터 분석 결과",
    desc: "추출된 기록을 한눈에 정리",
    rows: [
      { label: "정상", value: "39명" },
      { label: "확인 필요", value: "7명" },
      { label: "매칭 실패", value: "2건" },
    ],
    chips: ["필터", "층별", "상태별"],
  },
  {
    icon: Layers,
    title: "공통 요소 그룹화",
    desc: "비슷한 내용을 자동으로 묶어 관리",
    rows: [
      { label: "공통 안부", value: "28명 묶음" },
      { label: "식사량 확인", value: "6명 검토" },
      { label: "상담 노출", value: "3건 분리" },
    ],
    chips: ["그룹", "일괄", "검토"],
  },
  {
    icon: ShieldCheck,
    title: "민감 정보 수정",
    desc: "개인정보를 안전하게 마스킹",
    rows: [
      { label: "이름 토큰화", value: "LLM 전송 전 처리" },
      { label: "상담 내용", value: "노출 여부 확인" },
      { label: "권한", value: "보호자별 접근 제한" },
    ],
    chips: ["마스킹", "감사 로그", "권한"],
  },
  {
    icon: ImagePlus,
    title: "사진 업로드 / 임시 저장",
    desc: "일상 사진을 함께 첨부",
    rows: [
      { label: "원예 활동", value: "22명 자동 선택" },
      { label: "사진", value: "S3 임시 저장" },
      { label: "보관", value: "40일 후 삭제" },
    ],
    chips: ["사진", "프로그램", "다중 선택"],
  },
  {
    icon: Eye,
    title: "미리보기 및 발송",
    desc: "보호자에게 보여질 메시지 미리 확인",
    rows: [
      { label: "오늘의 안부", value: "전반적으로 양호해요" },
      { label: "상세 보기", value: "식사 · 수면 · 프로그램" },
      { label: "수신 안내", value: "거부 문구 포함" },
    ],
    chips: ["미리보기", "상세페이지", "확인"],
  },
  {
    icon: Send,
    title: "알림톡 송신",
    desc: "검토 완료된 내용을 일괄 발송",
    rows: [
      { label: "발송 완료", value: "38명" },
      { label: "미열람", value: "3명" },
      { label: "재전송 필요", value: "1건" },
    ],
    chips: ["TPL-B", "18:00", "이력"],
  },
];

export function FeatureGrid() {
  return (
    <section id="features" data-section-reveal className="bg-[#F4F6F2] py-28">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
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
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                data-reveal-item
                className="group flex min-h-[350px] flex-col rounded-[26px] border border-black/5 bg-white p-6 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-25px_rgba(30,42,36,0.2)]"
              >
                <div className="mb-7 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF1ED] text-[#4F7A6A]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-[20px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
                  {feature.title}
                </h3>
                <p className="mt-2 min-h-10 text-[14px] leading-relaxed text-[#4B5A52]">{feature.desc}</p>

                <div className="mt-6 flex flex-1 flex-col rounded-[22px] border border-black/5 bg-[#FAFAF7] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#7B8A83]">
                      STEP {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="h-2.5 w-2.5 rounded-full bg-[#7FA68F]" />
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {feature.rows.map((row) => (
                      <div key={row.label} className="rounded-2xl bg-white px-3.5 py-3 ring-1 ring-black/5">
                        <div className="text-[11px] text-[#7A8A81]">{row.label}</div>
                        <div className="mt-1 truncate text-[13px] text-[#1E2A24]" style={{ fontWeight: 700 }}>
                          {row.value}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    {feature.chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full bg-white px-2.5 py-1 text-[11px] text-[#4F7A6A] ring-1 ring-[#E1E8E2]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
