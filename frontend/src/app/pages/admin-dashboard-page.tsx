import { AttentionActions } from "../components/admin-dashboard/attention-actions";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import { KpiSummary } from "../components/admin-dashboard/kpi-summary";
import { StatusCharts } from "../components/admin-dashboard/status-charts";

export function AdminDashboardPage() {
  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[linear-gradient(180deg,#DDEEFF_0%,rgba(244,248,252,0)_100%)]" />
        <div className="pointer-events-none absolute left-[6%] top-24 h-72 w-72 rounded-full bg-[#BBDCFB]/40 blur-3xl" />
        <div className="pointer-events-none absolute right-[8%] top-48 h-80 w-80 rounded-full bg-[#DDE9D8]/60 blur-3xl" />

        <div className="relative mx-auto max-w-[1240px] space-y-6 px-5 py-7 sm:px-8 lg:py-9">
          <KpiSummary />
          <StatusCharts />
          <AttentionActions />
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>
            © 2026 한결 관리자 포털. 매일 필요한 요양원 소통 업무만 빠르게
            확인합니다.
          </span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
