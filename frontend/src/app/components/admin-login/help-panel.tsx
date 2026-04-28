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
    <aside className="space-y-3">
      <div className="border border-[#D8DEE8] bg-white p-5 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.38)]">
        <div className="text-[12px] uppercase text-[#6E7786]">Admin Guide</div>
        <h2 className="mt-3 text-[22px] text-[#172033]" style={{ fontWeight: 780 }}>
          한결 관리자 페이지는
          <br />
          시설 업무를 차분하게 이어갑니다.
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-[#596371]">
          로그인 후 온보딩, 입소자 등록, 보호자 연결, 기록 업로드와 발송 관리를
          순서대로 진행할 수 있습니다.
        </p>
      </div>

      <div className="grid gap-3">
        {helpItems.map((item) => (
          <div
            key={item.title}
            className="border border-[#D8DEE8] bg-white p-4"
          >
            <div className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#EEF1F5] text-[#263247]">
                <item.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                  {item.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#687383]">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
