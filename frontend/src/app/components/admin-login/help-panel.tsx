import { Headphones, Info, ShieldCheck, type LucideIcon } from "lucide-react";

type HelpItem = {
  title: string;
  desc: string;
  icon: LucideIcon;
};

const helpItems: HelpItem[] = [
  {
    title: "이용 안내",
    desc: "입소자/보호자 관리 및 발송 업무를 위한 관리자 페이지입니다.",
    icon: Info,
  },
  {
    title: "보안 안내",
    desc: "민감 정보 보호를 위해 인증된 계정만 접근할 수 있습니다.",
    icon: ShieldCheck,
  },
  {
    title: "문의 안내",
    desc: "로그인 문제가 있으면 시설 관리자 또는 운영팀에 문의해 주세요.",
    icon: Headphones,
  },
];

export function HelpPanel() {
  return (
    <aside className="space-y-4">
      <div className="rounded-[30px] border border-[#DCE6F2] bg-white p-6 shadow-[0_18px_60px_-48px_rgba(28,64,108,0.35)]">
        <div className="text-[13px] uppercase tracking-[0.16em] text-[#5792CF]">Admin Guide</div>
        <h2 className="mt-3 text-[25px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 720 }}>
          한결 관리자 페이지는
          <br />
          시설 업무를 차분하게 이어갑니다.
        </h2>
        <p className="mt-4 text-[14px] leading-relaxed text-[#5D6B7B]">
          로그인 후 온보딩, 입소자 등록, 보호자 연결, 기록 업로드와 발송 관리를
          순서대로 진행할 수 있습니다.
        </p>
      </div>

      <div className="grid gap-3">
        {helpItems.map((item) => (
          <div
            key={item.title}
            className="rounded-[24px] border border-[#DCE6F2] bg-white/92 p-5 shadow-[0_14px_45px_-42px_rgba(28,64,108,0.45)]"
          >
            <div className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF6FF] text-[#2467B2]">
                <item.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-[16px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 700 }}>
                  {item.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-[#657486]">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
