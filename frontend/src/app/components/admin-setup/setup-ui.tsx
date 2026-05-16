import type { ReactNode } from "react";

export function SetupCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`border border-[#D8DEE8] bg-white shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] ${className}`}>
      {children}
    </section>
  );
}

export function SetupStepper({ step }: { step: 1 | 2 }) {
  const steps = [
    { n: 1, title: "입소자 등록", desc: "어르신 기본 정보 업로드" },
    { n: 2, title: "보호자 등록", desc: "보호자 연락처와 입소자 연결" },
  ];

  return (
    <div className="border border-[#D8DEE8] bg-white p-3">
      <div className="grid gap-2 md:grid-cols-2">
        {steps.map((item) => {
          const active = item.n === step;
          const done = item.n < step;
          return (
            <div
              key={item.n}
              className={`border p-4 ${
                active
                  ? "border-[#263247] bg-[#EEF1F5]"
                  : done
                    ? "border-[#CFE8D8] bg-[#F3FAF5]"
                    : "border-[#D8DEE8] bg-[#FAFBFC]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center text-[15px] ${
                    active ? "bg-[#263247] text-white" : done ? "bg-[#3F7251] text-white" : "bg-white text-[#7A8898]"
                  }`}
                  style={{ fontWeight: 760 }}
                >
                  {item.n}
                </span>
                <div>
                  <div className="text-[16px] text-[#172033]" style={{ fontWeight: 760 }}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[13px] text-[#687383]">{item.desc}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
