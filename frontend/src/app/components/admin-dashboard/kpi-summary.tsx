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
        <div className="border-b border-[#D8DEE8] bg-[#FAFBFC] p-5 lg:border-b-0 lg:border-r lg:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 border border-[#D8DEE8] bg-white px-3 py-1.5 text-[13px] text-[#263247]">
              <ShieldCheck className="h-4 w-4" />
              한결요양원 · 생활지원팀
            </span>
            <span className="inline-flex items-center gap-2 bg-[#E9F1EC] px-3 py-1.5 text-[13px] text-[#3F7251]">
              <CalendarClock className="h-4 w-4" />
              2026.04.24 금
            </span>
          </div>
          <h1 className="mt-5 text-[30px] text-[#172033] sm:text-[36px]" style={{ fontWeight: 800 }}>
            오늘 확인할 운영 현황
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#596371]">
            입소자 상태와 보호자 송신 업무를 숫자로 먼저 확인하고,
            필요한 작업만 바로 처리하세요.
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#E3E7EE] md:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="min-h-[116px] p-4 sm:p-5">
              <p className="text-[13px] text-[#687383]">{kpi.label}</p>
              <div className="mt-3 flex items-end gap-1.5">
                <span className="text-[34px] leading-none text-[#172033]" style={{ fontWeight: 820 }}>
                  {kpi.value}
                </span>
                <span className="pb-1 text-[14px] text-[#7A8898]">{kpi.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminCard>
  );
}
