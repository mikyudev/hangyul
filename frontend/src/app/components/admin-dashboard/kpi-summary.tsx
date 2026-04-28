import { CalendarClock, ShieldCheck } from "lucide-react";
import { AdminCard } from "./ui";

const kpis = [
  { label: "전체 입소자", value: "68", unit: "명" },
  { label: "일반 상태", value: "61", unit: "명" },
  { label: "특이사항", value: "7", unit: "명" },
  { label: "오늘 검토 필요", value: "5", unit: "명" },
  { label: "오늘 송신 예정", value: "12", unit: "건" },
  { label: "오늘 송신 완료", value: "18", unit: "건" },
];

export function KpiSummary() {
  return (
    <AdminCard className="overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.45fr)]">
        <div className="border-b border-[#DCE6F2] bg-[#FBFDFF] p-6 lg:border-b-0 lg:border-r lg:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[13px] text-[#256FC1]">
              <ShieldCheck className="h-4 w-4" />
              한결요양원 · 생활지원팀
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EDF7F1] px-3 py-1.5 text-[13px] text-[#4E8061]">
              <CalendarClock className="h-4 w-4" />
              2026.04.24 금
            </span>
          </div>
          <h1 className="mt-5 text-[32px] tracking-[-0.05em] text-[#14233A] sm:text-[42px]" style={{ fontWeight: 800 }}>
            오늘 확인할 운영 현황
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#5D6B7B]">
            입소자 상태와 보호자 송신 업무를 숫자로 먼저 확인하고,
            필요한 작업만 바로 처리하세요.
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#E7EEF6] md:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="min-h-[132px] p-5 sm:p-6">
              <p className="text-[13px] text-[#667486]">{kpi.label}</p>
              <div className="mt-4 flex items-end gap-1.5">
                <span className="text-[38px] leading-none tracking-[-0.06em] text-[#14233A]" style={{ fontWeight: 820 }}>
                  {kpi.value}
                </span>
                <span className="pb-1 text-[15px] text-[#7A8898]">{kpi.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminCard>
  );
}
