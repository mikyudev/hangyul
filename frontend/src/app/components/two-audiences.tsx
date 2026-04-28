import {
  Briefcase,
  CheckCircle2,
  Heart,
  MessageCircleHeart,
  ShieldCheck,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";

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
  icon: LucideIcon;
  label: string;
  title: string;
  items: string[];
  tone: "warm" | "cool";
}) {
  const bg = tone === "warm" ? "bg-[#FAF4EC]" : "bg-[#EEF2F1]";
  const accent = tone === "warm" ? "text-[#A77B4A]" : "text-[#4F7A6A]";
  const chartTone = tone === "warm" ? "bg-[#FBEFCF]" : "bg-[#DDEAE4]";
  const previewRows =
    tone === "warm"
      ? [
          { icon: MessageCircleHeart, label: "오늘의 안부", value: "식사와 산책 모두 안정적", desc: "김영숙 어르신 · 오후 6:02 도착" },
          { icon: CheckCircle2, label: "상세 기록", value: "식사 · 활력징후 · 프로그램", desc: "체온 36.5도 · 원예 활동 참여" },
          { icon: ShieldCheck, label: "접근 권한", value: "본인 연결 어르신만 표시", desc: "보호자 인증 후 안전하게 열람" },
        ]
      : [
          { icon: UploadCloud, label: "업로드", value: "케어기록 · 운영기록지 · 상담일지", desc: "엑셀 3종 검증 완료" },
          { icon: CheckCircle2, label: "검토 큐", value: "확인 필요 7건만 분리", desc: "식사량 저하 · 상담 노출 확인" },
          { icon: MessageCircleHeart, label: "발송", value: "동의 보호자 42명 예약", desc: "오후 6시 알림톡 발송 대기" },
        ];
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
            className="rounded-2xl border border-black/5 bg-white px-5 py-4 text-[15px] text-[#1E2A24]"
          >
            {it}
          </div>
        ))}
      </div>

      <div className="mt-8 overflow-hidden rounded-[24px] border border-black/5 bg-white/70 p-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-[#6A766F]">화면 예시</span>
          <span className={`rounded-full px-3 py-1 text-[12px] ${chartTone} ${accent}`}>LIVE</span>
        </div>
        <div className="mt-4 space-y-3">
          {previewRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_12px_28px_-24px_rgba(30,42,36,0.25)]"
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${chartTone} ${accent}`}>
                <row.icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-[#6A766F]">{row.label}</span>
                <span className="mt-0.5 block truncate text-[15px] text-[#1E2A24]" style={{ fontWeight: 650 }}>
                  {row.value}
                </span>
                <span className="mt-1 block truncate text-[12px] text-[#7A8A81]">
                  {row.desc}
                </span>
              </span>
            </div>
          ))}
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
